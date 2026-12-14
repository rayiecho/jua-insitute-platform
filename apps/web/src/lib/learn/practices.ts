import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * "Try it yourself" practices are required: a lesson completes only when every practice in it is done.
 * A finished practice is saved as a practice_results row with sim "done" and data { block: <index> },
 * the block's position in the lesson. Tests (the starting test and final tests) measure rather than
 * gate, so their practices are not required.
 */
export const PRACTICE_DONE = 'done';

/** Positions of the practices among the blocks a learner sees (publicBlocks drops "practice" blocks). */
export function practiceIndexes(blocks: unknown): number[] {
  if (!Array.isArray(blocks)) return [];
  return blocks.filter((b) => (b as { type?: string })?.type !== 'practice').flatMap((b, i) => ((b as { type?: string })?.type === 'try' ? [i] : []));
}

/** Which practices of this lesson the learner has finished (block positions). */
export async function practicesDone(admin: SupabaseClient, userId: string, nodeId: string): Promise<Set<number>> {
  const { data } = await admin.from('practice_results').select('data').eq('user_id', userId).eq('node_id', nodeId).eq('sim', PRACTICE_DONE);
  return new Set((data ?? []).map((r) => Number((r.data as { block?: unknown })?.block)).filter((n) => Number.isInteger(n)));
}

/** Null when nothing is missing; otherwise how many practices are done out of how many. */
export async function practicesMissing(admin: SupabaseClient, userId: string, node: { id: string; blocks: unknown; lesson_type?: string | null }) {
  if (node.lesson_type === 'quiz') return null;
  const need = practiceIndexes(node.blocks);
  if (!need.length) return null;
  const done = await practicesDone(admin, userId, node.id);
  const count = need.filter((i) => done.has(i)).length;
  return count >= need.length ? null : { done: count, total: need.length };
}

export const practicesMessage = (m: { done: number; total: number }) =>
  `Finish every "Try it yourself" practice in this lesson first: ${m.done} of ${m.total} done.`;

/** Assignments (and capstones) in this lesson that the learner has not handed in yet. */
export async function handInsMissing(admin: SupabaseClient, userId: string, node: { id: string; blocks: unknown }) {
  const ids = Array.isArray(node.blocks) ? (node.blocks as { type?: string; id?: string }[]).filter((b) => b.type === 'assignment' && b.id).map((b) => b.id!) : [];
  if (!ids.length) return 0;
  const { data } = await admin.from('lesson_submissions').select('block_id').eq('user_id', userId).eq('node_id', node.id).in('block_id', ids).in('status', ['submitted', 'reviewed']);
  return ids.length - (data ?? []).length;
}

/** Everything a lesson still needs besides its quiz: practices done and work handed in. Null when nothing is missing. */
export async function lessonWorkMissing(admin: SupabaseClient, userId: string, node: { id: string; blocks: unknown; lesson_type?: string | null }) {
  const practices = await practicesMissing(admin, userId, node);
  if (practices) return { practices, message: practicesMessage(practices) };
  const handIns = await handInsMissing(admin, userId, node);
  if (handIns) return { practices: null, message: 'Hand in your work in this lesson first (the assignment or capstone above). The lesson completes when it is handed in.' };
  return null;
}
