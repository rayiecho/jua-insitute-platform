import Link from 'next/link';
import { ActionButton, ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { MiniWeek } from '@/components/portal/MiniWeek';
import { NoProfile } from '@/components/facilitator/NoProfile';
import { facilitatorContext } from '@/lib/facilitator';
import { fullName, longDate, one } from '@/lib/portal/core';
import { googleCalendarUrl } from '@/lib/portal/booking';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Office hours · Jua Institute', robots: { index: false } };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
type Who = { first_name: string; last_name: string };

/** Office hours: requests to answer, the coming calendar, and the hours learners can book. */
export default async function OfficeHoursPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const week = Math.min(3, Math.max(0, Math.floor(Number((await searchParams).week)) || 0));
  const ctx = await facilitatorContext();
  const me = ctx?.me;
  if (!ctx || !me) return <NoProfile />;
  const admin = ctx.admin;
  const [{ data: rows }, { data: hours }, { data: off }] = await Promise.all([
    admin.from('bookings').select('*, learner:platform_users(first_name, last_name), course:courses(title)').eq('facilitator_id', me.id).in('status', ['requested', 'approved']).gte('starts_at', new Date(new Date().getTime() - 3600_000).toISOString()).order('starts_at'),
    admin.from('facilitator_hours').select('*').eq('facilitator_id', me.id).order('weekday').order('start_min'),
    admin.from('facilitator_days_off').select('day').eq('facilitator_id', me.id).gte('day', new Date().toISOString().slice(0, 10)).order('day'),
  ]);
  const { data: past } = await admin.from('bookings').select('id, topic, starts_at, learner:platform_users(first_name, last_name), report:meet_reports(status)').eq('facilitator_id', me.id).eq('status', 'approved').lt('starts_at', new Date().toISOString()).order('starts_at', { ascending: false }).limit(30);
  const reported = (past ?? []).filter((x) => one(x.report as unknown as { status: string } | { status: string }[] | null));
  // After each session: who came and short notes (migration 0041). Volunteer hours count sessions where both came.
  const { data: closing, error: closeErr } = await admin
    .from('bookings')
    .select('id, topic, starts_at, duration_minutes, attendance, learner:platform_users(first_name, last_name)')
    .eq('facilitator_id', me.id)
    .eq('status', 'approved')
    .lt('starts_at', new Date().toISOString())
    .order('starts_at', { ascending: false })
    .limit(200);
  const toClose = closeErr ? [] : (closing ?? []).filter((x) => !x.attendance && Date.parse(x.starts_at) > new Date().getTime() - 30 * 86_400_000).slice(0, 10);
  const volunteerMinutes = closeErr ? null : (closing ?? []).filter((x) => x.attendance === 'both').reduce((t, x) => t + (x.duration_minutes ?? 0), 0);
  const asked = (rows ?? []).filter((r) => r.status === 'requested');
  const byDay = new Map<string, typeof asked>();
  for (const r of (rows ?? []).filter((x) => x.status === 'approved')) {
    const d = new Date(r.starts_at).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
    byDay.set(d, [...(byDay.get(d) ?? []), r]);
  }
  const at = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
  const box = 'rounded-3xl border border-border bg-white p-6';
  return (
    <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Office hours</h1>
        <p className="mt-1 text-ink/60">All times are Kenya time. Learners book 15-minute office hours inside your hours (one a week each), and nothing is fixed until you approve. Office hours happen here on Jua: open the room from your approved sessions.</p>
        <div className="mt-6 grid gap-5 lg:grid-cols-2 xl:grid-cols-[1fr_1fr_19rem]">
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
            {toClose.length > 0 && (
              <section className={box}>
                <h2 className="font-serif text-xl font-semibold text-ink">After your sessions ({toClose.length})</h2>
                <p className="mt-1 text-sm text-ink/60">Say who came and write 2 or 3 lines on what you covered. Your notes help the learner&apos;s AI tutor pick up from there, and the session counts towards your volunteer hours.</p>
                <ul className="mt-4 space-y-4">
                  {toClose.map((r) => (
                    <li key={r.id} className="rounded-2xl bg-card p-4">
                      <p className="font-semibold text-ink">{at(r.starts_at)}</p>
                      <p className="text-sm text-ink/75">
                        {fullName(one(r.learner as unknown as Who | Who[]) ?? {}) || 'A learner'}: {r.topic}
                      </p>
                      <ActionForm url="/api/facilitator" action="close_session" extra={{ id: r.id }} submit="Save" className="mt-3 space-y-3">
                        <select name="attendance" required defaultValue="" aria-label="Did the learner come?" className={field}>
                          <option value="" disabled>
                            Did the learner come?
                          </option>
                          <option value="both">Yes, we had the session</option>
                          <option value="learner_absent">No, the learner did not come</option>
                        </select>
                        <textarea name="notes" rows={3} maxLength={600} aria-label="Notes" placeholder="What you covered, what they found hard, what to practise next." className={field} />
                      </ActionForm>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {volunteerMinutes != null && (
              <p className="rounded-2xl bg-gold/15 px-5 py-3 text-sm text-ink">
                Your volunteer hours with Jua learners: <b>{(volunteerMinutes / 60).toFixed(1)}</b> ({Math.round(volunteerMinutes)} minutes of office hours).
              </p>
            )}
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
          </div>
          <div className="lg:col-span-2 xl:col-span-1">
            <MiniWeek base="/facilitator/office-hours" week={week} hours={hours ?? []} daysOff={(off ?? []).map((o) => o.day)} items={(rows ?? []).map((r) => ({ id: r.id, starts_at: r.starts_at, status: r.status, title: fullName(one(r.learner as Who | Who[]) ?? {}) || 'A learner' }))} />
          </div>
        </div>
    </div>
  );
}
