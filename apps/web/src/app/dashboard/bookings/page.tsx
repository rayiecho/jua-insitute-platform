import Link from 'next/link';
import { LEARNER_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';
import { ActionButton, SlotPicker } from '@/components/portal/ui';
import { one, portalLearner } from '@/lib/portal/core';
import { LogoMark } from '@/components/brand/Logo';
import { photoUrls } from '@/lib/portal/photos';
import { facilitatorSlots, googleCalendarUrl } from '@/lib/portal/booking';
import { tutorWeek } from '@/lib/tutor';

export const dynamic = 'force-dynamic';
const STATUS: Record<string, [string, string]> = { requested: ['Waiting for approval', 'bg-gold/25 text-ink'], approved: ['Approved', 'bg-emerald-50 text-emerald-800'], declined: ['Declined', 'bg-red-50 text-red-800'], cancelled: ['Cancelled', 'bg-ink/5 text-ink/60'] };

/** Office hours: book a facilitator (who approves). The AI tutor's monthly session is booked on /dashboard/tutor. */
export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const picked = (await searchParams).with;
  const { admin, learner } = await portalLearner('/dashboard/bookings');
  const [{ data: mine, error: notReady }, { data: people }, { data: enr }, week] = await Promise.all([
    admin.from('bookings').select('*, facilitator:facilitators(name, role)').eq('user_id', learner.id).order('starts_at', { ascending: false }).limit(30),
    admin.from('facilitators').select('id, name, role, bio, subjects, location').eq('active', true).order('name'),
    admin.from('enrollments').select('course:courses!inner(id, title, status)').eq('user_id', learner.id).eq('course.status', 'live'),
    tutorWeek(admin, learner.id),
  ]);
  const courses = (enr ?? []).map((e) => one(e.course as unknown as { id: string; title: string } | { id: string; title: string }[])).filter((c): c is { id: string; title: string } => Boolean(c));
  const facs = await Promise.all((people ?? []).map(async (f) => ({ ...f, slots: await facilitatorSlots(admin, f.id) })));
  const photos = await photoUrls(admin, facs);
  const { data: said } = mine?.length ? await admin.from('meet_reports').select('booking_id').in('booking_id', mine.map((m) => m.id)) : { data: [] };
  const reports = new Set((said ?? []).map((x) => x.booking_id as string));
  const chosen = facs.find((f) => f.id === picked);
  const now = new Date().getTime();
  const upcoming = (mine ?? []).filter((b) => new Date(b.starts_at).getTime() + b.duration_minutes * 60_000 > now).reverse();
  const past = (mine ?? []).filter((b) => new Date(b.starts_at).getTime() + b.duration_minutes * 60_000 <= now);
  const list = (rows: typeof upcoming) =>
    rows.map((b) => {
      const f = one(b.facilitator as { name: string; role: string } | { name: string; role: string }[] | null);
      const live = new Date(b.starts_at).getTime() + b.duration_minutes * 60_000 > now;
      // Office hours with a facilitator: cancel up to 2 hours before (they have kept the time for you).
      const canCancel = ['requested', 'approved'].includes(b.status) && new Date(b.starts_at).getTime() > now && !(b.kind === 'human' && b.status === 'approved' && new Date(b.starts_at).getTime() - now < 2 * 3600_000);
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
                <Link href={`/dashboard/meet/${b.id}`} className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink">
                  Join
                </Link>
              )}
              {b.kind === 'human' && b.meeting_link && (
                <a href={b.meeting_link} target="_blank" rel="noreferrer" className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                  Google Meet
                </a>
              )}
              <a href={googleCalendarUrl(b)} target="_blank" rel="noreferrer" className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                Add to Google Calendar
              </a>
            </>
          )}
          {b.kind === 'human' && b.status === 'approved' && reports.has(b.id) && (
            <Link href={`/session-report/${b.id}`} className="rounded-full border border-gold px-4 py-2 text-sm font-semibold text-ink hover:bg-gold/10">
              Report
            </Link>
          )}
          {canCancel && <ActionButton url="/api/portal" action="cancel_booking" extra={{ id: b.id }} label="Cancel" ask="Cancel this session?" className="text-sm font-semibold text-red-700" />}
          {/* After an office hour time has passed: the learner can say the facilitator did not come. */}
          {b.kind === 'human' && b.status === 'approved' && !b.attendance && 'attendance' in b && Date.parse(b.starts_at) < now && Date.parse(b.starts_at) > now - 7 * 86_400_000 && (
            <ActionButton url="/api/portal" action="facilitator_absent" extra={{ id: b.id }} label="My facilitator didn't come" ask="Tell the Jua team your facilitator did not come to this session?" className="text-sm font-semibold text-ink/60 hover:text-red-700" />
          )}
        </li>
      );
    });
  return (
    <div className="max-w-6xl">
      <SectionTabs tabs={LEARNER_LIVE_TABS} />
      <h1 className="font-serif text-3xl font-semibold text-ink">Office hours</h1>
      <p className="mt-1 text-ink/60">15 minutes one-to-one with a facilitator, once a week. Your facilitator reads your notes from class and the AI tutor first, so you can go straight to what you need.</p>
      <Link href="/dashboard/tutor" className="mt-6 flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-ink p-5 text-white hover:border-gold">
        <LogoMark className="h-12 w-12 shrink-0" />
        <span className="min-w-0 flex-1">
          <b className="block font-serif text-lg">AI tutor: {Math.floor(week.left / 60)} of {Math.round(week.limit / 60)} minutes left this month</b>
          <span className="text-sm text-white/70">Book your monthly session on the AI tutor page; it goes into your calendar.</span>
        </span>
        <span className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">Open</span>
      </Link>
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
          <h2 className="font-serif text-2xl font-semibold text-ink">Meet your facilitators</h2>
          <p className="text-ink/60">Choose who you want to learn with, then pick a time.</p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[...facs.map((f) => ({ id: f.id as string, name: f.name as string, role: f.role as string, subjects: f.subjects as string | null, bio: f.bio as string | null, n: f.slots.length }))].map((c) => (
              <article key={c.id} className={`flex flex-col overflow-hidden rounded-3xl border bg-white ${picked === c.id ? 'border-gold ring-2 ring-gold/40' : 'border-border'}`}>
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-ink via-ink to-amber">
                  {photos.get(c.id) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photos.get(c.id)!} alt={c.name} className="h-full w-full object-cover object-top" />
                  ) : c.id === 'ai' ? (
                    <LogoMark className="h-28 w-28" />
                  ) : (
                    <span className="font-serif text-6xl font-semibold text-gold">{c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5 text-center">
                  <h3 className="font-serif text-xl font-semibold text-ink">{c.name}</h3>
                  <p className="text-sm text-tan">{c.role}</p>
                  {c.subjects && <p className="mt-1 text-sm text-ink/65">{c.subjects}</p>}
                  {c.bio && <p className="mt-2 line-clamp-4 text-sm text-ink/70">{c.bio}</p>}
                  <p className="mt-2 flex-1 text-xs text-ink/50">{c.n ? `${c.n} open times` : 'No open times now'}</p>
                  <Link href={`/dashboard/bookings?with=${c.id}#book`} scroll className="mt-4 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:bg-amber hover:text-white">
                    Book an office hour
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {chosen && (
            <div id="book" className="scroll-mt-24 rounded-3xl border border-gold bg-white p-6">
              <h3 className="mb-4 font-serif text-xl font-semibold text-ink">Book an office hour with {chosen.name}</h3>
              <SlotPicker key={chosen.id} slots={chosen.slots} extra={{ kind: 'human', facilitator_id: chosen.id }} submit={`Ask ${chosen.name.split(' ')[0]} for this time`} courses={courses} topicLabel="What do you want help with?" />
            </div>
          )}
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
