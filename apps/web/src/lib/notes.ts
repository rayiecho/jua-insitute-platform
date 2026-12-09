import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, isAdmin } from '@/lib/auth/guards';
import { one, type Db } from '@/lib/portal/core';
import { writeReport, type Report } from '@/lib/portal/meet';

/**
 * Notes that tie the week together: class notes (a facilitator's Google Meet class), AI tutor notes
 * and office-hours reports (meet_reports). Each is written by AI from the words said; no audio is kept.
 * Who reads what:
 *  - class notes: learners in that course, every active facilitator, staff;
 *  - a learner's AI tutor notes and office-hours reports: that learner, active facilitators, staff.
 */
export type { Report };

export async function facilitatorOf(admin: Db, email: string | null | undefined) {
  if (!email) return null;
  const { data } = await admin.from('facilitators').select('id, name, email').eq('email', email.toLowerCase()).eq('active', true).maybeSingle();
  return data as { id: string; name: string; email: string } | null;
}

/** The signed-in person and what they may read. */
export async function notesViewer() {
  const user = await getSessionUser();
  if (!user) return null;
  const admin = createAdminClient();
  const fac = await facilitatorOf(admin, user.email);
  return { user, admin, fac, staff: isAdmin(user.email) || Boolean(fac) };
}

export type ClassNote = { id: string; course_id: string; title: string; held_at: string; status: string; source: string; report: Report | null; course?: string; facilitator?: string };
export type TutorNote = { id: string; user_id: string; course_id: string | null; seconds: number; report: Report; created_at: string; course?: string };
export type OfficeHour = { id: string; topic: string; starts_at: string; facilitator: string; report: Report | null };

const title = (c: unknown) => one(c as { title: string } | { title: string }[] | null)?.title;
const name = (f: unknown) => one(f as { name: string } | { name: string }[] | null)?.name;

/** Everything one learner can read: their courses' class notes, their AI tutor notes and office hours. */
export async function learnerNotes(admin: Db, userId: string, limit = 30) {
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', userId);
  const courses = (enr ?? []).map((e) => e.course_id as string);
  const [{ data: cls }, { data: tut }, { data: bk }] = await Promise.all([
    courses.length
      ? admin.from('class_notes').select('id, course_id, title, held_at, status, source, report, course:courses(title), facilitator:facilitators(name)').in('course_id', courses).eq('status', 'ready').order('held_at', { ascending: false }).limit(limit)
      : Promise.resolve({ data: [] }),
    admin.from('tutor_notes').select('id, user_id, course_id, seconds, report, created_at, course:courses(title)').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit),
    admin.from('bookings').select('id, topic, starts_at, facilitator:facilitators(name), report:meet_reports(status, report)').eq('user_id', userId).eq('kind', 'human').eq('status', 'approved').lt('starts_at', new Date().toISOString()).order('starts_at', { ascending: false }).limit(limit),
  ]);
  const classNotes: ClassNote[] = ((cls ?? []) as Record<string, unknown>[]).map((c) => ({ ...(c as unknown as ClassNote), course: title(c.course), facilitator: name(c.facilitator) }));
  const tutorNotes: TutorNote[] = ((tut ?? []) as Record<string, unknown>[]).map((t) => ({ ...(t as unknown as TutorNote), course: title(t.course) }));
  const officeHours: OfficeHour[] = ((bk ?? []) as Record<string, unknown>[])
    .map((b) => {
      const r = one(b.report as { status: string; report: Report } | { status: string; report: Report }[] | null);
      return { id: b.id as string, topic: b.topic as string, starts_at: b.starts_at as string, facilitator: name(b.facilitator) ?? '', report: r?.status === 'ready' ? r.report : null };
    })
    .filter((b) => b.report);
  return { classNotes, tutorNotes, officeHours };
}

/** Writes (or writes again) the notes of a class from its lines. One writer at a time. */
export async function makeClassReport(admin: Db, id: string): Promise<{ ok: boolean; message: string }> {
  const { data: n } = await admin.from('class_notes').select('id, title, held_at, status, updated_at, line_count, course:courses(title), facilitator:facilitators(name)').eq('id', id).maybeSingle();
  if (!n) return { ok: false, message: 'Class not found.' };
  const lines: { speaker: string; text: string }[] = [];
  for (let from = 0; from < 8000; from += 1000) {
    const { data } = await admin.from('class_note_lines').select('speaker, text').eq('note_id', id).order('said_at').range(from, from + 999);
    lines.push(...((data ?? []) as { speaker: string; text: string }[]));
    if ((data ?? []).length < 1000) break;
  }
  if (lines.reduce((k, l) => k + l.text.split(/\s+/).length, 0) < 40) {
    await admin.from('class_notes').update({ status: 'failed', updated_at: new Date().toISOString() }).eq('id', id);
    return { ok: false, message: 'Not enough was heard to write notes. Check that the class tab was shared with its sound, or paste the notes instead.' };
  }
  if (n.status === 'ready' && n.line_count === lines.length) return { ok: true, message: 'The notes are ready.' };
  if (n.status === 'making' && Date.now() - new Date(n.updated_at).getTime() < 3 * 60_000) return { ok: true, message: 'The notes are being written.' };
  const { data: mine } = await admin.from('class_notes').update({ status: 'making', updated_at: new Date().toISOString() }).eq('id', id).eq('updated_at', n.updated_at).select('id');
  if (!mine?.length) return { ok: true, message: 'The notes are being written.' };
  const report = await writeReport(
    `Group class (several learners) taught by a facilitator on Google Meet. Write the notes for every learner in the course, including those who missed it.\nTopic: ${n.title}\nCourse: ${title(n.course) ?? ''}\nFacilitator: ${name(n.facilitator) ?? ''}\n\n${lines.map((l) => `${l.speaker}: ${l.text}`).join('\n').slice(0, 120_000)}`,
  );
  if (!report) {
    await admin.from('class_notes').update({ status: 'failed', updated_at: new Date().toISOString() }).eq('id', id);
    return { ok: false, message: 'The notes could not be written just now. Please try again.' };
  }
  await admin.from('class_notes').update({ status: 'ready', report, line_count: lines.length, updated_at: new Date().toISOString() }).eq('id', id);
  return { ok: true, message: 'The class notes are ready, and learners in the course can read them now.' };
}
