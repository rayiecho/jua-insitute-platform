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
