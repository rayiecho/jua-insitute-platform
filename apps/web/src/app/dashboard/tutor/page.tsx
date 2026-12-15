import Link from 'next/link';
import { WeeklyTutor } from '@/components/tutor/WeeklyTutor';
import { TutorMemory, type MemoryRow } from '@/components/tutor/TutorMemory';
import { LEARNER_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';
import { one, portalLearner } from '@/lib/portal/core';
import { kenyaMonthEnds, tutorWeek } from '@/lib/tutor';
import { aiSlots, googleCalendarUrl } from '@/lib/portal/booking';

export const dynamic = 'force-dynamic';

/** The learner's 20 minutes a month with the AI tutor: booked first, then started at the booked time. */
export default async function TutorPage() {
  const { admin, learner } = await portalLearner('/dashboard/tutor');
  const [{ data: enr }, week] = await Promise.all([
    admin.from('enrollments').select('last_viewed_at, course:courses!inner(id, title, status)').eq('user_id', learner.id).eq('course.status', 'live').order('last_viewed_at', { ascending: false, nullsFirst: false }),
    tutorWeek(admin, learner.id),
  ]);
  const courses = (enr ?? []).map((e) => one(e.course as unknown as { id: string; title: string } | { id: string; title: string }[])).filter((c): c is { id: string; title: string } => Boolean(c));
  // This month's booking (or one coming up); with none, the free times to choose from.
  const { data: booked } = await admin.from('bookings').select('id, starts_at, duration_minutes, topic').eq('user_id', learner.id).eq('kind', 'ai').eq('status', 'approved').gte('starts_at', new Date(Date.now() - 2 * 3600_000).toISOString()).order('starts_at').limit(1).maybeSingle();
  const booking = booked && Date.parse(booked.starts_at) + (booked.duration_minutes + 10) * 60_000 > Date.now() ? booked : null;
  const slots = booking ? [] : await aiSlots(admin).catch(() => []);
  // What the programme AI tutors remember about this learner (they can clear it).
  const { data: mem } = await admin.from('tutor_learner_memory').select('programme_slug, attendance, weak_topics, strong_topics, updated_at').eq('user_id', learner.id);
  const slugs = (mem ?? []).map((m) => m.programme_slug as string);
  const [{ data: tutorRows }, { data: courseRows }] = slugs.length
    ? await Promise.all([admin.from('programme_tutors').select('programme_slug, name').in('programme_slug', slugs), admin.from('courses').select('slug, title').in('slug', slugs)])
    : [{ data: [] }, { data: [] }];
  const memory: MemoryRow[] = (mem ?? []).map((m) => ({
    slug: m.programme_slug as string,
    tutor: ((tutorRows ?? []).find((t) => t.programme_slug === m.programme_slug)?.name as string | undefined) ?? 'AI tutor',
    programme: ((courseRows ?? []).find((c) => c.slug === m.programme_slug)?.title as string | undefined) ?? (m.programme_slug as string),
    attendance: (m.attendance as number | null) ?? 0,
    weak: (m.weak_topics as string[] | null) ?? [],
    strong: (m.strong_topics as string[] | null) ?? [],
    updated: new Date(m.updated_at as string).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' }),
  }));
  const opensAgain = new Date(kenyaMonthEnds()).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Nairobi' });
  return (
    <div className="max-w-4xl">
      <SectionTabs tabs={LEARNER_LIVE_TABS} />
      <h1 className="font-serif text-3xl font-semibold text-ink">AI tutor</h1>
      <p className="mt-1 mb-6 text-ink/60">Your one-on-one coaching with the AI tutor: 20 minutes each month, at a time you book.</p>
      {courses.length ? (
        <WeeklyTutor
          learner={{ id: learner.id, firstName: learner.first_name, lastName: learner.last_name, email: learner.email }}
          courses={courses}
          secondsLeft={week.left}
          limitMinutes={Math.round(week.limit / 60)}
          opensAgain={opensAgain}
          booking={booking}
          slots={slots}
          calendarUrl={booking ? googleCalendarUrl({ ...booking, topic: `Jua AI tutor: ${booking.topic}` }, '/dashboard/tutor') : null}
        />
      ) : (
        <p className="rounded-2xl border border-border bg-card p-6 text-ink/70">
          Join a course first, then your AI tutor can teach you from it.{' '}
          <Link href="/dashboard/courses" className="font-semibold text-tan">
            Open the course library
          </Link>
        </p>
      )}
      <TutorMemory rows={memory} />
      <p className="mt-6 text-sm text-ink/60">
        Notes from your AI tutor, your classes and your office hours are all in{' '}
        <Link href="/dashboard/notes" className="font-semibold text-tan">
          My notes
        </Link>
        .
      </p>
    </div>
  );
}
