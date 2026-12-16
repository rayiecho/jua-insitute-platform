import Link from 'next/link';
import { portalLearner } from '@/lib/portal/core';
import { cohortOf } from '@/lib/cohort';
import { COHORT } from '@/content/programme';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My cohort · Jua' };

/** My cohort: the people learning alongside you (first names only) and the team that supports you. */
export default async function CohortPage() {
  const { admin, learner } = await portalLearner('/dashboard/cohort');
  const place = await cohortOf(admin, learner.id);
  const [{ data: mates }, { data: team }] = await Promise.all([
    place ? admin.from('programme_applications').select('user_id, name, programmes').eq('cohort', place.cohort).eq('status', 'admitted').limit(500) : Promise.resolve({ data: [] as { user_id: string | null; name: string; programmes: string[] | null }[] }),
    admin.from('facilitators').select('id, name, role, subjects').eq('active', true).order('name'),
  ]);
  const people = (mates ?? []).filter((m) => m.user_id !== learner.id).map((m) => ({ first: (m.name ?? '').trim().split(/\s+/)[0] || 'Learner', programmes: (m.programmes ?? []) as string[] }));
  const mine = new Set(place?.programmes ?? []);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">My cohort</h1>
      {!place ? (
        <div className="mt-6 rounded-3xl bg-card p-8 text-center">
          <p className="text-ink/70">Your cohort appears here once you are admitted to the Jua Programme.</p>
          <Link href="/apply#apply" className="mt-4 inline-block rounded-full bg-gold px-6 py-2.5 font-semibold text-ink">
            Apply for {COHORT.name}
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-1 text-ink/65">
            {place.name}: {people.length + 1} learner{people.length ? 's' : ''} building their skills and their missions together.
          </p>
          <section className="mt-8">
            <h2 className="font-serif text-xl font-semibold text-ink">Learning with you</h2>
            {!people.length && <p className="mt-3 text-ink/60">Your classmates appear here as they are admitted.</p>}
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {people.map((p, i) => {
                const shared = p.programmes.filter((x) => mine.has(x)).length;
                return (
                  <li key={i} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/20 font-serif text-lg font-semibold text-amber">{p.first[0]?.toUpperCase()}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{p.first}</span>
                      {shared > 0 && <span className="block text-xs text-ink/55">{shared === 1 ? 'Shares a programme with you' : `Shares ${shared} programmes with you`}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-sm text-ink/60">
              Talk to your classmates in{' '}
              <Link href="/dashboard/community" className="font-semibold text-tan hover:text-ink">
                Community
              </Link>
              .
            </p>
          </section>
        </>
      )}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-semibold text-ink">Your facilitators</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {(team ?? []).map((f) => (
            <li key={f.id} className="rounded-2xl border border-border bg-white p-4">
              <p className="font-semibold text-ink">{f.name}</p>
              <p className="text-sm text-ink/60">{[f.role, f.subjects].filter(Boolean).join(' · ')}</p>
            </li>
          ))}
          {!team?.length && <li className="text-ink/60">Your facilitators appear here soon.</li>}
        </ul>
        <Link href="/dashboard/bookings" className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
          Book office hours
        </Link>
      </section>
    </div>
  );
}
