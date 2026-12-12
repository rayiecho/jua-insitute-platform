import Link from 'next/link';
import { ago, facilitatorContext, learnerProgress, myLearners } from '@/lib/facilitator';
import { fullName, one } from '@/lib/portal/core';
import { COHORT } from '@/content/programme';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Today · Facilitator · Jua Institute', robots: { index: false } };

const DAY = 86_400_000;
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
const kenyaDay = (t: number) => new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);
type Who = { first_name: string; last_name: string };

/** Today: what needs the facilitator now — sessions, requests, essays, and learners who have gone quiet. */
export default async function FacilitatorToday() {
  const ctx = (await facilitatorContext())!;
  const { admin, me, courseIds } = ctx;
  const now = new Date().getTime();
  const [learners, { data: bookings }, { data: essays }] = await Promise.all([
    myLearners(ctx),
    me ? admin.from('bookings').select('id, user_id, topic, starts_at, status, learner:platform_users(first_name, last_name)').eq('facilitator_id', me.id).in('status', ['requested', 'approved']).gte('starts_at', new Date(now - 3_600_000).toISOString()).order('starts_at').limit(50) : Promise.resolve({ data: [] }),
    courseIds.length ? admin.from('lesson_essays').select('id, words, created_at, learner:platform_users(first_name, last_name), node:curriculum_nodes!inner(title, course_id)').eq('status', 'submitted').in('node.course_id', courseIds).order('created_at').limit(4) : Promise.resolve({ data: [] }),
  ]);
  const p = await learnerProgress(admin, learners.map((l) => l.id), courseIds);
  const quiet = learners.filter((l) => l.courseIds.length && now - (p.last.get(l.id) ?? 0) > 7 * DAY).sort((a, b) => (p.last.get(a.id) ?? 0) - (p.last.get(b.id) ?? 0));
  const today = kenyaDay(now);
  const todays = (bookings ?? []).filter((b) => b.status === 'approved' && kenyaDay(Date.parse(b.starts_at)) === today);
  const asked = (bookings ?? []).filter((b) => b.status === 'requested');
  const active = learners.filter((l) => (p.week.get(l.id) ?? 0) > 0).length;
  const start = Date.parse(COHORT.startsAt);
  const week = Math.floor((now - start) / (7 * DAY)) + 1;
  const cohortLine = now < start ? `${COHORT.name} starts on ${COHORT.startsLabel}.` : week <= 12 ? `${COHORT.name}: week ${week} of 12${week > 8 ? ' (mission phase)' : ''}.` : `${COHORT.name} has graduated.`;
  const name = me?.name.split(' ')[0];
  const card = 'rounded-3xl border border-border bg-white p-5';

  return (
    <div className="space-y-8">
      <section className="rounded-[2rem] bg-ink p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Nairobi' })}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Hello{name ? `, ${name}` : ''}</h1>
        <p className="mt-2 text-white/75">{cohortLine}</p>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ['/facilitator/office-hours', asked.length, 'requests to answer'],
          ['/facilitator/office-hours', todays.length, todays.length === 1 ? 'session today' : 'sessions today'],
          ['/facilitator/essays', (essays ?? []).length >= 4 ? '4+' : (essays ?? []).length, 'essays to read'],
          ['/facilitator/learners?show=quiet', quiet.length, 'quiet for a week'],
        ].map(([href, n, l]) => (
          <Link key={String(l)} href={String(href)} className={`${card} transition hover:border-gold`}>
            <p className="font-serif text-4xl font-semibold text-ink">{n}</p>
            <p className="text-sm text-ink/60">{l}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="font-serif text-xl font-semibold text-ink">Today</h2>
          <ul className="mt-3 space-y-2">
            {todays.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-l-4 border-gold bg-card px-4 py-3 text-sm">
                <b className="text-ink">{time(b.starts_at)}</b>
                <span className="min-w-0 flex-1 text-ink/75">
                  {fullName(one(b.learner as unknown as Who | null) ?? {}) || 'A learner'}: {b.topic}
                </span>
                <Link href={`/facilitator/learner/${b.user_id}`} className="font-semibold text-tan">
                  Notes
                </Link>
                <Link href={`/facilitator/meet/${b.id}`} className="rounded-full bg-gold px-4 py-1.5 font-semibold text-ink">
                  Open room
                </Link>
              </li>
            ))}
            {!todays.length && <li className="text-sm text-ink/55">No office hours today.</li>}
          </ul>
          {asked.length > 0 && (
            <Link href="/facilitator/office-hours" className="mt-4 flex items-center justify-between rounded-2xl bg-gold/15 px-4 py-3 text-sm font-semibold text-ink">
              {asked.length} request{asked.length === 1 ? '' : 's'} waiting for your answer <span>→</span>
            </Link>
          )}
        </section>

        <section className={card}>
          <h2 className="font-serif text-xl font-semibold text-ink">Essays to read</h2>
          <ul className="mt-3 space-y-2">
            {(essays ?? []).map((e) => (
              <li key={e.id} className="rounded-2xl bg-card px-4 py-3 text-sm">
                <b className="text-ink">{fullName(one(e.learner as unknown as Who | null) ?? {}) || 'A learner'}</b>
                <span className="text-ink/60">
                  {' '}
                  · {(one(e.node as unknown as { title: string } | null) as { title: string } | null)?.title} · {e.words} words
                </span>
              </li>
            ))}
            {!essays?.length && <li className="text-sm text-ink/55">Nothing waiting. Well done!</li>}
          </ul>
          <Link href="/facilitator/essays" className="mt-4 inline-block text-sm font-semibold text-tan hover:text-ink">
            Open marking →
          </Link>
        </section>
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="font-serif text-xl font-semibold text-ink">Learners who could use a nudge</h2>
          <p className="text-sm text-ink/55">
            No lesson for a week or more · {active} of {learners.length} learners studied this week
          </p>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {quiet.slice(0, 8).map((l) => (
            <li key={l.id}>
              <Link href={`/facilitator/learner/${l.id}`} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 text-sm hover:bg-gold/15">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/25 font-semibold text-amber">{(l.first_name || l.email)[0]?.toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-ink">{fullName(l) || l.email}</b>
                  <span className="text-ink/55">Last lesson: {ago(p.last.get(l.id)).toLowerCase()}</span>
                </span>
              </Link>
            </li>
          ))}
          {!quiet.length && <li className="text-sm text-ink/55">{learners.length ? 'Everyone has studied this week.' : 'Your learners appear here once Jua assigns your programmes.'}</li>}
        </ul>
        {quiet.length > 8 && (
          <Link href="/facilitator/learners?show=quiet" className="mt-3 inline-block text-sm font-semibold text-tan hover:text-ink">
            See all {quiet.length} →
          </Link>
        )}
      </section>
    </div>
  );
}
