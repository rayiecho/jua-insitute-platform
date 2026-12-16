import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { loadAccess } from '@/lib/access';
import { tell } from '@/lib/access/money';
import { tierName } from '@/lib/access/scholarships';
import { oldProgramIds } from '@/lib/courses/old';
import { T } from '@/content/access-text';
import { programmeDaily } from '@/lib/programme';
import { tutorsDaily } from '@/lib/tutors/daily';
import { scheduleOfficeHours } from '@/lib/live/officeHours';

/**
 * Once a day (GitHub Actions, .github/workflows/daily-access.yml, with CRON_SECRET):
 *  - award offers not accepted in time expire, and the learner is told;
 *  - reminders on day 10 and day 13 of the free weeks to apply or choose how to pay;
 *  - reminders to scholars inactive for scholar_inactive_weeks (staff decide any pause).
 *  - class notes and AI tutor notes older than 240 days (the course and 6 months) are deleted.
 * Each message is sent once (checked against earlier notifications). Safe to run more than once.
 */
const DAY = 86_400_000;

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const sent = { expired: 0, reminders: 0, inactive: 0 };
  const already = async (userId: string, title: string, sinceDays = 3650) => {
    const { count } = await admin.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('title', title).gte('created_at', new Date(Date.now() - sinceDays * DAY).toISOString());
    return (count ?? 0) > 0;
  };

  // 1–3 (the old pay-per-course model: per-course free weeks, per-course scholarship offers and
  //  "we miss you" reminders) are switched off: Jua now runs as one programme, with admission and the
  //  scholarship decided at application (step 5). Learners no longer get "your free weeks end" emails.
  if (process.env.LEGACY_ACCESS_REMINDERS === 'on') await legacyReminders(admin, now, sent, already);

  // 4. Notes are kept for the course and 6 months after (migration 0028): older class notes (with
  //    their lines) and AI tutor notes are deleted.
  const keepFrom = new Date(Date.now() - 240 * DAY).toISOString();
  const [{ count: oldClass }, { count: oldTutor }] = await Promise.all([
    admin.from('class_notes').delete({ count: 'exact' }).lt('held_at', keepFrom),
    admin.from('tutor_notes').delete({ count: 'exact' }).lt('created_at', keepFrom),
  ]);

  // 5. The Jua Programme: offers not accepted in time, and second-instalment reminders.
  const programme = await programmeDaily(admin).catch((e) => ({ error: (e as Error).message }));

  // 6. The AI tutors: classes they missed, urgent flags left open, low ratings, 6-month transcript cleanup.
  const tutors = await tutorsDaily(admin).catch((e) => ({ error: (e as Error).message }));
  // 7. AI group office hours for the next two weeks.
  const officeHours = await scheduleOfficeHours(admin).catch((e) => ({ error: (e as Error).message }));
  return NextResponse.json({ ok: true, ...sent, notes_deleted: (oldClass ?? 0) + (oldTutor ?? 0), programme, tutors, officeHours });
}

/** The old pay-per-course reminders, kept only behind LEGACY_ACCESS_REMINDERS=on. */
async function legacyReminders(admin: ReturnType<typeof createAdminClient>, now: string, sent: { expired: number; reminders: number; inactive: number }, already: (userId: string, title: string, sinceDays?: number) => Promise<boolean>) {
  // 1. Offers not accepted in time.
  const { data: late } = await admin.from('scholarship_applications').select('id, user_id, course_id').eq('status', 'awarded').lt('offer_expires_at', now);
  for (const a of late ?? []) {
    const { data: done } = await admin.from('scholarship_applications').update({ status: 'expired', updated_at: now }).eq('id', a.id).eq('status', 'awarded').select('id');
    if (done?.length) {
      await tell(admin, a.user_id, 'Your scholarship offer expired', T.expired, `/dashboard/access?course=${a.course_id}`);
      sent.expired++;
    }
  }

  // 2. Day 10 and day 13 of the free weeks.
  const old = await oldProgramIds(admin);
  const { data: enr } = await admin.from('enrollments').select('user_id, course_id').gte('enrolled_at', new Date(Date.now() - 20 * DAY).toISOString());
  for (const e of (enr ?? []).filter((x) => !old.has(x.course_id))) {
    const a = await loadAccess(admin, e.user_id, e.course_id).catch(() => null);
    if (!a || !a.ready || a.status !== 'free_only') continue;
    const st = a.application?.status;
    if (st && ['submitted', 'under_review', 'awarded', 'accepted', 'waitlisted'].includes(st)) continue;
    const href = `/dashboard/access?course=${e.course_id}`;
    const msg = a.freeDaysLeft === 4 ? ['Your free weeks end in 4 days', T.reminder10] : a.freeDaysLeft === 1 ? ['Your free weeks end tomorrow', T.reminder13] : null;
    if (msg && !(await already(e.user_id, `${msg[0]}: ${a.course.title}`))) {
      await tell(admin, e.user_id, `${msg[0]}: ${a.course.title}`, msg[1], href);
      sent.reminders++;
    }
  }

  // 3. Scholars who have gone quiet.
  const { data: settingsRow } = await admin.from('app_integrations').select('value').eq('key', 'access').maybeSingle();
  const inactiveWeeks = Number((settingsRow?.value as { scholar_inactive_weeks?: number } | null)?.scholar_inactive_weeks) || 3;
  const { data: scholars } = await admin.from('scholarship_applications').select('id, user_id, course_id, tier_awarded, accepted_at').eq('status', 'accepted');
  for (const s of scholars ?? []) {
    const [{ data: last }, { data: prac }] = await Promise.all([
      admin.from('lesson_completions').select('completed_at, node:curriculum_nodes!inner(course_id)').eq('user_id', s.user_id).eq('node.course_id', s.course_id).order('completed_at', { ascending: false }).limit(1),
      admin.from('practice_days').select('day').eq('user_id', s.user_id).eq('course_id', s.course_id).order('day', { ascending: false }).limit(1),
    ]);
    const lastAt = Math.max(last?.[0] ? Date.parse(last[0].completed_at) : 0, prac?.[0] ? Date.parse(String(prac[0].day)) : 0, s.accepted_at ? Date.parse(s.accepted_at) : 0);
    if (Date.now() - lastAt < inactiveWeeks * 7 * DAY) continue;
    const title = 'We miss you at Jua';
    if (await already(s.user_id, title, 7)) continue;
    await tell(admin, s.user_id, title, `Your ${tierName(s.tier_awarded)} needs you to keep learning every week. Open your course today: your progress is saved.`, '/dashboard/courses');
    sent.inactive++;
  }

}
