'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogoMark } from '@/components/brand/Logo';
import { TutorSessionRoom } from './TutorSessionRoom';
import type { Learner } from '@/lib/learner';

const mins = (s: number) => Math.floor(s / 60);

/** This month's time with the AI tutor: start at any time, no booking, until the minutes are used. */
export function WeeklyTutor({ learner, courses, secondsLeft, limitMinutes, opensAgain }: { learner: Learner; courses: { id: string; title: string }[]; secondsLeft: number; limitMinutes: number; opensAgain: string }) {
  const router = useRouter();
  const [course, setCourse] = useState(courses[0]?.id ?? '');
  const [inSession, setInSession] = useState(false);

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
          A private voice session with the Jua AI tutor. No booking: start whenever you are ready, and stop whenever you like. The time you use comes off this month&apos;s {limitMinutes} minutes, and
          it starts again on the 1st of every month. The tutor already knows what your facilitator taught in class and in office hours, so it carries on from there.
        </p>
        {usedUp ? (
          <p className="rounded-2xl bg-card p-4 text-ink/75">You have used this month&apos;s time. It opens again on {opensAgain}. Your class notes and lessons are always open.</p>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            {courses.length > 1 && (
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
            <button type="button" onClick={() => setInSession(true)} className="rounded-full bg-gold px-7 py-3 font-semibold text-ink hover:bg-amber hover:text-white">
              Start now
            </button>
          </div>
        )}
        <p className="text-xs text-ink/50">Use headphones in a quiet place. At the end the tutor writes short notes of what you covered; you, your facilitators and the tutor can read them next time.</p>
      </div>
    </section>
  );
}
