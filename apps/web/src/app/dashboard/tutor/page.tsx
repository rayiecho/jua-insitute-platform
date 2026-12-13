import Link from 'next/link';
import { WeeklyTutor } from '@/components/tutor/WeeklyTutor';
import { LEARNER_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';
import { one, portalLearner } from '@/lib/portal/core';
import { kenyaMonthEnds, tutorWeek } from '@/lib/tutor';

export const dynamic = 'force-dynamic';

/** The learner's 20 minutes a month with the AI tutor: no booking. */
export default async function TutorPage() {
  const { admin, learner } = await portalLearner('/dashboard/tutor');
  const [{ data: enr }, week] = await Promise.all([
    admin.from('enrollments').select('last_viewed_at, course:courses!inner(id, title, status)').eq('user_id', learner.id).eq('course.status', 'live').order('last_viewed_at', { ascending: false, nullsFirst: false }),
    tutorWeek(admin, learner.id),
  ]);
  const courses = (enr ?? []).map((e) => one(e.course as unknown as { id: string; title: string } | { id: string; title: string }[])).filter((c): c is { id: string; title: string } => Boolean(c));
  const opensAgain = new Date(kenyaMonthEnds()).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Nairobi' });
  return (
    <div className="max-w-4xl">
      <SectionTabs tabs={LEARNER_LIVE_TABS} />
      <h1 className="font-serif text-3xl font-semibold text-ink">AI tutor</h1>
      <p className="mt-1 mb-6 text-ink/60">Your one-on-one coaching with the AI tutor: 20 minutes each month, whenever suits you.</p>
      {courses.length ? (
        <WeeklyTutor
          learner={{ id: learner.id, firstName: learner.first_name, lastName: learner.last_name, email: learner.email }}
          courses={courses}
          secondsLeft={week.left}
          limitMinutes={Math.round(week.limit / 60)}
          opensAgain={opensAgain}
        />
      ) : (
        <p className="rounded-2xl border border-border bg-card p-6 text-ink/70">
          Join a course first, then your AI tutor can teach you from it.{' '}
          <Link href="/dashboard/courses" className="font-semibold text-tan">
            Open the course library
          </Link>
        </p>
      )}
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
