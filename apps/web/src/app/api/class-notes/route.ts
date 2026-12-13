import { NextResponse } from 'next/server';
import { moveToBin } from '@/lib/recycle';
import { rateLimited } from '@/lib/auth/guards';
import { makeClassReport, notesViewer } from '@/lib/notes';
import { facilitatorContext } from '@/lib/facilitator';

/**
 * Class notes for a facilitator's Google Meet class (facilitators and staff only):
 *   { action: 'start', course_id, title }         → { id } then the page sends sound to /api/class-notes/lines
 *   { action: 'paste', course_id, title, text }   → notes written from pasted text (Meet's transcript or own notes)
 *   { action: 'finish', id }                      → writes (or writes again) the notes
 *   { action: 'delete', id }
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

export async function POST(request: Request) {
  if (await rateLimited(request, 'class-notes', 20, 60_000)) return bad('Please wait a minute.', 429);
  const v = await notesViewer();
  if (!v) return bad('Please sign in.', 401);
  if (!v.staff) return bad('Only facilitators can make class notes.', 403);
  const { admin, fac } = v;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (b.action === 'start' || b.action === 'paste') {
    const title = text(b.title, 160);
    const courseId = text(b.course_id, 40);
    if (!title) return bad('Please give the class a title, for example "Week 3: pricing".');
    const { data: course } = await admin.from('courses').select('id').eq('id', courseId).maybeSingle();
    if (!course) return bad('Please choose the course.');
    const ctx = await facilitatorContext();
    if (v.fac && !ctx?.courseIds.includes(courseId)) return bad('You can make class notes only for the programmes you teach.', 403);
    if (b.action === 'paste') {
      const body = text(b.text, 100_000);
      if (body.split(/\s+/).length < 40) return bad('Please paste more: at least a few sentences of what was taught.');
      const { data: n, error } = await admin.from('class_notes').insert({ course_id: courseId, facilitator_id: fac?.id ?? null, title, source: 'pasted', status: 'recording' }).select('id').single();
      if (error || !n) return bad('We could not save this. Please try again.', 500);
      const at = Date.now();
      const parts = body.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean).slice(0, 4000);
      await admin.from('class_note_lines').insert(parts.map((p, i) => ({ note_id: n.id, speaker: 'Notes', said_at: new Date(at + i).toISOString(), text: p.slice(0, 4000) })));
      const r = await makeClassReport(admin, n.id);
      return r.ok ? NextResponse.json({ ok: true, id: n.id, message: r.message }) : bad(r.message, 409);
    }
    const { data: n, error } = await admin.from('class_notes').insert({ course_id: courseId, facilitator_id: fac?.id ?? null, title }).select('id').single();
    if (error || !n) return bad('We could not start the notes. Please try again.', 500);
    return NextResponse.json({ ok: true, id: n.id });
  }

  const id = text(b.id, 40);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad('Class not found.', 404);
  if (b.action === 'finish') {
    const r = await makeClassReport(admin, id);
    return r.ok ? NextResponse.json({ ok: true, message: r.message }) : bad(r.message, 409);
  }
  if (b.action === 'delete') {
    const { data: n } = await admin.from('class_notes').select('title').eq('id', id).maybeSingle();
    const r = await moveToBin(admin, { area: 'Facilitator', label: `Class notes: ${n?.title ?? 'a class'}`, by: v.user.email ?? '', parts: [{ table: 'class_notes', match: { id } }, { table: 'class_note_lines', match: { note_id: id } }] });
    return !r.ok ? bad(r.error, 500) : NextResponse.json({ ok: true, message: 'Moved to the recycle bin.' });
  }
  return bad('Unknown action.');
}
