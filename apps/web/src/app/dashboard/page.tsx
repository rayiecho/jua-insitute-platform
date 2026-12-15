import Link from 'next/link';
import { courseRecords, fullName, one, portalLearner } from '@/lib/portal/core';
import { FINAL_WPM, TYPING_STAGES } from '@/content/typing';
import { tutorWeek } from '@/lib/tutor';
import { cohortOf, dayLabel } from '@/lib/cohort';
import { classEvents, learnerGroups } from '@/lib/groups';
import { COHORT } from '@/content/programme';
import { LearningRhythm } from '@/components/dashboard/LearningRhythm';

export const dynamic = 'force-dynamic';

function Ring({ pct, label }: { pct: number; label: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 64 64" className="h-20 w-20 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="#eadcc3" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="#E8A93C" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, pct / 100))} />
      </svg>
      <p className="-mt-[3.4rem] mb-6 font-serif text-lg font-semibold text-ink">{pct}%</p>
      <p className="text-xs text-ink/55">{label}</p>
    </div>
  );
}

/** Today: what to do this week. */
export default async function TodayPage() {
  const { admin, learner } = await portalLearner();
  const [records, place, week, { data: next }] = await Promise.all([
    courseRecords(admin, learner.id),
    cohortOf(admin, learner.id),
    tutorWeek(admin, learner.id).catch(() => null),
    admin.from('bookings').select('id, topic, starts_at, status, kind, facilitator:facilitators(name)').eq('user_id', learner.id).in('status', ['requested', 'approved']).gte('starts_at', new Date().toISOString()).order('starts_at').limit(4),
  ]);
  const name = fullName(learner);
  // The typing course is required for everyone: shown here until the 1-minute test is passed.
  const { data: typing } = await admin.from('typing_results').select('stage').eq('user_id', learner.id).eq('passed', true);
  const typingDone = new Set((typing ?? []).map((t) => t.stage as number));
  const typingComplete = typingDone.has(TYPING_STAGES.length + 1);
  // The next classes from the cohort timetable (this week and next).
  const myGroups = await learnerGroups(admin, learner.id);
  const nowMs = new Date().getTime();
  const soon = classEvents(myGroups).filter((e) => e.end > nowMs && e.at < nowMs + 8 * 86_400_000).slice(0, 4);
  const programmeTitle = new Map(records.map((r) => [r.courseId, r.title]));
  const done = records.reduce((n, r) => n + r.done, 0);
  const total = records.reduce((n, r) => n + r.total, 0);
  const tutorLeft = week ? Math.floor(week.left / 60) : null;
  const weekN = place && place.phase !== 'before' ? place.week : null;
  const headline =
    place?.phase === 'before'
      ? `${place.name} starts on ${COHORT.startsLabel}. Orientation runs ${COHORT.orientationLabel}.`
      : place?.phase === 'skills'
        ? `Week ${place.week} of 12 · building your skills`
        : place?.phase === 'mission'
          ? `Week ${place.week} of 12 · building your mission`
          : place?.phase === 'after'
            ? 'You have finished your cohort. Well done!'
            : done
              ? `You have finished ${done} lesson${done === 1 ? '' : 's'}. Keep going!`
              : 'Your first lesson is waiting for you.';

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section className="rounded-[2rem] bg-ink p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Nairobi' })}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Hello{name ? `, ${learner.first_name}` : ''}</h1>
        <p className="mt-2 text-white/75">{headline}</p>
        {weekN && (
          <div className="mt-5 flex gap-1" aria-label={`Week ${weekN} of 12`}>
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${i < weekN - 1 ? 'bg-gold' : i === weekN - 1 ? 'bg-white' : 'bg-white/15'}`} title={`Week ${i + 1}${i >= 8 ? ' (mission)' : ''}`} />
            ))}
          </div>
        )}
      </section>

      {!name && (
        <Link href="/dashboard/profile" className="flex items-center gap-4 rounded-2xl border border-gold bg-gold/10 p-4">
          <span className="flex-1 text-ink">
            <b>Add your name.</b> It is written on your certificates, letters and student ID.
          </span>
          <span className="font-semibold text-tan">Open my profile →</span>
        </Link>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/dashboard/tutor" className="rounded-3xl border border-border bg-white p-5 transition hover:border-gold">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">AI tutor this month</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">{tutorLeft != null ? `${tutorLeft} min` : '—'}</p>
          <p className="text-sm text-ink/60">of one-on-one coaching left this month · book a time</p>
        </Link>
        <Link href="/dashboard/progress" className="flex items-center gap-4 rounded-3xl border border-border bg-white p-5 transition hover:border-gold">
          <Ring pct={total ? Math.round((done / total) * 100) : 0} label="of all lessons" />
          <span className="text-sm text-ink/65">
            <b className="block font-serif text-2xl text-ink">{done}</b> lessons done
          </span>
        </Link>
        <Link href="/dashboard/mission" className="rounded-3xl border border-border bg-white p-5 transition hover:border-gold">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your mission</p>
          <p className="mt-2 font-semibold text-ink">{place?.phase === 'mission' ? 'Mission phase: build your project now' : 'Start thinking about the change you want to make'}</p>
          <p className="mt-1 text-sm text-ink/60">Open the mission builder →</p>
        </Link>
      </div>

      <LearningRhythm compact />

      {!typingComplete && (
        <Link href="/dashboard/typing" className="flex flex-wrap items-center gap-4 rounded-3xl border-2 border-gold/60 bg-gold/10 p-5 hover:bg-gold/20">
          <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Required</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink">The typing course: {typingDone.size} of {TYPING_STAGES.length + 1} steps done</span>
            <span className="block text-sm text-ink/65">A few minutes a day, until you type {FINAL_WPM} words a minute. Continue →</span>
          </span>
        </Link>
      )}

      <section>
        <h2 className="font-serif text-2xl font-semibold text-ink">{weekN && weekN <= 8 ? `This week: week ${weekN}` : 'Continue learning'}</h2>
        {!records.length && (
          <div className="mt-4 rounded-3xl border border-border bg-card px-8 py-12 text-center">
            <p className="text-ink/60">{place?.phase === 'before' ? `Your programmes open on ${COHORT.startsLabel}.` : 'You have not joined a programme yet.'}</p>
          </div>
        )}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {records.map((r) => {
            const wk = weekN && weekN <= 8 ? r.weeks[weekN - 1] : null;
            return (
              <div key={r.courseId} className="rounded-3xl border border-border bg-white p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold/15 font-serif text-xl font-semibold text-amber">{r.title[0]}</div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/courses/${r.slug}`} className="font-semibold text-ink hover:text-amber">
                      {r.title}
                    </Link>
                    <p className="text-xs text-ink/55">
                      {wk ? `${wk.label}: ${wk.done} of ${wk.total} lessons` : `${r.done} of ${r.total} lessons`}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
                      <div className="h-full bg-gold" style={{ width: `${wk && wk.total ? Math.round((wk.done / wk.total) * 100) : r.pct}%` }} />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  {r.certificateId ? (
                    <Link href={`/certificate/${r.certificateId}`} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
                      Certificate
                    </Link>
                  ) : (
                    r.nextSlug && (
                      <Link href={`/learn/${r.nextSlug}`} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">
                        {r.done ? 'Continue' : 'Start'} →
                      </Link>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="font-serif text-lg font-semibold text-ink">Coming up</h2>
          <ul className="mt-3 space-y-2">
            {soon.map((e) => (
              <li key={`${e.groupId}${e.kind}${e.at}`} className={`rounded-xl px-4 py-3 text-sm ${e.kind === 'human' ? 'bg-gold/15' : 'bg-card'}`}>
                <b className="text-ink">{new Date(e.at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}</b> · {e.kind === 'human' ? 'Class with your facilitator' : 'Live class with the AI tutor'}
                <span className="block text-ink/60">
                  {programmeTitle.get(e.courseId) ?? ''} · group {e.letter} · 45 min
                  {e.kind === 'human' && e.meetLink ? (
                    <>
                      {' · '}
                      <a href={e.meetLink} target="_blank" rel="noreferrer" className="font-semibold text-tan underline">
                        Join
                      </a>
                    </>
                  ) : null}
                </span>
              </li>
            ))}
            {(next ?? []).map((b) => (
              <li key={b.id} className="rounded-xl bg-card px-4 py-3 text-sm">
                <b className="text-ink">{new Date(b.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}</b> · {b.topic}
                <span className="block text-ink/60">
                  {b.kind === 'ai' ? 'AI tutor' : `Office hour · ${one(b.facilitator as unknown as { name: string } | { name: string }[])?.name ?? ''}`} · {b.status === 'approved' ? 'Approved' : 'Waiting for approval'}
                </span>
              </li>
            ))}
            {place?.payPlan === 'two' && place.award === 'self' && (
              <li className="rounded-xl bg-gold/10 px-4 py-3 text-sm">
                <b className="text-ink">{dayLabel(COHORT.secondDueAt)}</b> · Second instalment of US$25 due
              </li>
            )}
          </ul>
          {!next?.length && !soon.length && <p className="mt-2 text-sm text-ink/60">No office hours booked. A facilitator can help you for 15 minutes each week.</p>}
          <Link href="/dashboard/calendar" className="mt-4 inline-block text-sm font-semibold text-tan hover:text-ink">
            Open my calendar →
          </Link>
        </section>
        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="font-serif text-lg font-semibold text-ink">Quick links</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {[
              ['/dashboard/notes', 'My notes'],
              ['/dashboard/bookings', 'Book office hours'],
              ['/dashboard/resources', 'Resources'],
              ['/dashboard/community', 'Community'],
              ['/dashboard/achievements', 'Achievements'],
              ['/dashboard/welcome', 'Welcome tour'],
            ].map(([href, l]) => (
              <Link key={href} href={href} className="rounded-xl bg-card px-4 py-3 font-semibold text-ink hover:bg-gold/20">
                {l}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
