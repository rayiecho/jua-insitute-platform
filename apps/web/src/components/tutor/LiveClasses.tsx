'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { EmailAuthForm } from '@/components/auth/EmailAuthForm';
import { LogoMark } from '@/components/brand/Logo';
import { Icon, Rays } from '@/components/site/blocks';
import { TutorSessionRoom } from './TutorSessionRoom';
import type { Learner } from '@/lib/learner';

type Slot = {
  id: string;
  course_id: string;
  course_title: string;
  week_number: number | null;
  week_title: string | null;
  scheduled_start: string;
  duration_minutes: number;
  capacity: number;
  booking_mode: 'request' | 'instant' | 'assigned';
  seats_taken: number;
  my_status: 'requested' | 'approved' | 'declined' | 'cancelled' | null;
};

const JOIN_BEFORE_MIN = 10;
// Times are shown in the learner's own time zone (Kisumu is EAT, Kigali is CAT).
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA');
const monthShort = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'short' });
const dayNum = (iso: string) => new Date(iso).getDate();

function until(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'now';
  const m = Math.round(ms / 60000);
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `in ${h} h ${m % 60} min`;
  const d = Math.round(h / 24);
  return d === 1 ? 'tomorrow' : `in ${d} days`;
}

/**
 * Live classes with the AI tutor: the learner's booked classes (with a Join
 * button when it's time), their requests, and the open times they can book.
 * Signed-in only: a live class costs real money per minute and must be the
 * real learner (the server checks this again before letting anyone in).
 */
export function LiveClasses({ embedded = false }: { embedded?: boolean }) {
  const [state, setState] = useState<'loading' | 'signed_out' | 'ready' | 'error'>('loading');
  const [learner, setLearner] = useState<Learner | null>(null);
  const [enrolled, setEnrolled] = useState(true);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [inClass, setInClass] = useState<Slot | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/live/slots', { cache: 'no-store' });
      if (res.status === 401) return setState('signed_out');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLearner(data.learner);
      setEnrolled(data.enrolled);
      setSlots(data.slots);
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
    const poll = setInterval(load, 60_000);
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => (clearInterval(poll), clearInterval(tick));
  }, [load]);

  const act = async (slot: Slot, kind: 'book' | 'cancel') => {
    setBusy(slot.id);
    setNotice('');
    try {
      const res = await fetch(`/api/live/${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classSessionId: slot.id }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong.');
      setNotice(
        kind === 'cancel'
          ? 'Your seat was released.'
          : data.status === 'approved'
            ? `Booked: ${slot.course_title}, ${fmtDay(slot.scheduled_start)} at ${fmtTime(slot.scheduled_start)}.`
            : 'Request sent. You will see it here as soon as it is approved.',
      );
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  };

  const mine = useMemo(() => slots.filter((s) => s.my_status === 'approved' || s.my_status === 'requested'), [slots]);
  const booked = mine.filter((s) => s.my_status === 'approved');
  const next = booked[0] ?? null;
  const canJoin = (s: Slot) => {
    const start = new Date(s.scheduled_start).getTime();
    return now >= start - JOIN_BEFORE_MIN * 60_000 && now <= start + s.duration_minutes * 60_000;
  };
  const open = slots.filter((s) => s.my_status !== 'approved' && s.my_status !== 'requested' && s.booking_mode !== 'assigned');
  const openByDay = open.reduce<Record<string, Slot[]>>((acc, s) => ((acc[dayKey(s.scheduled_start)] ??= []).push(s), acc), {});

  if (inClass && learner) {
    return <TutorSessionRoom learner={learner} courseId={inClass.course_id} onLeave={() => (setInClass(null), void load())} />;
  }

  const Main = embedded ? 'div' : 'main';
  return (
    <>
      {!embedded && <SiteHeader />}
      <Main className={embedded ? '' : 'flex-1 bg-[#fdfbf7]'}>
        <section className={`relative overflow-hidden bg-ink text-white ${embedded ? 'rounded-3xl' : ''}`}>
          <Rays className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 opacity-[0.14]" />
          <div className="relative mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Live classes</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">Learn live with your AI tutor.</h1>
            <p className="mt-3 max-w-2xl text-lg text-white/75">Small group classes by voice. The tutor knows what you have studied and picks up from there. Choose a time below.</p>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          {state === 'loading' && <p className="py-16 text-center text-ink/50">Loading your classes…</p>}
          {state === 'error' && (
            <p className="rounded-2xl bg-red-50 p-5 text-red-700">
              Could not load your classes.{' '}
              <button onClick={load} className="font-semibold underline">
                Try again
              </button>
            </p>
          )}

          {state === 'signed_out' && (
            <div className="mx-auto max-w-md rounded-[2rem] border border-border bg-white p-8 text-center shadow-sm">
              <LogoMark className="mx-auto h-14 w-14" />
              <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">Sign in to see your classes</h2>
              <p className="mt-2 text-ink/60">Use the email you enrolled with. We will send you a short code.</p>
              <div className="mt-6 text-left">
                <EmailAuthForm mode="signin" next="/dashboard/live" />
              </div>
            </div>
          )}

          {state === 'ready' && !enrolled && (
            <div className="rounded-[2rem] border border-border bg-white p-10 text-center">
              <h2 className="font-serif text-2xl font-semibold text-ink">Start a course first</h2>
              <p className="mt-2 text-ink/60">Live classes follow your course, so the tutor has something real to work on with you.</p>
              <Link href={embedded ? '/dashboard/courses' : '/programs'} className="mt-6 inline-flex rounded-full bg-gold px-6 py-3 font-semibold text-ink">
                Browse courses
              </Link>
            </div>
          )}

          {state === 'ready' && enrolled && (
            <div className="space-y-10">
              {notice && <p className="rounded-2xl border border-gold/60 bg-gold/10 px-5 py-4 font-medium text-ink">{notice}</p>}

              {/* Next class */}
              {next ? (
                <section className={`overflow-hidden rounded-[2rem] ${canJoin(next) ? 'bg-gold' : 'border border-border bg-white'}`}>
                  <div className="flex flex-wrap items-center gap-6 p-7 sm:p-9">
                    <div className="w-20 shrink-0 rounded-2xl bg-ink py-3 text-center text-white">
                      <span className="block text-xs font-semibold uppercase text-gold">{monthShort(next.scheduled_start)}</span>
                      <span className="block font-serif text-3xl font-semibold leading-none">{dayNum(next.scheduled_start)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/60">Your next class · {until(next.scheduled_start, now)}</p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">{next.course_title}</h2>
                      <p className="text-ink/70">
                        {fmtDay(next.scheduled_start)} · {fmtTime(next.scheduled_start)} · {next.duration_minutes} min
                        {next.week_number ? ` · Week ${next.week_number}` : ''}
                      </p>
                    </div>
                    {canJoin(next) ? (
                      <button onClick={() => setInClass(next)} className="inline-flex items-center gap-2 rounded-full bg-ink px-8 py-4 text-lg font-semibold text-white">
                        Join now <Icon name="arrow" className="h-5 w-5" />
                      </button>
                    ) : (
                      <span className="rounded-2xl bg-card px-4 py-3 text-sm text-ink/70">The Join button appears {JOIN_BEFORE_MIN} minutes before the start.</span>
                    )}
                  </div>
                </section>
              ) : (
                <section className="rounded-[2rem] border border-dashed border-border bg-white p-8 text-center">
                  <h2 className="font-serif text-xl font-semibold text-ink">No class booked yet</h2>
                  <p className="mt-1 text-ink/60">Pick a time below to book your seat.</p>
                </section>
              )}

              {/* My bookings and requests */}
              {mine.length > 0 && (
                <section>
                  <h2 className="font-serif text-2xl font-semibold text-ink">Your classes</h2>
                  <ul className="mt-4 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-white">
                    {mine.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center gap-4 p-5">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-ink">{s.course_title}</span>
                          <span className="text-sm text-ink/60">
                            {fmtDay(s.scheduled_start)} · {fmtTime(s.scheduled_start)} · {s.duration_minutes} min
                          </span>
                        </span>
                        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${s.my_status === 'approved' ? 'bg-emerald-50 text-emerald-800' : 'bg-gold/20 text-ink'}`}>
                          {s.my_status === 'approved' ? 'Booked' : 'Waiting for approval'}
                        </span>
                        {s.my_status === 'approved' && canJoin(s) ? (
                          <button onClick={() => setInClass(s)} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
                            Join now
                          </button>
                        ) : (
                          <button onClick={() => act(s, 'cancel')} disabled={busy === s.id} className="text-sm font-semibold text-ink/50 hover:text-red-700 disabled:opacity-50">
                            {s.my_status === 'approved' ? 'Cancel' : 'Withdraw'}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Open times */}
              <section>
                <h2 className="font-serif text-2xl font-semibold text-ink">Available times</h2>
                <p className="mt-1 text-ink/60">Times are shown in your own time zone.</p>
                {Object.keys(openByDay).length === 0 ? (
                  <p className="mt-6 rounded-3xl border border-border bg-white p-8 text-center text-ink/60">
                    No open times right now. New times are added every week, so check back soon.
                  </p>
                ) : (
                  <div className="mt-6 space-y-8">
                    {Object.entries(openByDay).map(([day, list]) => (
                      <div key={day}>
                        <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-tan">{fmtDay(list[0].scheduled_start)}</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {list.map((s) => {
                            const left = Math.max(0, s.capacity - s.seats_taken);
                            const full = left === 0;
                            return (
                              <article key={s.id} className={`flex flex-col rounded-3xl border bg-white p-5 ${full ? 'border-border opacity-60' : 'border-border hover:border-gold'}`}>
                                <div className="flex items-start justify-between gap-3">
                                  <span>
                                    <span className="block font-serif text-2xl font-semibold text-ink">{fmtTime(s.scheduled_start)}</span>
                                    <span className="text-sm text-ink/55">{s.duration_minutes} min</span>
                                  </span>
                                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${full ? 'bg-ink/5 text-ink/50' : left <= 2 ? 'bg-gold/20 text-ink' : 'bg-emerald-50 text-emerald-800'}`}>
                                    {full ? 'Full' : `${left} seat${left === 1 ? '' : 's'} left`}
                                  </span>
                                </div>
                                <p className="mt-3 font-semibold text-ink">{s.course_title}</p>
                                {s.week_title && (
                                  <p className="text-sm text-ink/60">
                                    Week {s.week_number}: {s.week_title}
                                  </p>
                                )}
                                {s.my_status === 'declined' && <p className="mt-2 text-sm text-red-700">Your earlier request was not approved. You can ask again.</p>}
                                <button
                                  onClick={() => act(s, 'book')}
                                  disabled={full || busy === s.id}
                                  className="mt-4 rounded-full bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-amber hover:text-white disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink/40"
                                >
                                  {busy === s.id ? 'Sending…' : s.booking_mode === 'instant' ? 'Book this time' : 'Request a seat'}
                                </button>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </Main>
    </>
  );
}
