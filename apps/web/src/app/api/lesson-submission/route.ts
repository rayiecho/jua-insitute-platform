import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { getSessionUser } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { FIELD_SEP, assignmentAt, composeFields, fieldOfFile, missingFields } from '@/lib/submissions';
import { words } from '@/content/programme';
import { QUIZ_PASS_MARK } from '@/lib/learn/progress';
import { lessonWorkMissing } from '@/lib/learn/practices';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const SELECT = 'id, text, link, file_name, file_size, status, submitted_at, score, feedback, reviewed_at';

/** The files handed in for each field of an assignment with fields (capstones). */
async function fieldFiles(admin: ReturnType<typeof createAdminClient>, userId: string, nodeId: string, blockId: string) {
  const { data } = await admin.from('lesson_submissions').select('id, block_id, file_name, file_size').eq('user_id', userId).eq('node_id', nodeId).like('block_id', `${blockId}${FIELD_SEP}%`).not('file_key', 'is', null);
  return (data ?? []).map((f) => ({ id: f.id as string, field: fieldOfFile(f.block_id as string), name: f.file_name as string, size: f.file_size as number }));
}

/** The learner's own work for one assignment. */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const q = new URL(request.url).searchParams;
  const nodeId = q.get('nodeId') ?? '';
  const blockId = q.get('block') ?? '';
  const admin = createAdminClient();
  const [{ data }, files] = await Promise.all([
    admin.from('lesson_submissions').select(SELECT).eq('user_id', user.id).eq('node_id', nodeId).eq('block_id', blockId).maybeSingle(),
    /^[\w-]{8,64}$/.test(blockId) ? fieldFiles(admin, user.id, nodeId, blockId) : Promise.resolve([]),
  ]);
  return NextResponse.json({ submission: data ?? null, files });
}

/** Save a draft (as the learner types) or hand the work in. */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const b = (await request.json().catch(() => ({}))) as { nodeId?: string; blockId?: string; text?: string; link?: string; values?: Record<string, unknown>; action?: string };
  const admin = createAdminClient();
  const a = await assignmentAt(admin, String(b.nodeId ?? ''), String(b.blockId ?? ''));
  if (!a) return bad('Assignment not found.', 404);
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', user.id).eq('course_id', a.node.course_id).maybeSingle();
  if (!enr) return bad('Join this programme first.', 403);
  const { data: cur } = await admin.from('lesson_submissions').select('id, status, text, link, file_key').eq('user_id', user.id).eq('node_id', a.node.id).eq('block_id', a.block.id).maybeSingle();
  if (cur?.status === 'reviewed') return bad('This work has been marked. Ask your facilitator if you want to send a new version.', 409);
  if (cur?.status === 'submitted' && b.action !== 'submit') return NextResponse.json({ ok: true }); // handed in: drafts no longer change it

  const fields = a.block.fields ?? [];
  let text: string | null;
  let rawLink: string | null;
  let values: Record<string, string> = {};
  if (fields.length) {
    // Each named answer, kept together as one readable text; links inside it must be real links.
    values = Object.fromEntries(fields.map((f) => [f.id, typeof b.values?.[f.id] === 'string' ? String(b.values[f.id]).slice(0, 12000) : '']));
    for (const f of fields.filter((x) => x.kind === 'choice')) if (values[f.id] && !(f.options ?? []).includes(values[f.id])) values[f.id] = '';
    for (const f of fields.filter((x) => x.kind === 'link_or_upload' || x.kind === 'upload')) {
      const v = values[f.id].trim();
      if (v && !/^https?:\/\/\S+$/i.test(v)) return bad(`"${f.label}": paste a link that starts with https://, or upload a file.`);
    }
    text = composeFields(fields, values) || null;
    rawLink = null;
  } else {
    text = a.block.submit.includes('text') && typeof b.text === 'string' ? b.text.slice(0, 30000) : cur?.text ?? null;
    rawLink = a.block.submit.includes('link') && typeof b.link === 'string' ? b.link.trim().slice(0, 500) : cur?.link ?? null;
    if (rawLink && !/^https?:\/\/\S+$/i.test(rawLink)) return bad('The link must start with https://');
  }
  const row = { user_id: user.id, node_id: a.node.id, block_id: a.block.id, text, link: rawLink || null, updated_at: new Date().toISOString() };

  if (b.action === 'submit') {
    if (fields.length) {
      const files = await fieldFiles(admin, user.id, a.node.id, a.block.id);
      const missing = missingFields(fields, values, new Set(files.map((f) => f.field)));
      if (missing.length) return bad(`Still needed: ${missing.join('; ')}.`);
    } else {
      const has = (text && text.trim()) || rawLink || cur?.file_key;
      if (!has) return bad('Add your work first.');
      if (a.block.min_words && text && a.block.submit.length === 1 && words(text) < a.block.min_words) return bad(`Write at least ${a.block.min_words} words (you have ${words(text)}).`);
    }
    const { data, error } = await admin.from('lesson_submissions').upsert({ ...row, status: 'submitted', submitted_at: new Date().toISOString() }, { onConflict: 'user_id,node_id,block_id' }).select(SELECT).single();
    if (error) return bad('Not sent. Please try again.', 500);
    // The last thing the lesson needed (its quiz already passed, its practices done): it completes now.
    const { data: node } = await admin.from('curriculum_nodes').select('id, blocks, lesson_type').eq('id', a.node.id).maybeSingle();
    if (node && Array.isArray(node.blocks) && node.blocks.some((x: { type?: string }) => x.type === 'quiz') && !(await lessonWorkMissing(admin, user.id, node))) {
      const { data: tries } = await admin.from('lesson_quiz_attempts').select('score, total').eq('user_id', user.id).eq('node_id', node.id);
      if ((tries ?? []).some((t) => t.total === 0 || t.score >= Math.floor(t.total * QUIZ_PASS_MARK))) await admin.from('lesson_completions').upsert({ user_id: user.id, node_id: node.id }, { onConflict: 'user_id,node_id' });
    }
    return NextResponse.json({ ok: true, submission: data, message: 'Handed in. Your facilitator will mark it.' });
  }
  const { data, error } = await admin.from('lesson_submissions').upsert({ ...row, status: cur?.status === 'returned' ? 'returned' : 'draft' }, { onConflict: 'user_id,node_id,block_id' }).select(SELECT).single();
  if (error) return bad('Not saved.', 500);
  return NextResponse.json({ ok: true, submission: data });
}
