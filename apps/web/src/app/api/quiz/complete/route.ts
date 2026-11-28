import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireUser } from '@/lib/auth/guards';
import { QUIZ_PASS_MARK, isUnlocked } from '@/lib/learn/progress';

// Grade a whole quiz on the server. Passing (QUIZ_PASS_MARK) completes the
// lesson; below it, the learner sees their score and can try again.
export async function POST(request: Request) {
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const { nodeId, answers } = (await request.json().catch(() => ({}))) as { nodeId?: string; answers?: Record<string, number> };
  if (!nodeId || !answers) return NextResponse.json({ error: 'nodeId and answers are required' }, { status: 400 });

  const admin = createAdminClient();
  const open = await isUnlocked(admin, user.id, nodeId);
  if (!open.ok) return NextResponse.json({ error: 'Finish the earlier lessons first.' }, { status: 403 });

  const { data: questions } = await admin.from('quiz_questions').select('id, correct_index').eq('node_id', nodeId);
  const total = questions?.length ?? 0;
  if (total === 0) return NextResponse.json({ error: 'This quiz has no questions yet.' }, { status: 409 });
  const correct = (questions ?? []).filter((q) => answers[q.id] === q.correct_index).length;
  const passed = correct / total >= QUIZ_PASS_MARK;

  if (passed) {
    const { error } = await admin.from('lesson_completions').upsert({ user_id: user.id, node_id: nodeId }, { onConflict: 'user_id,node_id' });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ correct, total, passed, passMark: QUIZ_PASS_MARK });
}
