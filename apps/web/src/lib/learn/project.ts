import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Course projects (the capstone in a course's last lesson). A lesson's certificate rule names
 * how many project steps it needs ("capstone_steps>=6"); that lesson only counts as done once
 * the learner has them. Progress also lives as an assignment (course_assignments /
 * student_assignments_progress), so learners see it under Assignments and staff under
 * Submissions, with the published link.
 */
type Db = SupabaseClient;
export const PROJECT_MARK = 'jua-project';
export type ProjectState = { steps: number; total: number; needsLink?: boolean; url?: string | null; simulator?: boolean; files?: Record<string, string>; submittedAt?: string };

/** Steps the certificate needs on this lesson, or null when the lesson has no project rule. */
export function stepsNeeded(blocks: unknown): number | null {
  const cfg = ((blocks ?? []) as { type?: string; certificate?: { requires?: string } }[]).find((b) => b?.type === 'results');
  const m = /capstone_steps\s*>=\s*(\d+)/.exec(cfg?.certificate?.requires ?? '');
  return m ? Number(m[1]) : null;
}

/** The learner's best number of project steps on this lesson. */
export async function stepsDone(admin: Db, userId: string, nodeId: string) {
  const { data } = await admin.from('practice_results').select('data').eq('user_id', userId).eq('node_id', nodeId).in('sim', ['project', 'workspace']);
  return Math.max(0, ...(data ?? []).map((r) => Number((r.data as { done?: number })?.done ?? 0)));
}

/** The assignment that stands for this lesson's project (made the first time anyone works on it). */
export async function projectAssignment(admin: Db, node: { id: string; title: string }, total: number) {
  const { data: found } = await admin.from('course_assignments').select('id').eq('node_id', node.id).eq('unit_test_suite_code', PROJECT_MARK).maybeSingle();
  if (found) return found.id as string;
  const { data, error } = await admin
    .from('course_assignments')
    .insert({ node_id: node.id, title: `Final project: ${node.title.replace(/\s*and check-up test$/i, '')}`, instructions_markdown: 'Build the project in this lesson, step by step, then publish it and submit the link. Your steps and link are saved here.', unit_test_suite_code: PROJECT_MARK, max_score: total })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

/** Keep the learner's project assignment up to date. Does nothing for lessons without a project rule. */
export async function recordProject(admin: Db, userId: string, nodeId: string, done: number, total: number, extra: { url?: string | null; simulator?: boolean; files?: Record<string, string>; needsLink?: boolean } = {}) {
  const { data: node } = await admin.from('curriculum_nodes').select('id, title, blocks').eq('id', nodeId).maybeSingle();
  const need = node ? stepsNeeded(node.blocks) : null;
  if (!node || need === null) return;
  const assignmentId = await projectAssignment(admin, node, total);
  const { data: row } = await admin.from('student_assignments_progress').select('id, grading_status, current_code_state').eq('user_id', userId).eq('assignment_id', assignmentId).maybeSingle();
  let state: ProjectState = { steps: 0, total };
  try {
    state = { ...state, ...(JSON.parse(row?.current_code_state ?? '{}') as ProjectState) };
  } catch {
    // Start fresh.
  }
  const newLink = (extra.url && extra.url !== state.url) || (extra.simulator && !state.simulator);
  state = { ...state, steps: Math.max(state.steps, done), total, ...(extra.url ? { url: extra.url } : {}), ...(extra.simulator ? { simulator: true } : {}), ...(extra.files ? { files: extra.files } : {}), ...(extra.needsLink ? { needsLink: true } : {}) };
  // Projects that end by publishing (Web basics) also need the link; others are done with their steps.
  const published = !state.needsLink || !!state.url || !!state.simulator;
  let status = row?.grading_status ?? 'in_progress';
  // A new link sends it back for review; otherwise marked work stays marked.
  if (state.steps >= need && published && (newLink || !['graded', 'needs_revision', 'submitted'].includes(status))) {
    status = 'submitted';
    state.submittedAt = new Date().toISOString();
  } else if (!['graded', 'needs_revision', 'submitted'].includes(status)) status = 'in_progress';
  const values = { grading_status: status, score_achieved: state.steps, current_code_state: JSON.stringify(state), updated_at: new Date().toISOString() };
  // Enough steps and the final test already taken: the lesson is now complete.
  if (state.steps >= need) {
    const { count } = await admin.from('lesson_quiz_attempts').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('node_id', nodeId);
    if (count) await admin.from('lesson_completions').upsert({ user_id: userId, node_id: nodeId }, { onConflict: 'user_id,node_id' });
  }
  if (row) await admin.from('student_assignments_progress').update(values).eq('id', row.id);
  else await admin.from('student_assignments_progress').insert({ user_id: userId, assignment_id: assignmentId, ...values });
}
