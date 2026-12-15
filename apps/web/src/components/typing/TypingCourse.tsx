'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCURACY_TO_PASS, FINAL_SECONDS, FINAL_TEST, FINAL_WPM, TYPING_STAGES, typingScore } from '@/content/typing';

export type TypingResult = { id?: string; stage: number; wpm: number; accuracy: number; passed: boolean };
const LOCAL = 'jua-typing-results';
const FINAL = TYPING_STAGES.length + 1;

/** Keyboard rows and which finger presses each key (colour), for the on-screen keyboard. */
const ROWS = ['1234567890-', 'qwertyuiop', "asdfghjkl;'", 'zxcvbnm,.'];
const FINGER: Record<string, string> = {};
// Touch typing: columns 0-4 left hand (little, ring, middle, pointing ×2), 5-6 right pointing, then middle, ring, little.
const COLUMN = ['bg-rose-200', 'bg-amber-200', 'bg-lime-200', 'bg-sky-200', 'bg-sky-200', 'bg-violet-200', 'bg-violet-200', 'bg-lime-200', 'bg-amber-200', 'bg-rose-200', 'bg-rose-200'];
for (const row of ROWS) [...row].forEach((k, i) => (FINGER[k] = COLUMN[i] ?? 'bg-rose-200'));
const SHIFTED: Record<string, string> = { '@': '2', '!': '1', '?': '/', '(': '9', ')': '0', ':': ';', '"': "'" };

function Keyboard({ next }: { next: string }) {
  const base = (SHIFTED[next] ?? next).toLowerCase();
  const shift = next !== base && next.trim() !== '';
  return (
    <div className="hidden select-none rounded-2xl bg-ink p-3 sm:block" aria-hidden>
      {ROWS.map((row, r) => (
        <div key={row} className="mb-1.5 flex justify-center gap-1.5" style={{ paddingLeft: r * 14 }}>
          {[...row].map((k) => (
            <span key={k} className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold uppercase text-ink ${FINGER[k] ?? 'bg-white'} ${k === base ? 'scale-110 ring-4 ring-gold' : 'opacity-80'}`}>
              {k}
            </span>
          ))}
        </div>
      ))}
      <div className="flex justify-center gap-1.5">
        <span className={`flex h-9 w-20 items-center justify-center rounded-lg bg-white/80 text-xs font-semibold text-ink ${shift ? 'ring-4 ring-gold' : ''}`}>Shift</span>
        <span className={`flex h-9 w-64 items-center justify-center rounded-lg bg-white/80 text-xs font-semibold text-ink ${next === ' ' ? 'ring-4 ring-gold' : ''}`}>space (thumb)</span>
        <span className={`flex h-9 w-20 items-center justify-center rounded-lg bg-white/80 text-xs font-semibold text-ink ${shift ? 'ring-4 ring-gold' : ''}`}>Shift</span>
      </div>
      <p className="mt-2 text-center text-xs text-white/60">Same colour, same finger. Keep your fingers on the home row: A S D F and J K L ;</p>
    </div>
  );
}

/** Type one line: letters turn green or red as you go. */
function Drill({ target, onDone, seconds }: { target: string; onDone: (typed: string, secs: number) => void; seconds?: number }) {
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const ref = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);
  useEffect(() => ref.current?.focus(), []);
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [startedAt]);
  const secs = startedAt ? Math.max(0.5, ((now || Date.now()) - startedAt) / 1000) : 0;
  // A timed test ends when the time is up; a drill when the line is typed.
  useEffect(() => {
    if (done.current || !startedAt) return;
    if (seconds && secs >= seconds) {
      done.current = true;
      onDone(typed, seconds);
    }
  }, [secs, seconds, startedAt, typed, onDone]);
  const live = typingScore(target, typed, secs);
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border-2 border-border bg-white p-4 font-mono text-lg leading-relaxed sm:text-xl" onClick={() => ref.current?.focus()}>
        {[...target].map((c, i) => (
          <span key={i} className={i < typed.length ? (typed[i] === c ? 'text-emerald-700' : 'rounded bg-red-100 text-red-700') : i === typed.length ? 'border-b-2 border-gold text-ink' : 'text-ink/45'}>
            {c === ' ' && i < typed.length && typed[i] !== c ? '·' : c}
          </span>
        ))}
      </div>
      <textarea
        ref={ref}
        value={typed}
        onChange={(e) => {
          if (done.current) return;
          const v = e.target.value.replace(/\n/g, '');
          if (!startedAt && v) setStartedAt(Date.now());
          setTyped(v.slice(0, target.length));
          if (!seconds && v.length >= target.length) {
            done.current = true;
            onDone(v.slice(0, target.length), Math.max(1, (Date.now() - (startedAt ?? Date.now())) / 1000));
          }
        }}
        onPaste={(e) => e.preventDefault()}
        rows={2}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Type here"
        placeholder="Start typing here…"
        className="w-full rounded-2xl border-2 border-gold/60 bg-gold/5 p-3 font-mono text-lg text-ink outline-none focus:border-gold"
      />
      <div className="flex flex-wrap gap-4 text-sm text-ink/70">
        <span>
          Speed <b className="text-ink">{live.wpm}</b> words a minute
        </span>
        <span>
          Accuracy <b className="text-ink">{typed ? live.accuracy : 100}%</b>
        </span>
        {seconds ? (
          <span>
            Time left <b className="text-ink">{Math.max(0, Math.ceil(seconds - secs))}s</b>
          </span>
        ) : null}
      </div>
      <Keyboard next={target[typed.length] ?? ''} />
    </div>
  );
}

/** The whole course: ten stages in order, then the 1-minute typing test. */
export function TypingCourse({ initial, saveOnline }: { initial: TypingResult[]; saveOnline: boolean }) {
  const [results, setResults] = useState<TypingResult[]>(initial);
  const [open, setOpen] = useState<number | null>(null);
  const [drill, setDrill] = useState(0);
  const [scores, setScores] = useState<{ wpm: number; accuracy: number }[]>([]);
  const [outcome, setOutcome] = useState<TypingResult | null>(null);
  const [round, setRound] = useState(0);

  // Results from this device (saved before going online, or before the course table existed) join Jua's.
  useEffect(() => {
    try {
      const local = JSON.parse(localStorage.getItem(LOCAL) ?? '[]') as TypingResult[];
      const missing = local.filter((l) => l.passed && !initial.some((r) => r.stage === l.stage && r.passed));
      if (missing.length) {
        void Promise.resolve().then(() => setResults((r) => [...r, ...missing]));
        if (saveOnline) for (const m of missing) void fetch('/api/typing', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m) }).catch(() => undefined);
      }
    } catch {
      /* no storage */
    }
  }, [initial, saveOnline]);

  const passed = useMemo(() => new Set(results.filter((r) => r.passed).map((r) => r.stage)), [results]);
  const best = (n: number) => results.filter((r) => r.stage === n).sort((a, b) => Number(b.passed) - Number(a.passed) || b.wpm - a.wpm)[0];
  const unlocked = (n: number) => n === 1 || passed.has(n - 1);
  const doneCount = [...passed].filter((n) => n <= FINAL).length;
  // The certificate: the best passed typing test saved on Jua.
  const certificate = results.filter((r) => r.stage === FINAL && r.passed && r.id).sort((a, b) => b.wpm - a.wpm)[0]?.id ?? null;

  function save(r: TypingResult) {
    setResults((x) => [...x, r]);
    try {
      const local = JSON.parse(localStorage.getItem(LOCAL) ?? '[]') as TypingResult[];
      localStorage.setItem(LOCAL, JSON.stringify([...local, r].slice(-60)));
    } catch {
      /* no storage */
    }
    const device = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 'phone' : 'keyboard';
    void fetch('/api/typing', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...r, device }) })
      .then((x) => (x.ok ? x.json() : null))
      .then((d: { id?: string } | null) => d?.id && setResults((all) => all.map((y) => (y === r ? { ...r, id: d.id } : y))))
      .catch(() => undefined);
  }

  function start(n: number) {
    setOpen(n);
    setDrill(0);
    setScores([]);
    setOutcome(null);
    setRound((x) => x + 1);
  }

  const stage = open && open <= TYPING_STAGES.length ? TYPING_STAGES[open - 1] : null;
  const finalText = FINAL_TEST.join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-ink p-6 text-white">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Required for every learner</p>
          <p className="mt-1 font-serif text-2xl font-semibold">
            {passed.has(FINAL) ? 'Typing course complete' : `${doneCount} of ${FINAL} steps done`}
          </p>
          <p className="mt-1 text-sm text-white/70">
            Ten short stages, then a 1-minute typing test: {FINAL_WPM} words a minute with {ACCURACY_TO_PASS}% of letters right. A few minutes a day is the fastest way to get there.
          </p>
        </div>
        {certificate && (
          <a href={`/certificate/${certificate}`} className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:bg-white">
            Your typing certificate →
          </a>
        )}
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/15 sm:w-56">
          <div className="h-full bg-gold" style={{ width: `${(doneCount / FINAL) * 100}%` }} />
        </div>
      </div>

      {open === null && (
        <ol className="grid gap-3 sm:grid-cols-2">
          {[...TYPING_STAGES.map((s) => ({ n: s.n, title: s.title, sub: `Keys: ${s.keys} · pass at ${s.wpm} words a minute` })), { n: FINAL, title: 'The 1-minute typing test', sub: `Pass at ${FINAL_WPM} words a minute, ${ACCURACY_TO_PASS}% right` }].map((s) => {
            const b = best(s.n);
            const ok = passed.has(s.n);
            const can = unlocked(s.n);
            return (
              <li key={s.n}>
                <button
                  type="button"
                  disabled={!can}
                  onClick={() => start(s.n)}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left ${ok ? 'border-emerald-300 bg-emerald-50' : can ? 'border-gold bg-white hover:bg-gold/10' : 'border-border bg-card opacity-60'}`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-serif font-semibold ${ok ? 'bg-emerald-600 text-white' : can ? 'bg-gold text-ink' : 'bg-white text-ink/40'}`}>{ok ? '✓' : s.n === FINAL ? '★' : s.n}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{s.title}</span>
                    <span className="block text-xs text-ink/60">{can ? s.sub : 'Pass the stage before to open this one'}</span>
                    {b && (
                      <span className="block text-xs text-ink/70">
                        Best: {b.wpm} words a minute · {b.accuracy}% right
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {open !== null && (
        <section className="rounded-3xl border border-border bg-white p-5 sm:p-7">
          <button type="button" onClick={() => setOpen(null)} className="text-sm font-semibold text-tan hover:text-ink">
            ← All stages
          </button>
          {stage ? (
            <>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-ink">
                Stage {stage.n}: {stage.title}
              </h2>
              <p className="mt-1 text-ink/75">{stage.tip}</p>
              <p className="mt-1 text-sm text-ink/55">
                Line {Math.min(drill + 1, stage.drills.length)} of {stage.drills.length} · pass at {stage.wpm} words a minute with {ACCURACY_TO_PASS}% right
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-ink">The 1-minute typing test</h2>
              <p className="mt-1 text-ink/75">Type the letter below for one minute. The clock starts with your first key. Copy exactly: capitals, numbers and punctuation count.</p>
            </>
          )}

          <div className="mt-4">
            {!outcome && stage && drill < stage.drills.length && (
              <Drill
                key={`${round}-${drill}`}
                target={stage.drills[drill]}
                onDone={(typed, secs) => {
                  const s = typingScore(stage.drills[drill], typed, secs);
                  const all = [...scores, s];
                  setScores(all);
                  if (drill + 1 < stage.drills.length) return setDrill(drill + 1);
                  const wpm = Math.round(all.reduce((t, x) => t + x.wpm, 0) / all.length);
                  const accuracy = Math.round(all.reduce((t, x) => t + x.accuracy, 0) / all.length);
                  const r = { stage: stage.n, wpm, accuracy, passed: wpm >= stage.wpm && accuracy >= ACCURACY_TO_PASS };
                  setOutcome(r);
                  save(r);
                }}
              />
            )}
            {!outcome && !stage && (
              <Drill
                key={`final-${round}`}
                target={finalText}
                seconds={FINAL_SECONDS}
                onDone={(typed, secs) => {
                  const s = typingScore(finalText, typed, secs);
                  const r = { stage: FINAL, wpm: s.wpm, accuracy: s.accuracy, passed: s.wpm >= FINAL_WPM && s.accuracy >= ACCURACY_TO_PASS };
                  setOutcome(r);
                  save(r);
                }}
              />
            )}
          </div>

          {outcome && (
            <div className={`mt-4 rounded-2xl p-5 ${outcome.passed ? 'bg-emerald-50' : 'bg-gold/10'}`}>
              <p className="font-serif text-2xl font-semibold text-ink">
                {outcome.wpm} words a minute · {outcome.accuracy}% right
              </p>
              <p className="mt-1 text-ink/75">
                {outcome.passed
                  ? outcome.stage === FINAL
                    ? 'You passed the typing test. Well done: this is a real job skill.'
                    : 'Passed! The next stage is open.'
                  : outcome.accuracy < ACCURACY_TO_PASS
                    ? `Slow down a little: aim for ${ACCURACY_TO_PASS}% right first, and speed comes with practice.`
                    : `Nearly there. Try again: you need ${outcome.stage === FINAL ? FINAL_WPM : stage?.wpm} words a minute.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={() => start(outcome.stage)} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                  Try again
                </button>
                {outcome.passed && outcome.stage < FINAL && (
                  <button type="button" onClick={() => start(outcome.stage + 1)} className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink">
                    Next stage →
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
