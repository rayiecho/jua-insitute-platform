import type { SupabaseClient } from '@supabase/supabase-js';
import { courseOrder, type FlatNode } from '@/lib/learn/progress';
import { oldProgramIds } from '@/lib/courses/old';
import { PROJECT_MARK } from '@/lib/learn/project';
import { PRACTICE_DONE, practiceIndexes } from '@/lib/learn/practices';

/**
 * Lesson assignments and the overall score.
 *
 * Every lesson with a "Check what you learned" quiz or "Try it yourself" practices is that lesson's
 * assignment. It is submitted when the lesson is complete (the quiz passed and every practice done),
 * and scores the learner's best quiz result (a lesson with practices only scores its practices).
 *
 * Overall score for a programme: 60% the average of the submitted lesson assignments, 40% the capstone
 * (the final project's steps; a programme without a project uses its final test). It appears once the
 * capstone is started; until then the assignments average shows on its own.
 */
export const WEIGHTS = { assignments: 0.6, capstone: 0.4 } as const;

export type LessonAssignment = {
  nodeId: string;
  title: string;
  slug: string;
  weekNumber: number | null;
  quiz: { best: number; total: number } | null;
  practices: { done: number; total: number };
  status: 'submitted' | 'in_progress' | 'not_started';
  pct: number | null;
  submittedAt: string | null;
};

export type CourseScore = {
  courseId: string;
  title: string;
  slug: string;
  lessons: LessonAssignment[];
  submitted: number;
  assignmentsPct: number | null;
  capstone: { pct: number | null; kind: 'project' | 'test' | 'submission' | null; status: string | null; title: string | null; slug: string | null };
  overall: number | null;
};

type NodeRow = { id: string; blocks: unknown };
type Structure = { weeks: { id: string; week_number: number }[]; flat: FlatNode[]; blocks: Map<string, unknown> };

const pctOf = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
const hasWork = (blocks: unknown) => Array.isArray(blocks) && blocks.some((b) => ['quiz', 'try'].includes((b as { type?: string })?.type ?? ''));

async function structure(admin: SupabaseClient, courseId: string, cache?: Map<string, Structure>): Promise<Structure> {
  const hit = cache?.get(courseId);
  if (hit) return hit;
  const [{ weeks, flat }, { data }] = await Promise.all([courseOrder(admin, courseId), admin.from('curriculum_nodes').select('id, blocks').eq('course_id', courseId)]);
  const s = { weeks, flat, blocks: new Map(((data ?? []) as NodeRow[]).map((n) => [n.id, n.blocks])) };
  cache?.set(courseId, s);
  return s;
}

/** One learner's lesson assignments, capstone and overall score, per programme they study. */
export async function learnerScores(admin: SupabaseClient, userId: string, cache?: Map<string, Structure>): Promise<CourseScore[]> {
  const [{ data: enr }, old] = await Promise.all([admin.from('enrollments').select('course_id, course:courses(title, slug, status)').eq('user_id', userId), oldProgramIds(admin)]);
  const courses = (enr ?? []).filter((e) => !old.has(e.course_id));
  if (!courses.length) return [];
  const [{ data: done }, { data: attempts }, { data: practice }, { data: projects }] = await Promise.all([
    admin.from('lesson_completions').select('node_id, completed_at').eq('user_id', userId),
    admin.from('lesson_quiz_attempts').select('node_id, score, total').eq('user_id', userId),
    admin.from('practice_results').select('node_id, data').eq('user_id', userId).eq('sim', PRACTICE_DONE),
    admin.from('student_assignments_progress').select('score_achieved, grading_status, assignment:course_assignments(max_score, unit_test_suite_code, node_id)').eq('user_id', userId),
  ]);
  // Capstone hand-ins marked by a facilitator (programmes whose week 8 is a capstone submission).
  const { data: handIns } = await admin.from('lesson_submissions').select('node_id, block_id, status, score').eq('user_id', userId).not('block_id', 'like', '%--%');
  const doneAt = new Map((done ?? []).map((d) => [d.node_id as string, d.completed_at as string]));
  const best = new Map<string, { best: number; total: number }>();
  for (const a of attempts ?? []) {
    const b = best.get(a.node_id);
    if (!b || a.score / Math.max(1, a.total) > b.best / Math.max(1, b.total)) best.set(a.node_id, { best: a.score, total: a.total });
  }
  const practised = new Map<string, Set<number>>();
  for (const p of practice ?? []) {
    const set = practised.get(p.node_id) ?? new Set<number>();
    set.add(Number((p.data as { block?: unknown })?.block));
    practised.set(p.node_id, set);
  }
  const projectByNode = new Map<string, { pct: number | null; status: string }>();
  for (const p of projects ?? []) {
    const a = (Array.isArray(p.assignment) ? p.assignment[0] : p.assignment) as { max_score: number; unit_test_suite_code: string | null; node_id: string } | null;
    if (a?.unit_test_suite_code === PROJECT_MARK) projectByNode.set(a.node_id, { pct: pctOf(p.score_achieved ?? 0, a.max_score || 0), status: p.grading_status });
  }

  return Promise.all(
    courses.map(async (e) => {
      const course = (Array.isArray(e.course) ? e.course[0] : e.course) as { title: string; slug: string } | null;
      const s = await structure(admin, e.course_id, cache);
      const weekNo = new Map(s.weeks.map((w) => [w.id, w.week_number]));
      const lessons: LessonAssignment[] = s.flat
        .filter((n) => n.lesson_type !== 'quiz' && hasWork(s.blocks.get(n.id)))
        .map((n) => {
          const need = practiceIndexes(s.blocks.get(n.id));
          const did = practised.get(n.id) ?? new Set<number>();
          const practices = { done: need.filter((i) => did.has(i)).length, total: need.length };
          const quiz = best.get(n.id) ?? null;
          const submitted = doneAt.has(n.id);
          const pct = quiz && quiz.total > 0 ? pctOf(quiz.best, quiz.total) : practices.total ? pctOf(practices.done, practices.total) : null;
          return {
            nodeId: n.id,
            title: n.title,
            slug: n.slug,
            weekNumber: n.week_id ? (weekNo.get(n.week_id) ?? null) : null,
            quiz,
            practices,
            status: submitted ? 'submitted' : quiz || practices.done ? 'in_progress' : 'not_started',
            pct,
            submittedAt: doneAt.get(n.id) ?? null,
          };
        });
      const scored = lessons.filter((l) => l.status === 'submitted' && l.pct != null);
      const assignmentsPct = scored.length ? Math.round(scored.reduce((t, l) => t + (l.pct ?? 0), 0) / scored.length) : null;

      // The capstone: the course project if there is one, otherwise the last test.
      const tests = s.flat.filter((n) => n.lesson_type === 'quiz' && n.sequence_order >= 0);
      const projectNode = s.flat.find((n) => projectByNode.has(n.id)) ?? tests.find((n) => Array.isArray(s.blocks.get(n.id)) && (s.blocks.get(n.id) as { type?: string; sim?: string }[]).some((b) => b.type === 'try' && b.sim === 'project'));
      let capstone: CourseScore['capstone'] = { pct: null, kind: null, status: null, title: null, slug: null };
      const capstones = s.flat.flatMap((n) => ((s.blocks.get(n.id) ?? []) as { type?: string; id?: string; capstone?: boolean; max_score?: number }[]).filter((b) => b.type === 'assignment' && b.capstone).map((b) => ({ node: n, id: b.id!, max: b.max_score ?? 10 })));
      if (!projectNode && capstones.length) {
        const marked = capstones.map((c) => ({ c, h: (handIns ?? []).find((h) => h.node_id === c.node.id && h.block_id === c.id) })).filter((x) => x.h?.status === 'reviewed' && x.h.score != null);
        const handed = capstones.filter((c) => (handIns ?? []).some((h) => h.node_id === c.node.id && h.block_id === c.id && ['submitted', 'reviewed'].includes(h.status)));
        capstone = {
          pct: marked.length ? Math.round(marked.reduce((t, x) => t + Math.min(100, ((x.h!.score ?? 0) / x.c.max) * 100), 0) / capstones.length) : null,
          kind: 'submission',
          status: marked.length === capstones.length ? 'graded' : handed.length ? 'submitted' : null,
          title: `Capstone (${handed.length} of ${capstones.length} parts handed in)`,
          slug: capstones[0].node.slug,
        };
      } else if (projectNode) {
        const p = projectByNode.get(projectNode.id);
        capstone = { pct: p?.pct ?? null, kind: 'project', status: p?.status ?? null, title: projectNode.title, slug: projectNode.slug };
      } else if (tests.at(-1)) {
        const t = tests.at(-1)!;
        const b = best.get(t.id);
        capstone = { pct: b && b.total > 0 ? pctOf(b.best, b.total) : null, kind: 'test', status: b ? 'submitted' : null, title: t.title, slug: t.slug };
      }
      const overall = capstone.pct != null ? Math.round(WEIGHTS.assignments * (assignmentsPct ?? 0) + WEIGHTS.capstone * capstone.pct) : null;
      return { courseId: e.course_id, title: course?.title ?? 'Programme', slug: course?.slug ?? '', lessons, submitted: scored.length, assignmentsPct, capstone, overall };
    }),
  );
}

/** For staff pages that score many learners: share each programme's structure between them. */
export const scoreCache = () => new Map<string, Structure>();
