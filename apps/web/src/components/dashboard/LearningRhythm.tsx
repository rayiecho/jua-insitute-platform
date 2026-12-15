import Link from 'next/link';
import { CLASS_MIN, CLASS_WEEKS, COHORT_WEEKS, OFFICE_AI_MIN, OFFICE_HUMAN_MIN } from '@/lib/timetable';

/** The cohort rhythm (Admin -> Timetable & groups), in one place for learners. */
export const RHYTHM = [
  { what: 'Live class with your facilitator', time: `${CLASS_MIN} min`, when: `every week, weeks 1–${CLASS_WEEKS}`, note: 'For each of your programmes, with your group. The time is in your Calendar.', href: '/dashboard/calendar' },
  { what: 'Live class with the AI tutor', time: `${CLASS_MIN} min`, when: `every week, weeks 1–${CLASS_WEEKS}`, note: 'For each of your programmes, with your group, in Live learning.', href: '/dashboard/calendar' },
  { what: 'Office hour for guidance', time: `${OFFICE_HUMAN_MIN} min`, when: `once a week, all ${COHORT_WEEKS} weeks`, note: 'One-to-one with a facilitator. You book it.', href: '/dashboard/bookings' },
  { what: 'One-on-one coaching with the AI tutor', time: `${OFFICE_AI_MIN} min`, when: 'once a month', note: 'Book a time that suits you; it goes into your calendar.', href: '/dashboard/tutor' },
  { what: 'The learning platform', time: 'any time', when: 'every day', note: 'Lessons, practice, quizzes and assignments, also offline.', href: '/dashboard/courses' },
] as const;

export function LearningRhythm({ compact = false }: { compact?: boolean }) {
  return (
    <section className="rounded-3xl border border-border bg-white p-6">
      <h2 className="font-serif text-xl font-semibold text-ink">Your learning rhythm</h2>
      {!compact && <p className="mt-1 text-sm text-ink/60">Weeks 1–{CLASS_WEEKS} build your skills; weeks 9–{COHORT_WEEKS} are your mission. Kenya time.</p>}
      <ul className={`mt-4 grid gap-3 ${compact ? 'sm:grid-cols-2 lg:grid-cols-5' : 'sm:grid-cols-2'}`}>
        {RHYTHM.map((r) => (
          <li key={r.what}>
            <Link href={r.href} className="block h-full rounded-2xl bg-card p-4 transition hover:bg-gold/15">
              <p className="font-serif text-2xl font-semibold text-ink">{r.time}</p>
              <p className="mt-1 text-sm font-semibold text-ink">{r.what}</p>
              <p className="text-xs text-tan">{r.when}</p>
              {!compact && <p className="mt-1 text-xs text-ink/60">{r.note}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
