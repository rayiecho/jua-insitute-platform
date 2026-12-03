import Link from 'next/link';
import { courseRecords, fullName, one, portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl border border-border bg-card px-4 py-4 text-center">
    <p className="font-serif text-2xl font-semibold text-ink">{value}</p>
    <p className="mt-0.5 text-xs text-ink/55">{label}</p>
  </div>
);

export default async function DashboardPage() {
  const { admin, learner } = await portalLearner();
  const [records, { data: next }, { data: plan }] = await Promise.all([
    courseRecords(admin, learner.id),
    admin.from('bookings').select('id, topic, starts_at, status, kind, facilitator:facilitators(name)').eq('user_id', learner.id).in('status', ['requested', 'approved']).gte('starts_at', new Date().toISOString()).order('starts_at').limit(3),
    admin.from('practice_results').select('data, created_at').eq('user_id', learner.id).eq('sim', 'ai-plan').order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const name = fullName(learner);
  const done = records.reduce((n, r) => n + r.done, 0);
  const scored = records.filter((r) => r.average != null);
  const avg = scored.length ? Math.round(scored.reduce((n, r) => n + r.average!, 0) / scored.length) : null;
  const planText = (plan?.data as { text?: string } | null)?.text;

  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Hello{name ? `, ${learner.first_name}` : ''}</h1>
      <p className="mt-1 text-ink/60">{done ? `You have finished ${done} lesson${done === 1 ? '' : 's'}. Keep going!` : 'Your first lesson is waiting for you.'}</p>
      {!name && (
        <Link href="/dashboard/profile" className="mt-5 flex items-center gap-4 rounded-2xl border border-gold bg-gold/10 p-4">
          <span className="flex-1 text-ink">
            <b>Add your name.</b> It is written on your certificates, letters and student ID.
          </span>
          <span className="font-semibold text-tan">Open my profile →</span>
        </Link>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Courses" value={String(records.length)} />
        <Stat label="Lessons done" value={String(done)} />
        <Stat label="Quiz average" value={avg != null ? `${avg}%` : '—'} />
        <Stat label="Certificates" value={String(records.filter((r) => r.certificateId).length)} />
      </div>

      <h2 className="mt-10 font-serif text-xl font-semibold text-ink">Continue learning</h2>
      {!records.length && (
        <div className="mt-4 rounded-2xl border border-border bg-card px-8 py-14 text-center">
          <p className="text-ink/60">You have not joined a course yet.</p>
          <Link href="/dashboard/courses" className="mt-4 inline-flex rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink">
            Open the course library
          </Link>
        </div>
      )}
      <div className="mt-4 grid gap-3">
        {records.map((r) => (
          <div key={r.courseId} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gold/15 font-serif text-xl font-semibold text-amber">{r.title[0]}</div>
            <div className="min-w-0 flex-1">
              <Link href={`/dashboard/courses/${r.slug}`} className="font-medium text-ink hover:text-amber">
                {r.title}
              </Link>
              <p className="text-xs text-ink/50">
                {r.done}/{r.total} lessons
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
                <div className="h-full bg-gold" style={{ width: `${r.pct}%` }} />
              </div>
            </div>
            {r.certificateId ? (
              <Link href={`/certificate/${r.certificateId}`} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
                Certificate
              </Link>
            ) : (
              r.nextSlug && (
                <Link href={`/learn/${r.nextSlug}`} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">
                  {r.done ? 'Continue' : 'Start'}
                </Link>
              )
            )}
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="font-serif text-lg font-semibold text-ink">Coming sessions</h2>
          <ul className="mt-3 space-y-2">
            {(next ?? []).map((b) => (
              <li key={b.id} className="rounded-xl bg-card px-4 py-3 text-sm">
                <b className="text-ink">{new Date(b.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}</b> · {b.topic}
                <span className="block text-ink/60">
                  {b.kind === 'ai' ? 'AI tutor' : one(b.facilitator as unknown as { name: string } | { name: string }[])?.name} · {b.status === 'approved' ? 'Approved' : 'Waiting for approval'}
                </span>
              </li>
            ))}
          </ul>
          {!next?.length && <p className="mt-2 text-sm text-ink/60">Nothing booked. Get help from a person or the AI tutor.</p>}
          <Link href="/dashboard/bookings" className="mt-4 inline-block text-sm font-semibold text-tan hover:text-ink">
            Book a session →
          </Link>
        </section>
        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="font-serif text-lg font-semibold text-ink">{planText ? 'My learning plan' : 'Community'}</h2>
          {planText ? (
            <p className="mt-3 max-h-56 overflow-y-auto whitespace-pre-line text-sm text-ink/80">{planText}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink/60">Stuck on something? Post your challenge, and learn with other Jua learners.</p>
              <Link href="/dashboard/community" className="mt-4 inline-block text-sm font-semibold text-tan hover:text-ink">
                Open the community →
              </Link>
            </>
          )}
        </section>
      </div>
    </>
  );
}
