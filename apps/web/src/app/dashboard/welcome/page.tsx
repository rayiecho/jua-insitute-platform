import Link from 'next/link';
import { LogoMark } from '@/components/brand/Logo';
import { InstallButton } from '@/components/app/InstallApp';
import { NAV_GROUPS } from '@/components/dashboard/nav';
import { portalLearner } from '@/lib/portal/core';
import { LearningRhythm } from '@/components/dashboard/LearningRhythm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Welcome · Jua' };

const START = [
  ['Install the app', 'One tap puts Jua on your phone or computer, and the lessons you open keep working offline.', '/install'],
  ['Check Today', 'Every week, Today shows what to do: your next lessons, your classes, your office hour and your AI coaching time.', '/dashboard'],
  ['Open your programme', 'Learn week by week: lessons, practice, quizzes, essays and puzzles. Each week opens on the cohort schedule.', '/dashboard/courses'],
  ['Talk with the AI tutor', 'Your private 20-minute one-on-one coaching session each month, at a time you book. Book office hours with a facilitator when you need a person.', '/dashboard/tutor'],
  ['Build your mission', 'In weeks 9–12, turn your idea into a plan with real numbers and a prototype, with mentors and coaches.', '/dashboard/mission'],
] as const;

/** Welcome: an overview of the whole learning app and how to use it. */
export default async function WelcomePage() {
  const { learner } = await portalLearner('/dashboard/welcome');
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <section className="relative overflow-hidden rounded-[2rem] bg-ink p-8 text-white sm:p-10">
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10">
            <LogoMark className="h-11 w-11" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Welcome to Jua</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Karibu{learner.first_name ? `, ${learner.first_name}` : ''}!</h1>
          </div>
          <InstallButton />
        </div>
        <p className="mt-5 max-w-2xl text-lg text-white/75">This is your learning app: everything for your Jua Programme in one place. Here is how it works, and what every tab is for.</p>
      </section>

      <LearningRhythm />

      <section>
        <h2 className="font-serif text-2xl font-semibold text-ink">Start here</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {START.map(([t, d, href], i) => (
            <li key={t}>
              <Link href={href} className="flex h-full flex-col rounded-3xl border border-border bg-white p-5 transition hover:border-gold hover:shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold font-serif font-semibold text-ink">{i + 1}</span>
                <span className="mt-3 font-semibold text-ink">{t}</span>
                <span className="mt-1 text-sm leading-relaxed text-ink/65">{d}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-semibold text-ink">Every tab, explained</h2>
        <div className="mt-4 space-y-6">
          {NAV_GROUPS.map((g) => (
            <div key={g.label}>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-tan">{g.label}</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((n) => (
                  <Link key={n.href} href={n.href} className="flex gap-3 rounded-2xl border border-border bg-white p-4 transition hover:border-gold">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-gold">
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d={n.icon} />
                      </svg>
                    </span>
                    <span>
                      <span className="block font-semibold text-ink">{n.label}</span>
                      <span className="block text-sm leading-snug text-ink/65">{n.blurb}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ['📶', 'Low on data?', 'Turn on Low data mode in your account menu (your initials, top right): pictures and videos then load only when you tap them.'],
          ['✈️', 'No internet?', 'Lessons you opened before still open. Lessons you finish offline are sent when you are back online.'],
          ['🙋', 'Need help?', 'Ask in Community, book office hours with a facilitator, or write to Support.'],
        ].map(([i, t, d]) => (
          <div key={t} className="rounded-3xl bg-card p-5">
            <p className="text-2xl" aria-hidden>
              {i}
            </p>
            <p className="mt-2 font-semibold text-ink">{t}</p>
            <p className="mt-1 text-sm text-ink/70">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
