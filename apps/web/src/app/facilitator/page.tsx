import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { SignOutButton } from '@/components/dashboard/SignOutButton';
import { ActionButton, ActionForm, Field, PhotoPicker } from '@/components/portal/ui';
import { btn, field } from '@/components/portal/styles';
import { WeekCalendar } from '@/components/portal/WeekCalendar';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser } from '@/lib/auth/guards';
import { fullName, longDate, one } from '@/lib/portal/core';
import { googleCalendarUrl } from '@/lib/portal/booking';
import { photoUrls } from '@/lib/portal/photos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Facilitator area · Jua Institute', robots: { index: false } };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
type Who = { first_name: string; last_name: string };

/** A facilitator's own page: requests to answer, the coming calendar, and the hours learners can book. */
export default async function FacilitatorPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const week = Math.min(3, Math.max(0, Math.floor(Number((await searchParams).week)) || 0));
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/facilitator');
  const admin = createAdminClient();
  const { data: me } = await admin.from('facilitators').select('*').eq('email', (user.email ?? '').toLowerCase()).eq('active', true).maybeSingle();
  if (!me)
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-card px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-ink">This page is for Jua facilitators</h1>
        <p className="max-w-md text-ink/65">You are signed in as {user.email}. If you are on the team, sign in with the email address Jua has for you.</p>
        <Link href="/volunteer" className={btn}>
          Apply to join the team
        </Link>
      </main>
    );
  const [{ data: rows }, { data: hours }, { data: off }] = await Promise.all([
    admin.from('bookings').select('*, learner:platform_users(first_name, last_name), course:courses(title)').eq('facilitator_id', me.id).in('status', ['requested', 'approved']).gte('starts_at', new Date(new Date().getTime() - 3600_000).toISOString()).order('starts_at'),
    admin.from('facilitator_hours').select('*').eq('facilitator_id', me.id).order('weekday').order('start_min'),
    admin.from('facilitator_days_off').select('day').eq('facilitator_id', me.id).gte('day', new Date().toISOString().slice(0, 10)).order('day'),
  ]);
  const { data: past } = await admin.from('bookings').select('id, topic, starts_at, learner:platform_users(first_name, last_name), report:meet_reports(status)').eq('facilitator_id', me.id).eq('status', 'approved').lt('starts_at', new Date().toISOString()).order('starts_at', { ascending: false }).limit(30);
  const reported = (past ?? []).filter((x) => one(x.report as unknown as { status: string } | { status: string }[] | null));
  const asked = (rows ?? []).filter((r) => r.status === 'requested');
  const byDay = new Map<string, typeof asked>();
  for (const r of (rows ?? []).filter((x) => x.status === 'approved')) {
    const d = new Date(r.starts_at).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
    byDay.set(d, [...(byDay.get(d) ?? []), r]);
  }
  const at = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
  const box = 'rounded-3xl border border-border bg-white p-6';
  return (
    <div className="min-h-screen bg-[#f6f2ea]">
      <header className="flex flex-wrap items-center gap-4 bg-ink px-5 py-4 sm:px-10">
        <Link href="/">
          <Logo light />
        </Link>
        <span className="rounded-full border border-gold/40 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold">{me.role}</span>
        <span className="flex-1 text-right text-sm text-white/70">{me.name}</span>
        <div className="w-28">
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="font-serif text-3xl font-semibold text-ink">Hello, {me.name.split(' ')[0]}</h1>
        <p className="mt-1 text-ink/60">All times are Kenya time. Learners book 15-minute office hours inside your hours (two a week at most), and nothing is fixed until you approve. Office hours happen here on Jua: open the room from your approved sessions.</p>
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-3xl border border-gold bg-white p-6">
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-xl font-semibold text-ink">Class notes for your Google Meet class</h2>
            <p className="mt-1 text-sm text-ink/65">Jua listens to your weekly class and writes notes for every learner in the course. The AI tutor reads them too, so it carries on from what you taught.</p>
          </div>
          <Link href="/facilitator/class-notes" className={btn}>
            Open class notes
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-white p-6">
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-xl font-semibold text-ink">Learners’ essays</h2>
            <p className="mt-1 text-sm text-ink/65">Written answers from lessons, with the AI tutor’s feedback. Read them and add a line of your own.</p>
          </div>
          <Link href="/facilitator/essays" className={btn}>
            Read essays
          </Link>
        </div>
        <div className="mt-8">
          <WeekCalendar week={week} hours={hours ?? []} daysOff={(off ?? []).map((o) => o.day)} items={(rows ?? []).map((r) => ({ id: r.id, starts_at: r.starts_at, duration_minutes: r.duration_minutes, status: r.status, title: fullName(one(r.learner as Who | Who[]) ?? {}) || 'A learner', sub: r.topic }))} />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-6">
            <section className={box}>
              <h2 className="font-serif text-xl font-semibold text-ink">Requests to answer ({asked.length})</h2>
              <ul className="mt-4 space-y-4">
                {asked.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-card p-4">
                    <p className="font-semibold text-ink">{at(r.starts_at)}</p>
                    <p className="text-sm text-ink/75">
                      {fullName(one(r.learner as Who | Who[]) ?? {}) || 'A learner'} · {one(r.course as { title: string } | { title: string }[] | null)?.title}
                    </p>
                    <p className="mt-1 text-ink">{r.topic}</p>
                    <div className="mt-3">
                      <ActionForm url="/api/facilitator" action="approve" extra={{ id: r.id }} submit="Approve" className="space-y-3">
                        <input name="meeting_link" type="url" maxLength={300} aria-label="Google Meet link" placeholder={me.meeting_link ? 'Your usual Google Meet link will be shared' : 'Google Meet link (optional)'} className={field} />
                        <input name="note" aria-label="Note" placeholder="Note to the learner (optional)" maxLength={400} className={field} />
                      </ActionForm>
                      <div className="mt-2">
                        <ActionButton url="/api/facilitator" action="decline" extra={{ id: r.id }} label="Decline" ask="Decline this request?" className="text-sm font-semibold text-red-700" />
                      </div>
                    </div>
                  </li>
                ))}
                {!asked.length && <li className="text-sm text-ink/55">No new requests.</li>}
              </ul>
            </section>
            <section className={box}>
              <h2 className="font-serif text-xl font-semibold text-ink">Approved sessions</h2>
              {[...byDay].map(([day, list]) => (
                <div key={day} className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-tan">{new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                  <ul className="mt-2 space-y-2">
                    {list.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-l-4 border-gold bg-card px-4 py-3">
                        <b className="text-ink">{new Date(r.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}</b>
                        <span className="min-w-0 flex-1 text-sm text-ink/80">
                          {fullName(one(r.learner as Who | Who[]) ?? {}) || 'A learner'}: {r.topic}
                        </span>
                        <Link href={`/facilitator/meet/${r.id}`} className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink">
                          Open room
                        </Link>
                        <Link href={`/facilitator/learner/${r.user_id}`} className="text-sm font-semibold text-tan">
                          Learner&apos;s notes
                        </Link>
                        {r.meeting_link && (
                          <a href={r.meeting_link} target="_blank" rel="noreferrer" className="text-sm font-semibold text-tan">
                            Google Meet
                          </a>
                        )}
                        <a href={googleCalendarUrl(r, '/facilitator')} target="_blank" rel="noreferrer" className="text-sm font-semibold text-tan">
                          Google Calendar
                        </a>
                        <ActionButton url="/api/facilitator" action="cancel" extra={{ id: r.id }} label="Cancel" ask="Cancel this session? The learner will be told." className="text-sm font-semibold text-red-700" />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {!byDay.size && <p className="mt-3 text-sm text-ink/55">No approved sessions coming.</p>}
            </section>
            {reported.length > 0 && (
              <section className={box}>
                <h2 className="font-serif text-xl font-semibold text-ink">Session reports</h2>
                <ul className="mt-3 divide-y divide-border">
                  {reported.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                      <span className="min-w-0 flex-1 text-ink/80">
                        {longDate(r.starts_at)} · {fullName(one(r.learner as unknown as Who | Who[]) ?? {}) || 'A learner'}: {r.topic}
                      </span>
                      <Link href={`/session-report/${r.id}`} className="font-semibold text-tan">
                        Open report
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <div className="space-y-6">
            <section className={box}>
              <h2 className="font-serif text-xl font-semibold text-ink">My weekly hours</h2>
              <ul className="mt-3 space-y-2">
                {(hours ?? []).map((h) => (
                  <li key={h.id} className="flex items-center gap-3 rounded-xl bg-card px-4 py-2 text-sm">
                    <b className="w-24 text-ink">{DAYS[h.weekday]}</b>
                    <span className="flex-1 text-ink/75">
                      {hm(h.start_min)} to {hm(h.end_min)}
                    </span>
                    <ActionButton url="/api/facilitator" action="remove_hours" extra={{ id: h.id }} label="Remove" className="font-semibold text-red-700" />
                  </li>
                ))}
                {!hours?.length && <li className="text-sm text-ink/55">Add your hours so that learners can book you.</li>}
              </ul>
              <div className="mt-5 border-t border-border pt-5">
                <ActionForm url="/api/facilitator" action="add_hours" submit="Add hours">
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Day">
                      <select name="weekday" className={field}>
                        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                          <option key={d} value={d}>
                            {DAYS[d]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="From">
                      <input type="time" name="start" required step={1800} className={field} />
                    </Field>
                    <Field label="To">
                      <input type="time" name="end" required step={1800} className={field} />
                    </Field>
                  </div>
                </ActionForm>
              </div>
            </section>
            <section className={box}>
              <h2 className="font-serif text-xl font-semibold text-ink">Days off</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {(off ?? []).map((o) => (
                  <li key={o.day} className="flex items-center gap-2 rounded-full bg-card px-4 py-1.5 text-sm text-ink">
                    {longDate(`${o.day}T09:00:00Z`)}
                    <ActionButton url="/api/facilitator" action="remove_day_off" extra={{ day: o.day }} label="✕" className="font-bold text-red-700" />
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <ActionForm url="/api/facilitator" action="add_day_off" submit="Add day off" className="flex flex-wrap items-end gap-3">
                  <input type="date" name="day" aria-label="Day off" required className={`${field} w-auto`} />
                </ActionForm>
              </div>
            </section>
            <section className={box}>
              <h2 className="mb-4 font-serif text-xl font-semibold text-ink">What learners see</h2>
              <div className="mb-5">
                <PhotoPicker current={(await photoUrls(admin, [me])).get(me.id) ?? null} url="/api/facilitator" note="A clear, friendly photo of your face. Learners see it when they book." />
              </div>
              <ActionForm url="/api/facilitator" action="profile" submit="Save" keep>
                <Field label="What I can help with">
                  <input name="subjects" maxLength={200} defaultValue={me.subjects ?? ''} className={field} />
                </Field>
                <Field label="About me">
                  <textarea name="bio" rows={3} maxLength={600} defaultValue={me.bio ?? ''} className={field} />
                </Field>
                <Field label="My Google Meet link (optional)" hint="Another way to meet, next to the Jua room. Learners see it only after you approve.">
                  <input name="meeting_link" type="url" maxLength={300} defaultValue={me.meeting_link ?? ''} className={field} placeholder="https://meet.google.com/…" />
                </Field>
              </ActionForm>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
