import Link from 'next/link';
import { ActionButton, SlotPicker } from '@/components/portal/ui';
import { one, portalLearner } from '@/lib/portal/core';
import { aiSlots, facilitatorSlots, googleCalendarUrl } from '@/lib/portal/booking';

export const dynamic = 'force-dynamic';
const STATUS: Record<string, [string, string]> = { requested: ['Waiting for approval', 'bg-gold/25 text-ink'], approved: ['Approved', 'bg-emerald-50 text-emerald-800'], declined: ['Declined', 'bg-red-50 text-red-800'], cancelled: ['Cancelled', 'bg-ink/5 text-ink/60'] };

/** Book a facilitator (who approves) or the AI tutor (booked at once). */
export default async function BookingsPage() {
  const { admin, learner } = await portalLearner('/dashboard/bookings');
  const [{ data: mine, error: notReady }, { data: people }, { data: enr }, ai] = await Promise.all([
    admin.from('bookings').select('*, facilitator:facilitators(name, role)').eq('user_id', learner.id).order('starts_at', { ascending: false }).limit(30),
    admin.from('facilitators').select('id, name, role, bio, subjects, location').eq('active', true).order('name'),
    admin.from('enrollments').select('course:courses(id, title)').eq('user_id', learner.id),
    aiSlots(admin),
  ]);
  const courses = (enr ?? []).map((e) => one(e.course as unknown as { id: string; title: string } | { id: string; title: string }[])).filter((c): c is { id: string; title: string } => Boolean(c));
  const facs = await Promise.all((people ?? []).map(async (f) => ({ ...f, slots: await facilitatorSlots(admin, f.id) })));
  const now = new Date().getTime();
  const upcoming = (mine ?? []).filter((b) => new Date(b.starts_at).getTime() + b.duration_minutes * 60_000 > now).reverse();
  const past = (mine ?? []).filter((b) => new Date(b.starts_at).getTime() + b.duration_minutes * 60_000 <= now);
  const list = (rows: typeof upcoming) =>
    rows.map((b) => {
      const f = one(b.facilitator as { name: string; role: string } | { name: string; role: string }[] | null);
      const live = new Date(b.starts_at).getTime() + b.duration_minutes * 60_000 > now;
      const canCancel = ['requested', 'approved'].includes(b.status) && new Date(b.starts_at).getTime() > now;
      return (
        <li key={b.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-white p-4">
          <div className="w-16 shrink-0 rounded-xl bg-ink py-2 text-center text-white">
            <span className="block text-xs text-gold">{new Date(b.starts_at).toLocaleDateString('en-GB', { month: 'short', timeZone: 'Africa/Nairobi' })}</span>
            <b className="font-serif text-xl">{new Date(b.starts_at).toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'Africa/Nairobi' })}</b>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{b.topic}</p>
            <p className="text-sm text-ink/60">
              {new Date(b.starts_at).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })} (Kenya time) · {b.duration_minutes} min · {b.kind === 'ai' ? 'AI tutor' : f?.name}
            </p>
            {b.note && <p className="text-sm text-ink/70">Note: {b.note}</p>}
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[b.status][1]}`}>{STATUS[b.status][0]}</span>
          {b.status === 'approved' && live && (
            <>
              {b.kind === 'ai' ? (
                <Link href="/dashboard/live" className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink">
                  Join
                </Link>
              ) : (
                b.meeting_link && (
                  <a href={b.meeting_link} target="_blank" rel="noreferrer" className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink">
                    Join
                  </a>
                )
              )}
              <a href={googleCalendarUrl(b)} target="_blank" rel="noreferrer" className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                Add to Google Calendar
              </a>
            </>
          )}
          {canCancel && <ActionButton url="/api/portal" action="cancel_booking" extra={{ id: b.id }} label="Cancel" ask="Cancel this session?" className="text-sm font-semibold text-red-700" />}
        </li>
      );
    });
  return (
    <div className="max-w-4xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Book a facilitator</h1>
      <p className="mt-1 text-ink/60">Get help from a person or the AI tutor, at a time that works for you.</p>
      {upcoming.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-ink">My sessions</h2>
          <ul className="mt-3 space-y-3">{list(upcoming)}</ul>
        </section>
      )}
      {notReady ? (
        <p className="mt-8 rounded-2xl border border-border bg-card p-6 text-ink/70">Booking opens soon.</p>
      ) : !courses.length ? (
        <p className="mt-8 rounded-2xl border border-border bg-card p-6 text-ink/70">
          Join a course first, then you can book help with it.{' '}
          <Link href="/dashboard/courses" className="font-semibold text-tan">
            Open the course library
          </Link>
        </p>
      ) : (
        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-ink">Book a new session</h2>
          <details className="rounded-3xl border border-border bg-white p-6">
            <summary className="cursor-pointer">
              <b className="font-serif text-lg text-ink">AI tutor</b> <span className="text-sm text-ink/60">· a private voice class, booked at once</span>
            </summary>
            <div className="mt-5">
              <SlotPicker slots={ai} extra={{ kind: 'ai' }} submit="Book the AI tutor" courses={courses} topicLabel="What do you want to learn?" />
            </div>
          </details>
          {facs.map((f) => (
            <details key={f.id} className="rounded-3xl border border-border bg-white p-6">
              <summary className="cursor-pointer">
                <b className="font-serif text-lg text-ink">{f.name}</b>{' '}
                <span className="text-sm text-ink/60">
                  · {f.role}
                  {f.subjects ? ` · ${f.subjects}` : ''} · {f.slots.length ? `${f.slots.length} open times` : 'no open times now'}
                </span>
              </summary>
              {f.bio && <p className="mt-3 text-ink/75">{f.bio}</p>}
              <div className="mt-5">
                <SlotPicker slots={f.slots} extra={{ kind: 'human', facilitator_id: f.id }} submit={`Ask ${f.name.split(' ')[0]} for this time`} courses={courses} topicLabel="What do you want help with?" />
              </div>
            </details>
          ))}
          {!facs.length && <p className="text-sm text-ink/55">Facilitators will appear here when they join the team.</p>}
        </section>
      )}
      {past.length > 0 && (
        <details className="mt-10">
          <summary className="cursor-pointer font-semibold text-ink">Past sessions ({past.length})</summary>
          <ul className="mt-3 space-y-3">{list(past)}</ul>
        </details>
      )}
    </div>
  );
}
