'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogoMark } from '@/components/brand/Logo';
import { TutorSessionRoom } from './TutorSessionRoom';
import type { Learner } from '@/lib/learner';

const mins = (s: number) => Math.floor(s / 60);

const KE = { timeZone: 'Africa/Nairobi' } as const;
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { ...KE, weekday: 'long', day: 'numeric', month: 'long' });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { ...KE, hour: '2-digit', minute: '2-digit' });
export type AiBookingRow = { id: string; starts_at: string; duration_minutes: number; topic: string };

/** This month's session with the AI tutor: booked first, then started from 10 minutes before the booked time. */
export function WeeklyTutor({ learner, courses, secondsLeft, limitMinutes, opensAgain, booking, slots, calendarUrl }: { learner: Learner; courses: { id: string; title: string }[]; secondsLeft: number; limitMinutes: number; opensAgain: string; booking: AiBookingRow | null; slots: string[]; calendarUrl: string | null }) {
  const router = useRouter();
  const [course, setCourse] = useState(courses[0]?.id ?? '');
  const [inSession, setInSession] = useState(false);
  const days = [...new Set(slots.map(dayOf))];
  const [day, setDay] = useState(days[0] ?? '');
  const [slot, setSlot] = useState('');
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [now] = useState(() => Date.now());
  const opensAt = booking ? Date.parse(booking.starts_at) - 10 * 60_000 : 0;
  const closesAt = booking ? Date.parse(booking.starts_at) + (booking.duration_minutes + 10) * 60_000 : 0;
  const canStart = Boolean(booking) && now >= opensAt && now <= closesAt;

  async function post(body: Record<string, unknown>) {
    setBusy(true);
    setMsg(null);
    const r = await fetch('/api/portal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : { error: 'You are offline. Try again when you are back online.' };
    setBusy(false);
    if (!r?.ok) return setMsg({ ok: false, t: d.error ?? 'That did not work. Please try again.' });
    setMsg({ ok: true, t: d.message ?? 'Done.' });
    router.refresh();
  }

  if (inSession)
    return (
      <TutorSessionRoom
        learner={learner}
        courseId={course || undefined}
        mode="weekly"
        onLeave={() => {
          setInSession(false);
          router.refresh();
        }}
      />
    );

  const left = mins(secondsLeft);
  const usedUp = secondsLeft < 60;
  const pct = limitMinutes ? Math.min(100, Math.round(((limitMinutes * 60 - secondsLeft) / (limitMinutes * 60)) * 100)) : 100;
  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-white">
      <div className="flex flex-wrap items-center gap-6 bg-ink p-6 text-white sm:p-8">
        <LogoMark className="h-16 w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Your AI tutor this month</p>
          <p className="mt-1 font-serif text-3xl font-semibold">{usedUp ? 'All used this month' : `${left} of ${limitMinutes} minutes left`}</p>
          <div className="mt-3 h-2 max-w-md overflow-hidden rounded-full bg-white/15" aria-hidden>
            <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <div className="space-y-4 p-6 sm:p-8">
        <p className="text-ink/75">
          A private voice session with the Jua AI tutor, {limitMinutes} minutes each month. Book a time that suits you, and it goes into your calendar. The session opens 10 minutes before the time you booked. The time starts again on the 1st of every month. The tutor already knows what your facilitator taught in class and in office hours, so it carries on from there.
        </p>
        {usedUp ? (
          <p className="rounded-2xl bg-card p-4 text-ink/75">You have used this month&apos;s time. It opens again on {opensAgain}. Your class notes and lessons are always open.</p>
        ) : booking ? (
          <div className="space-y-3 rounded-2xl border-2 border-gold/60 bg-gold/10 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your booked session</p>
            <p className="font-serif text-2xl font-semibold text-ink">
              {dayOf(booking.starts_at)}, {timeOf(booking.starts_at)} <span className="text-base font-normal text-ink/60">(Kenya time)</span>
            </p>
            {booking.topic && <p className="text-sm text-ink/70">About: {booking.topic}</p>}
            <div className="flex flex-wrap items-end gap-3">
              {canStart && courses.length > 1 && (
                <label className="text-sm font-semibold text-ink">
                  Course
                  <select value={course} onChange={(e) => setCourse(e.target.value)} className="mt-1 block rounded-xl border border-border bg-white px-3 py-2.5 font-normal">
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {canStart ? (
                <button type="button" onClick={() => setInSession(true)} className="rounded-full bg-gold px-7 py-3 font-semibold text-ink hover:bg-amber hover:text-white">
                  Start now
                </button>
              ) : (
                <span className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink/60 ring-1 ring-border">Opens at {timeOf(new Date(opensAt).toISOString())} on the day</span>
              )}
              {calendarUrl && (
                <a href={calendarUrl} target="_blank" rel="noreferrer" className="rounded-full border border-border bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-gold">
                  Add to Google Calendar
                </a>
              )}
              {!canStart && (
                <button type="button" disabled={busy} onClick={() => post({ action: 'cancel_booking', id: booking.id })} className="rounded-full px-4 py-2.5 text-sm font-semibold text-red-700 hover:underline disabled:opacity-50">
                  Cancel and choose another time
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-border p-5">
            <p className="font-semibold text-ink">Book your session for this month</p>
            {slots.length ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold text-ink">
                    Day
                    <select value={day} onChange={(e) => { setDay(e.target.value); setSlot(''); }} className="mt-1 block w-full rounded-xl border border-border bg-white px-3 py-2.5 font-normal">
                      {days.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-semibold text-ink">
                    Course
                    <select value={course} onChange={(e) => setCourse(e.target.value)} className="mt-1 block w-full rounded-xl border border-border bg-white px-3 py-2.5 font-normal">
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Time (Kenya time)</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {slots
                      .filter((x) => dayOf(x) === day)
                      .map((x) => (
                        <button key={x} type="button" onClick={() => setSlot(x)} className={`rounded-full px-4 py-2 text-sm font-semibold ${slot === x ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-border hover:ring-gold'}`}>
                          {timeOf(x)}
                        </button>
                      ))}
                  </div>
                </div>
                <label className="block text-sm font-semibold text-ink">
                  What do you want help with? (optional)
                  <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} placeholder="For example: this week's lessons, or practising for the quiz" className="mt-1 block w-full rounded-xl border border-border bg-white px-3 py-2.5 font-normal" />
                </label>
                <button
                  type="button"
                  disabled={!slot || busy}
                  onClick={() => post({ action: 'book', kind: 'ai', starts_at: slot, course_id: course, topic: topic.trim() || 'My monthly AI tutor session' })}
                  className="rounded-full bg-gold px-7 py-3 font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-50"
                >
                  {busy ? 'Booking…' : slot ? `Book ${timeOf(slot)}` : 'Choose a time'}
                </button>
              </>
            ) : (
              <p className="text-sm text-ink/70">No free times in the next two weeks right now. Please check again tomorrow.</p>
            )}
          </div>
        )}
        {msg && <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{msg.t}</p>}
        <p className="text-xs text-ink/50">Use headphones in a quiet place. At the end the tutor writes short notes of what you covered; you, your facilitators and the tutor can read them next time.</p>
      </div>
    </section>
  );
}
