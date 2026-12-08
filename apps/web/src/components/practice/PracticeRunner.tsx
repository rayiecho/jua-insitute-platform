'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { T } from '@/content/access-text';
import { shuffled, usePageSalt } from '@/lib/learn/shuffle';

type Q = { key: string; kind: 'q'; week: number; lesson: string; q: string; options: string[] };
type G = { key: string; kind: 'g'; week: number; lesson: string; en: string; sw: string; rw: string | null };
export type PItem = Q | G;

const send = async (body: Record<string, unknown>) => {
  const res = await fetch('/api/practice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return res ? ((await res.json().catch(() => ({}))) as Record<string, unknown>) : { error: 'No internet connection.' };
};

/** One question or card at a time, with the answer and explanation straight after. */
export function PracticeRunner({ courseId, items, back, challengeWeek }: { courseId: string; items: PItem[]; back: string; challengeWeek?: number }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const salt = usePageSalt(); // options in a shuffled order (see lib/learn/shuffle.ts)
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<{ right: boolean; answer: string; why: string | null } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [right, setRight] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(Date.now());
  const [challenge, setChallenge] = useState<boolean | null>(null);
  const item = items[i];

  const next = async () => {
    setPicked(null);
    setResult(null);
    setFlipped(false);
    setErr('');
    started.current = Date.now();
    if (i + 1 >= items.length && challengeWeek) {
      const r = await send({ action: 'challenge', course_id: courseId, week: challengeWeek, right, total: items.filter((x) => x.kind === 'q').length });
      setChallenge(r.passed === true);
    }
    setI(i + 1);
  };

  if (!items.length) return <p className="rounded-2xl bg-card p-5 text-ink/70">Nothing to practise here yet. Open more lessons and come back.</p>;
  if (!item) {
    const qs = items.filter((x) => x.kind === 'q').length;
    return (
      <div className="rounded-3xl bg-emerald-50 p-6 text-center text-emerald-900">
        <p className="font-serif text-2xl font-semibold">{challengeWeek ? (challenge ? 'Challenge passed!' : 'Good try!') : T.practice.done}</p>
        {qs > 0 && (
          <p className="mt-1">
            {right} of {qs} questions right.
            {challengeWeek && !challenge ? ' You need 80% to pass. Try again: the questions come in a new order.' : ''}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => router.refresh()} className="rounded-full bg-ink px-5 py-3 font-semibold text-white" hidden={!challengeWeek || !!challenge}>
            Try again
          </button>
          <Link href={back} className="rounded-full bg-white px-5 py-3 font-semibold text-ink">
            Back to practice
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-card">
          <div className="h-full bg-gold transition-all" style={{ width: `${(i / items.length) * 100}%` }} />
        </div>
        <span className="text-sm text-ink/60">
          {i + 1} / {items.length}
        </span>
      </div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-tan">
        Week {item.week} · {item.lesson}
      </p>
      {item.kind === 'q' ? (
        <div className="rounded-3xl border border-border bg-white p-5">
          <p className="font-serif text-xl font-semibold leading-snug text-ink">{item.q}</p>
          <div className={`mt-4 grid gap-2 ${salt ? '' : 'invisible'}`}>
            {shuffled(item.options, `${salt}|${item.q}`).map((o) => {
              const isAnswer = result && o.trim().toLowerCase() === result.answer.trim().toLowerCase();
              const wrongPick = result && picked === o && !result.right;
              return (
                <button
                  key={o}
                  type="button"
                  disabled={!!result || busy}
                  onClick={async () => {
                    setPicked(o);
                    setBusy(true);
                    const r = await send({ action: 'answer', course_id: courseId, key: item.key, choice: o, seconds: Math.round((Date.now() - started.current) / 1000) });
                    setBusy(false);
                    if (r.error) return setErr(String(r.error));
                    setResult({ right: r.right === true, answer: String(r.answer ?? ''), why: (r.why as string) ?? null });
                    if (r.right) setRight((n) => n + 1);
                  }}
                  className={`rounded-2xl border px-4 py-3 text-left text-base ${isAnswer ? 'border-emerald-600 bg-emerald-50 font-semibold' : wrongPick ? 'border-red-400 bg-red-50' : picked === o ? 'border-gold bg-gold/10' : 'border-border bg-white'}`}
                >
                  {o}
                </button>
              );
            })}
          </div>
          {result && (
            <div className={`mt-4 rounded-2xl p-4 ${result.right ? 'bg-emerald-50 text-emerald-900' : 'bg-gold/15 text-ink'}`}>
              <p className="font-semibold">{result.right ? T.practice.right : `${T.practice.wrong} The answer is: ${result.answer}`}</p>
              {result.why && <p className="mt-1 text-sm">{result.why}</p>}
            </div>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => setFlipped(!flipped)} className="block min-h-56 w-full rounded-3xl border border-border bg-white p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{flipped ? 'Kiswahili' : 'English'}</p>
          <p className="mt-4 font-serif text-3xl font-semibold text-ink">{flipped ? item.sw || item.rw : item.en}</p>
          {flipped && item.rw && item.sw && <p className="mt-2 text-ink/70">Kinyarwanda: {item.rw}</p>}
          {!flipped && <p className="mt-6 text-sm text-ink/55">Say it in Kiswahili, then tap to check</p>}
        </button>
      )}
      {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {item.kind === 'g' && flipped && (
          <>
            <button
              type="button"
              onClick={async () => {
                await send({ action: 'card', course_id: courseId, key: item.key, knew: true });
                setRight((n) => n);
                next();
              }}
              className="flex-1 rounded-full bg-emerald-700 px-5 py-3 font-semibold text-white"
            >
              I knew it
            </button>
            <button
              type="button"
              onClick={async () => {
                await send({ action: 'card', course_id: courseId, key: item.key, knew: false });
                next();
              }}
              className="flex-1 rounded-full border border-border bg-white px-5 py-3 font-semibold text-ink"
            >
              Not yet
            </button>
          </>
        )}
        {item.kind === 'q' && result && (
          <button type="button" onClick={next} className="w-full rounded-full bg-ink px-5 py-3 font-semibold text-white">
            {T.practice.next}
          </button>
        )}
      </div>
    </div>
  );
}

/** Mark a hands-on task as practised (counts toward the day and the streak). */
export function TaskDone({ courseId, href }: { courseId: string; href: string }) {
  return (
    <Link href={href} onClick={() => void send({ action: 'task', course_id: courseId })} className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink">
      Practise
    </Link>
  );
}

/** A short practice conversation with the AI tutor about one week, with a daily limit. */
export function TutorPractice({ courseId, week, first }: { courseId: string; week: number; first: string }) {
  const [msgs, setMsgs] = useState<{ role: 'user' | 'assistant'; content: string }[]>([{ role: 'assistant', content: first }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [stopped, setStopped] = useState(false);
  return (
    <div className="mx-auto max-w-xl">
      <div className="space-y-3">
        {msgs.map((m, k) => (
          <p key={k} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 ${m.role === 'user' ? 'ml-auto bg-gold/20 text-ink' : 'bg-white text-ink shadow-sm'}`}>
            {m.content}
          </p>
        ))}
        {busy && <p className="text-sm text-ink/50">The tutor is typing…</p>}
      </div>
      {!stopped && (
        <form
          className="mt-4 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            const all = [...msgs, { role: 'user' as const, content: text.trim() }];
            setMsgs(all);
            setText('');
            setBusy(true);
            const r = await send({ action: 'tutor', course_id: courseId, week, messages: all.slice(1) });
            setBusy(false);
            if (r.reply) setMsgs([...all, { role: 'assistant', content: String(r.reply) }]);
            else setMsgs([...all, { role: 'assistant', content: String(r.error ?? 'Please try again.') }]);
            if (typeof r.left === 'number') setLeft(r.left);
            if (r.limit) setStopped(true);
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer…" className="flex-1 rounded-full border border-border px-4 py-3 text-base" />
          <button type="submit" disabled={busy} className="rounded-full bg-ink px-5 py-3 font-semibold text-white disabled:opacity-50">
            Send
          </button>
        </form>
      )}
      {left !== null && <p className="mt-2 text-xs text-ink/50">{left} tutor messages left today</p>}
    </div>
  );
}
