import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Course order and unlock rules, shared by the pages that show lessons and
 * the routes that mark them complete, so the server enforces exactly what
 * the screen shows: a lesson opens only once every earlier lesson is done.
 */

export const QUIZ_PASS_MARK = 0.7;

export type FlatNode = { id: string; title: string; slug: string; sequence_order: number; week_id: string | null; lesson_type: string };

/** Every lesson of a course in learning order: week by week, then by sequence. */
export async function courseOrder(admin: SupabaseClient, courseId: string) {
  const [{ data: weeks }, { data: nodes }] = await Promise.all([
    admin.from('course_weeks').select('id, week_number, title, summary, is_final_assessment').eq('course_id', courseId).order('week_number', { ascending: true }),
    admin.from('curriculum_nodes').select('id, title, slug, sequence_order, week_id, lesson_type').eq('course_id', courseId),
  ]);
  const weekIndex = new Map((weeks ?? []).map((w, i) => [w.id, i]));
  const flat = [...((nodes ?? []) as FlatNode[])].sort((a, b) => {
    const wa = a.week_id ? (weekIndex.get(a.week_id) ?? 999) : 999;
    const wb = b.week_id ? (weekIndex.get(b.week_id) ?? 999) : 999;
    return wa !== wb ? wa - wb : a.sequence_order - b.sequence_order;
  });
  return { weeks: weeks ?? [], flat };
}

/** Is this lesson open for this learner (all earlier lessons complete)? */
export async function isUnlocked(admin: SupabaseClient, userId: string, nodeId: string) {
  const { data: node } = await admin.from('curriculum_nodes').select('id, course_id').eq('id', nodeId).maybeSingle();
  if (!node) return { ok: false as const, reason: 'not_found' };
  const [{ flat }, { data: done }] = await Promise.all([
    courseOrder(admin, node.course_id),
    admin.from('lesson_completions').select('node_id').eq('user_id', userId),
  ]);
  const completed = new Set((done ?? []).map((d) => d.node_id));
  const i = flat.findIndex((n) => n.id === nodeId);
  const blocked = flat.slice(0, i).some((n) => !completed.has(n.id));
  return blocked ? ({ ok: false as const, reason: 'locked' } as const) : ({ ok: true as const, courseId: node.course_id } as const);
}
