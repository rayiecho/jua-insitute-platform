'use client';

import { useEffect, useState } from 'react';
import { TypeOnLine } from '@/components/typing/TypeOnLine';
import { ButtonLink, Icon } from '@/components/site/blocks';
import { ACCURACY_TO_PASS, FINAL_WPM, TYPING_STAGES, typingScore } from '@/content/typing';

const LINE = 'asdf jkl; a sad lad asks dad';

/**
 * The typing course on the public pages: visitors try it right here, on the same line and
 * on-screen keyboard learners use (type on a keyboard, or tap the keys on a phone).
 */
export function TypingSpotlight({ tone = 'light' }: { tone?: 'light' | 'card' }) {
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!startedAt || endedAt) return;
    const t = setInterval(() => setNow(Date.now()), 300);
    return () => clearInterval(t);
  }, [startedAt, endedAt]);
  const secs = startedAt ? Math.max(0.5, ((endedAt ?? now) || startedAt) - startedAt) / 1000 : 0;
  const score = typingScore(LINE, typed, secs);
  const done = typed.length >= LINE.length;
  const again = () => {
    setTyped('');
    setStartedAt(null);
    setEndedAt(null);
    setRound((r) => r + 1);
  };
  return (
    <section className={tone === 'card' ? 'bg-card' : ''}>
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.35fr] lg:px-8">
        <div>
          <p className="w-fit rounded-full bg-gold px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-ink">New · typing course</p>
          <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">Learn to type properly, on any screen.</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink/75">Fast, accurate typing saves time in every lesson, and employers ask for it. Every Jua learner gets a typing course built in.</p>
          <ul className="mt-6 space-y-3 text-ink/80">
            {[
              `${TYPING_STAGES.length} short stages, from the home row to full sentences, then a 1-minute test`,
              'The keyboard on the screen shows which key is next and which finger presses it',
              'No computer? Tap the keys on your phone and practise anywhere',
              `A typing certificate when you reach ${FINAL_WPM} words a minute with ${ACCURACY_TO_PASS}% right`,
            ].map((x) => (
              <li key={x} className="flex gap-3">
                <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <ButtonLink href="/apply#apply" className="mt-8">
            Apply for Cohort 1 <Icon name="arrow" className="h-4 w-4" />
          </ButtonLink>
        </div>
        <div className="rounded-[2rem] border border-border bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-ink">Try it now: click the line and type, or tap the keys.</p>
            {(typed || done) && (
              <button type="button" onClick={again} className="rounded-full border border-border px-3 py-1 text-sm font-semibold text-ink/70 hover:border-gold">
                Start again
              </button>
            )}
          </div>
          <TypeOnLine
            key={round}
            autoFocus={round > 0}
            target={LINE}
            typed={typed}
            finished={done}
            onType={(ch) => {
              const start = startedAt ?? Date.now();
              if (!startedAt) setStartedAt(start);
              const v = typed + ch;
              setTyped(v);
              if (v.length >= LINE.length) setEndedAt(Date.now());
            }}
            onBack={() => setTyped(typed.slice(0, -1))}
          >
            <span>
              Speed <b className="text-ink">{score.wpm}</b> words a minute
            </span>
            <span>
              Accuracy <b className="text-ink">{typed ? score.accuracy : 100}%</b>
            </span>
          </TypeOnLine>
          {done && (
            <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
              Well done: {score.wpm} words a minute, {score.accuracy}% right. Jua learners build this up stage by stage to {FINAL_WPM} words a minute.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
