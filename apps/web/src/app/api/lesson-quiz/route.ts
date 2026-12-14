import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, rateLimited, staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';
import { QUIZ_PASS_MARK, isUnlocked } from '@/lib/learn/progress';
import { gradeQuiz, type Block } from '@/lib/learn/blocks';
import { stepsDone, stepsNeeded } from '@/lib/learn/project';
import { lessonWorkMissing } from '@/lib/learn/practices';

/**
 * Hub lesson quizzes (curriculum_nodes.blocks). The answer key never leaves the server.
 *  - mode "check":  one question, returns whether it was right and why (no sign-in needed).
 *  - mode "submit": all answers, saves the attempt, and completes the lesson when passed.
 *    Tests (lesson_type "quiz", e.g. the starting test) always complete: they measure, not gate.
 */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'lesson-quiz', 60, 60_000)) return NextResponse.json({ error: 'Too many answers. Wait a minute.' }, { status: 429 });
  const body = (await request.json().catch(() => ({}))) as { nodeId?: string; blockIndex?: number; mode?: string; question?: number; choice?: string; choices?: (string | null)[] };
  if (!body.nodeId || typeof body.blockIndex !== 'number') return NextResponse.json({ error: 'nodeId and blockIndex are required' }, { status: 400 });

  const admin = createAdminClient();
  const { data: node } = await admin.from('curriculum_nodes').select('*').eq('id', body.nodeId).maybeSingle();
  const blocks = (node?.blocks ?? null) as Block[] | null;
  const block = blocks?.[body.blockIndex];
  if (!node || !block || block.type !== 'quiz') return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });

  const user = await getSessionUser();
  if (node.content_status === 'draft' && !has(await staffAccess(user?.email), 'content')) return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });

  if (body.mode === 'check') {
    const q = block.questions[body.question ?? -1];
    if (!q) return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    const scored = q.answer !== 'none';
    return NextResponse.json({
      correct: scored ? String(body.choice) === String(q.answer) : null,
      answer: scored ? String(q.answer) : null,
      why: q.why ?? null,
    });
  }

  if (body.mode !== 'submit' || !Array.isArray(body.choices)) return NextResponse.json({ error: 'Unknown mode' }, { status: 400 });
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const open = await isUnlocked(admin, user.id, node.id);
  if (!open.ok) return NextResponse.json({ error: 'Finish the earlier lessons first.' }, { status: 403 });

  const { results, score, total } = gradeQuiz(block.questions, body.choices);
  const isTest = node.lesson_type === 'quiz';
  // 70%, rounded down to whole questions, so a 3-question lesson quiz passes with 2 right.
  const passed = total === 0 || score >= Math.floor(total * QUIZ_PASS_MARK);

  const { error: saveError } = await admin.from('lesson_quiz_attempts').insert({
    user_id: user.id,
    node_id: node.id,
    score,
    total,
    answers: results.map((r) => ({ q: r.q, chosen: r.chosen, correct: r.correct })),
  });
  if (saveError) return NextResponse.json({ error: saveError.message }, { status: 500 });

  // A final test with a project counts as done only once the project has the steps its certificate needs.
  const need = isTest ? stepsNeeded(node.blocks) : null;
  const done = need === null ? 0 : await stepsDone(admin, user.id, node.id);
  const project = need !== null && done < need ? { done, need } : null;
  // Every "Try it yourself" practice must be done too (lib/learn/practices.ts).
  const work = !isTest && passed ? await lessonWorkMissing(admin, user.id, node) : null;
  const practices = work ? (work.practices ?? { done: 0, total: 0, handIn: true }) : null;
  const completed = (isTest || passed) && !project && !work;
  if (completed) {
    const { error } = await admin.from('lesson_completions').upsert({ user_id: user.id, node_id: node.id }, { onConflict: 'user_id,node_id' });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ score, total, passed, completed, project, practices, passMark: QUIZ_PASS_MARK });
}
