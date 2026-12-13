import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { getSessionUser } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { assignmentAt } from '@/lib/submissions';
import { words } from '@/content/programme';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const SELECT = 'id, text, link, file_name, file_size, status, submitted_at, score, feedback, reviewed_at';

/** The learner's own work for one assignment. */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const q = new URL(request.url).searchParams;
  const { data } = await createAdminClient().from('lesson_submissions').select(SELECT).eq('user_id', user.id).eq('node_id', q.get('nodeId') ?? '').eq('block_id', q.get('block') ?? '').maybeSingle();
  return NextResponse.json({ submission: data ?? null });
}

/** Save a draft (as the learner types) or hand the work in. */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const b = (await request.json().catch(() => ({}))) as { nodeId?: string; blockId?: string; text?: string; link?: string; action?: string };
  const admin = createAdminClient();
  const a = await assignmentAt(admin, String(b.nodeId ?? ''), String(b.blockId ?? ''));
  if (!a) return bad('Assignment not found.', 404);
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', user.id).eq('course_id', a.node.course_id).maybeSingle();
  if (!enr) return bad('Join this programme first.', 403);
  const { data: cur } = await admin.from('lesson_submissions').select('id, status, text, link, file_key').eq('user_id', user.id).eq('node_id', a.node.id).eq('block_id', a.block.id).maybeSingle();
  if (cur?.status === 'reviewed') return bad('This work has been marked. Ask your facilitator if you want to send a new version.', 409);
  if (cur?.status === 'submitted' && b.action !== 'submit') return NextResponse.json({ ok: true }); // handed in: drafts no longer change it

  const text = a.block.submit.includes('text') && typeof b.text === 'string' ? b.text.slice(0, 30000) : cur?.text ?? null;
  const rawLink = a.block.submit.includes('link') && typeof b.link === 'string' ? b.link.trim().slice(0, 500) : cur?.link ?? null;
  if (rawLink && !/^https?:\/\/\S+$/i.test(rawLink)) return bad('The link must start with https://');
  const row = { user_id: user.id, node_id: a.node.id, block_id: a.block.id, text, link: rawLink || null, updated_at: new Date().toISOString() };

  if (b.action === 'submit') {
    const has = (text && text.trim()) || rawLink || cur?.file_key;
    if (!has) return bad('Add your work first.');
    if (a.block.min_words && text && a.block.submit.length === 1 && words(text) < a.block.min_words) return bad(`Write at least ${a.block.min_words} words (you have ${words(text)}).`);
    const { data, error } = await admin.from('lesson_submissions').upsert({ ...row, status: 'submitted', submitted_at: new Date().toISOString() }, { onConflict: 'user_id,node_id,block_id' }).select(SELECT).single();
    if (error) return bad('Not sent. Please try again.', 500);
    return NextResponse.json({ ok: true, submission: data, message: 'Handed in. Your facilitator will mark it.' });
  }
  const { data, error } = await admin.from('lesson_submissions').upsert({ ...row, status: cur?.status === 'returned' ? 'returned' : 'draft' }, { onConflict: 'user_id,node_id,block_id' }).select(SELECT).single();
  if (error) return bad('Not saved.', 500);
  return NextResponse.json({ ok: true, submission: data });
}
