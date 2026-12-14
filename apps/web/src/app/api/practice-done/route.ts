import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { requireUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { isUnlocked, QUIZ_PASS_MARK } from '@/lib/learn/progress';
import { PRACTICE_DONE, lessonWorkMissing, practiceIndexes, practicesDone, practicesMissing } from '@/lib/learn/practices';

/**
 * A "Try it yourself" practice was finished. Saved once per practice. If that was the last thing the
 * lesson needed (its quiz was already passed), the lesson completes now.
 */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'practice-done', 40, 60_000)) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { nodeId?: string; blockIndex?: number };
  if (!b.nodeId || !Number.isInteger(b.blockIndex)) return NextResponse.json({ error: 'nodeId and blockIndex are required' }, { status: 400 });

  const admin = createAdminClient();
  const { data: node } = await admin.from('curriculum_nodes').select('id, blocks, lesson_type').eq('id', b.nodeId).maybeSingle();
  if (!node || !practiceIndexes(node.blocks).includes(b.blockIndex!)) return NextResponse.json({ error: 'Practice not found' }, { status: 404 });
  const open = await isUnlocked(admin, user.id, node.id);
  if (!open.ok) return NextResponse.json({ error: 'This lesson is not open yet.' }, { status: 403 });

  if (!(await practicesDone(admin, user.id, node.id)).has(b.blockIndex!)) {
    const { error } = await admin.from('practice_results').insert({ user_id: user.id, node_id: node.id, sim: PRACTICE_DONE, data: { block: b.blockIndex } });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const missing = await practicesMissing(admin, user.id, node);
  let completed = false;
  // The quiz was passed before the last practice: the lesson completes now.
  if (!missing && !(await lessonWorkMissing(admin, user.id, node)) && node.lesson_type !== 'quiz' && Array.isArray(node.blocks) && node.blocks.some((x: { type?: string }) => x.type === 'quiz')) {
    const { data: tries } = await admin.from('lesson_quiz_attempts').select('score, total').eq('user_id', user.id).eq('node_id', node.id);
    if ((tries ?? []).some((t) => t.total === 0 || t.score >= Math.floor(t.total * QUIZ_PASS_MARK))) {
      await admin.from('lesson_completions').upsert({ user_id: user.id, node_id: node.id }, { onConflict: 'user_id,node_id' });
      completed = true;
    }
  }
  return NextResponse.json({ ok: true, missing, completed });
}
