import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireUser } from '@/lib/auth/guards';
import { isUnlocked } from '@/lib/learn/progress';
import { practicesMessage, practicesMissing } from '@/lib/learn/practices';

// "Mark as complete" for reading / video / case study / exercise lessons.
// The server enforces the same rules the page shows:
//  - the lesson must be unlocked (every earlier lesson complete);
//  - lessons with an assignment complete only through grading (/api/grade);
//  - quizzes complete only by passing (/api/quiz/complete).
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const { user, denied } = await requireUser();
  if (denied) return denied;

  const { nodeId } = await request.json().catch(() => ({}));
  if (!nodeId) return NextResponse.json({ error: 'nodeId is required' }, { status: 400 });

  const admin = createAdminClient();
  const [{ data: node }, { data: assignment }] = await Promise.all([
    admin.from('curriculum_nodes').select('*').eq('id', nodeId).maybeSingle(),
    admin.from('course_assignments').select('id').eq('node_id', nodeId).limit(1).maybeSingle(),
  ]);
  if (!node) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
  if (assignment) return NextResponse.json({ error: 'This lesson completes when your work is graded.' }, { status: 409 });
  if (node.lesson_type === 'quiz') return NextResponse.json({ error: 'Pass the quiz to complete this lesson.' }, { status: 409 });
  // Hub lessons with a quiz block complete by passing that quiz (/api/lesson-quiz).
  if (Array.isArray(node.blocks) && node.blocks.some((x: { type: string }) => x.type === 'quiz')) return NextResponse.json({ error: 'Pass the quiz to complete this lesson.' }, { status: 409 });

  const open = await isUnlocked(admin, user.id, nodeId);
  if (!open.ok) return NextResponse.json({ error: 'Finish the earlier lessons first.' }, { status: 403 });

  const missing = await practicesMissing(admin, user.id, node);
  if (missing) return NextResponse.json({ error: practicesMessage(missing), practices: missing }, { status: 409 });

  const { error } = await admin.from('lesson_completions').upsert({ user_id: user.id, node_id: nodeId }, { onConflict: 'user_id,node_id' });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
