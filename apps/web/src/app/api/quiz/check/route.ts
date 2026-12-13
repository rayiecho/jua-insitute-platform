import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimited } from '@/lib/auth/guards';

// Check one quiz answer. The answer key never goes to the browser: the
// learner sends their choice, and only then gets told if it was right,
// the right option, and the explanation.
export async function POST(request: Request) {
  const { questionId, choice } = (await request.json().catch(() => ({}))) as { questionId?: string; choice?: number };
  if (!questionId || typeof choice !== 'number') return NextResponse.json({ error: 'questionId and choice are required' }, { status: 400 });
  if (await rateLimited(request, 'quiz-check', 300, 10 * 60_000)) return NextResponse.json({ error: 'Slow down a little.' }, { status: 429 });
  const { data: q } = await createAdminClient().from('quiz_questions').select('correct_index, explanation').eq('id', questionId).maybeSingle();
  if (!q) return NextResponse.json({ error: 'Question not found' }, { status: 404 });
  return NextResponse.json({ correct: choice === q.correct_index, correctIndex: q.correct_index, explanation: q.explanation });
}
