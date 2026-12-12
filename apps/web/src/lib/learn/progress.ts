import type { SupabaseClient } from '@supabase/supabase-js';
import { lessonWeekAccess } from '@/lib/access';
import { isAdminEmail } from '@/lib/auth/admin-email';

/**
 * Course order and unlock rules, shared by the pages that show lessons and
 * the routes that mark them complete, so the server enforces exactly what
 * the screen shows. Lessons open week by week (the cohort's weekly schedule, lib/access), not one by
 * one: every lesson of an open week is open. The one exception is a starting test (a lesson before
 * order 0), which comes first so that growth can be measured.
 */

/** Does an unfinished starting test come before this lesson? */
export function pretestBlocks(flat: { id: string; sequence_order: number }[], i: number, done: Set<string>) {
  return flat.slice(0, Math.max(0, i)).some((n) => n.sequence_order < 0 && !done.has(n.id));
}

export const QUIZ_PASS_MARK = 0.7;

export type FlatNode = { id: string; title: string; slug: string; sequence_order: number; week_id: string | null; lesson_type: string };

const NODE_FIELDS = 'id, title, slug, sequence_order, week_id, lesson_type';

/**
 * Every lesson of a course in learning order: week by week, then by sequence.
 * Draft lessons (written but not yet reviewed) are left out unless `includeDrafts`
 * (staff previews), so learners never see or wait on them.
 */
export async function courseOrder(admin: SupabaseClient, courseId: string, opts: { includeDrafts?: boolean } = {}) {
  const [{ data: weeks }, nodesResult] = await Promise.all([
    admin.from('course_weeks').select('id, week_number, title, summary, is_final_assessment').eq('course_id', courseId).order('week_number', { ascending: true }),
    admin.from('curriculum_nodes').select(`${NODE_FIELDS}, content_status`).eq('course_id', courseId),
  ]);
  // Before migration 0017 there is no content_status column: every lesson is live.
  const nodes = nodesResult.error ? (await admin.from('curriculum_nodes').select(NODE_FIELDS).eq('course_id', courseId)).data : nodesResult.data;
  const visible = ((nodes ?? []) as (FlatNode & { content_status?: string })[]).filter((n) => opts.includeDrafts || n.content_status !== 'draft');
  const weekIndex = new Map((weeks ?? []).map((w, i) => [w.id, i]));
  const flat = [...visible].sort((a, b) => {
    const wa = a.week_id ? (weekIndex.get(a.week_id) ?? 999) : 999;
    const wb = b.week_id ? (weekIndex.get(b.week_id) ?? 999) : 999;
    return wa !== wb ? wa - wb : a.sequence_order - b.sequence_order;
  });
  return { weeks: weeks ?? [], flat };
}

/** Is this lesson open for this learner (its week is open, and any starting test is done)? */
export async function isUnlocked(admin: SupabaseClient, userId: string, nodeId: string) {
  const { data: node } = await admin.from('curriculum_nodes').select('*').eq('id', nodeId).maybeSingle();
  if (!node) return { ok: false as const, reason: 'not_found' };
  // A draft is only reachable by staff testing it; judge it in the order staff see (drafts included).
  const isDraft = node.content_status === 'draft';
  const [{ flat }, { data: done }] = await Promise.all([
    courseOrder(admin, node.course_id, { includeDrafts: isDraft }),
    admin.from('lesson_completions').select('node_id').eq('user_id', userId),
  ]);
  const completed = new Set((done ?? []).map((d) => d.node_id));
  const i = flat.findIndex((n) => n.id === nodeId);
  if (i < 0) return { ok: false as const, reason: 'not_found' };
  const blocked = pretestBlocks(flat, i, completed);
  if (blocked) return { ok: false as const, reason: 'locked' } as const;
  // Weeks open one at a time from the learner's start date; after the free weeks they need an
  // access status (lib/access). Staff are never charged and can look ahead.
  const { data: me } = await admin.from('platform_users').select('email').eq('id', userId).maybeSingle();
  const week = await lessonWeekAccess(admin, userId, node, { staff: isAdminEmail(me?.email) });
  if (!week.open) return { ok: false as const, reason: week.state?.reason === 'not_yet' ? ('not_yet' as const) : ('fee' as const) } as const;
  return { ok: true as const, courseId: node.course_id } as const;
}
