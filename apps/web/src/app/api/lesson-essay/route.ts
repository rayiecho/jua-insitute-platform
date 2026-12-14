import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { askClaude, obj } from '@/lib/claude';
import type { Block } from '@/lib/learn/blocks';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const words = (t: string) => (t.match(/\S+/g) ?? []).length;
const FEEDBACK = obj({ strengths: { type: 'array', items: { type: 'string' } }, improve: { type: 'array', items: { type: 'string' } }, score: { type: 'integer' } });

/** A learner's essay in a lesson (essay block): saved, AI feedback, then a facilitator's review. */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  if (await rateLimited(request, 'lesson-essay', 10, 10 * 60_000)) return bad('Too many sends. Please wait a few minutes.', 429);
  const b = (await request.json().catch(() => ({}))) as { nodeId?: string; blockIndex?: number; text?: string };
  const admin = createAdminClient();
  const { data: node } = await admin.from('curriculum_nodes').select('id, title, blocks').eq('id', String(b.nodeId ?? '')).maybeSingle();
  const block = ((node?.blocks ?? []) as Block[])[Number(b.blockIndex)];
  if (!node || block?.type !== 'essay') return bad('This writing task was not found.', 404);
  const text = String(b.text ?? '').trim().slice(0, 12_000);
  const n = words(text);
  const min = block.min_words ?? 80;
  const max = block.max_words ?? 400;
  if (n < min) return bad(`Write at least ${min} words (you have ${n}).`);
  if (n > max + 20) return bad(`Keep it to ${max} words or fewer (you have ${n}).`);

  const raw = await askClaude({
    feature: 'essay',
    system:
      'You are a kind, honest tutor at Jua Institute (young learners in rural Kenya and Rwanda). Give feedback on the learner\'s answer to the task: 2-3 short strengths and 2-3 specific, practical ways to improve it, in simple English. Never rewrite their answer. Score 1-5 for how well it answers the task.',
    messages: [{ role: 'user', content: `Lesson: ${node.title}\nTask: ${block.prompt}${block.guidance ? `\nGuidance: ${block.guidance}` : ''}\n\nLearner's answer:\n${text}` }],
    schema: FEEDBACK,
    maxTokens: 800,
  });
  let ai: { strengths: string[]; improve: string[]; score: number } | null = null;
  try {
    ai = raw ? JSON.parse(raw) : null;
  } catch {
    ai = null;
  }
  const now = new Date().toISOString();
  const { data, error } = await admin
    .from('lesson_essays')
    .upsert({ user_id: user.id, node_id: node.id, block_index: Number(b.blockIndex), text, words: n, ai_feedback: ai, status: 'submitted', updated_at: now }, { onConflict: 'user_id,node_id,block_index' })
    .select('text, ai_feedback, status, facilitator_feedback')
    .single();
  if (error) return bad('We could not save it just now. Your writing is still here: try again.', 500);
  return NextResponse.json({ ok: true, essay: data });
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ essay: null });
  const q = new URL(request.url).searchParams;
  const { data } = await createAdminClient().from('lesson_essays').select('text, ai_feedback, status, facilitator_feedback').eq('user_id', user.id).eq('node_id', q.get('nodeId') ?? '').eq('block_index', Number(q.get('block'))).maybeSingle();
  return NextResponse.json({ essay: data ?? null });
}
