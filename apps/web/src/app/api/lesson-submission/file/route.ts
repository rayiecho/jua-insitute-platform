import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { getSessionUser } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { mediaBucket } from '@/lib/media';
import { FIELD_FILES_MAX, FIELD_SEP, FILE_ACCEPT, FILE_MAX, assignmentAt, fieldFileBlock, mayMark, takesFiles } from '@/lib/submissions';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const SELECT = 'id, text, link, file_name, file_size, status, submitted_at, score, feedback, reviewed_at';

/** Upload the file for an assignment (the request body is the file). Replaces an earlier file. */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const q = new URL(request.url).searchParams;
  const admin = createAdminClient();
  const a = await assignmentAt(admin, q.get('nodeId') ?? '', q.get('block') ?? '');
  // A capstone part that takes files (?field=<id>), or the assignment's one file.
  const fieldId = q.get('field');
  const field = fieldId ? (a?.block.fields ?? []).find((f) => f.id === fieldId && takesFiles(f)) : null;
  if (!a || (fieldId ? !field : !a.block.submit.includes('file'))) return bad('This assignment does not take files.', 404);
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', user.id).eq('course_id', a.node.course_id).maybeSingle();
  if (!enr) return bad('Join this programme first.', 403);
  const name = (q.get('name') ?? 'file').replace(/[^\w.\- ]+/g, '').slice(0, 120) || 'file';
  const type = request.headers.get('content-type') ?? 'application/octet-stream';
  const size = Number(request.headers.get('content-length') ?? 0);
  if (size > FILE_MAX) return bad('That file is bigger than 20 MB. Please make it smaller, or share a link instead.', 413);
  if (!FILE_ACCEPT[a.block.files ?? 'any'].ok(type, name)) return bad(`Please upload: ${FILE_ACCEPT[a.block.files ?? 'any'].label}.`);
  const { data: main } = await admin.from('lesson_submissions').select('status, file_key').eq('user_id', user.id).eq('node_id', a.node.id).eq('block_id', a.block.id).maybeSingle();
  if (main?.status === 'reviewed' || main?.status === 'submitted') return bad('This work is already handed in.', 409);
  // Where the file goes: the assignment's own row, or a row of its own for a capstone part.
  let target = a.block.id;
  if (field) {
    const { data: mine } = await admin.from('lesson_submissions').select('block_id').eq('user_id', user.id).eq('node_id', a.node.id).like('block_id', `${a.block.id}${FIELD_SEP}${field.id}${FIELD_SEP}%`);
    const used = (mine ?? []).map((r) => Number(String(r.block_id).split(FIELD_SEP)[2]));
    if (field.multiple && used.length >= FIELD_FILES_MAX) return bad(`Up to ${FIELD_FILES_MAX} files here. Remove one first.`);
    target = fieldFileBlock(a.block.id, field.id, field.multiple ? Math.max(-1, ...used) + 1 : 0);
  }
  const { data: cur } = target === a.block.id ? { data: main } : await admin.from('lesson_submissions').select('status, file_key').eq('user_id', user.id).eq('node_id', a.node.id).eq('block_id', target).maybeSingle();
  const bucket = await mediaBucket();
  if (!bucket) return bad('File uploads are not available right now.', 503);
  const body = await request.arrayBuffer();
  if (body.byteLength > FILE_MAX) return bad('That file is bigger than 20 MB.', 413);
  const key = `submissions/${user.id}/${crypto.randomUUID()}-${name.replace(/\s+/g, '-')}`;
  await bucket.put(key, body, { httpMetadata: { contentType: type, contentDisposition: `attachment; filename="${name}"` } });
  if (cur?.file_key) await bucket.delete(cur.file_key).catch(() => undefined);
  const { data, error } = await admin
    .from('lesson_submissions')
    .upsert({ user_id: user.id, node_id: a.node.id, block_id: target, file_key: key, file_name: name, file_size: body.byteLength, file_type: type, status: cur?.status === 'returned' ? 'returned' : 'draft', updated_at: new Date().toISOString() }, { onConflict: 'user_id,node_id,block_id' })
    .select(SELECT)
    .single();
  if (error) return bad('Not saved. Please try again.', 500);
  return NextResponse.json({ ok: true, submission: data });
}

/** Open a handed-in file: the learner who sent it, or staff who may mark that programme. */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad('Not found.', 404);
  const admin = createAdminClient();
  const { data: s } = await admin.from('lesson_submissions').select('user_id, file_key, file_name, file_type, node:curriculum_nodes(course_id)').eq('id', id).maybeSingle();
  if (!s?.file_key) return bad('Not found.', 404);
  const course = (Array.isArray(s.node) ? s.node[0] : s.node) as { course_id: string } | null;
  if (s.user_id !== user.id && !(course && (await mayMark(course.course_id)))) return bad('Not allowed.', 403);
  const bucket = await mediaBucket();
  const obj = await bucket?.get(s.file_key);
  if (!obj) return bad('The file is no longer there.', 404);
  return new NextResponse(obj.body as ReadableStream, { headers: { 'content-type': s.file_type ?? 'application/octet-stream', 'content-disposition': `inline; filename="${(s.file_name ?? 'file').replace(/"/g, '')}"`, 'cache-control': 'private, no-store' } });
}

/** Remove one of the learner's capstone files before handing in. */
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad('Not found.', 404);
  const admin = createAdminClient();
  const { data: f } = await admin.from('lesson_submissions').select('id, user_id, node_id, block_id, file_key').eq('id', id).maybeSingle();
  if (!f || f.user_id !== user.id || !String(f.block_id).includes(FIELD_SEP)) return bad('Not found.', 404);
  const { data: main } = await admin.from('lesson_submissions').select('status').eq('user_id', user.id).eq('node_id', f.node_id).eq('block_id', String(f.block_id).split(FIELD_SEP)[0]).maybeSingle();
  if (main?.status === 'reviewed' || main?.status === 'submitted') return bad('This work is already handed in.', 409);
  const bucket = await mediaBucket();
  if (f.file_key) await bucket?.delete(f.file_key).catch(() => undefined);
  await admin.from('lesson_submissions').delete().eq('id', f.id);
  return NextResponse.json({ ok: true });
}
