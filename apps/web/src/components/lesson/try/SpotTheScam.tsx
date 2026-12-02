'use client';

import { useState } from 'react';
import { PracticeFrame } from './shared';

type Message = { channel: string; from: string; text: string; answer: 'scam' | 'safe'; reason: string };

/** One message at a time, shown like a phone: decide scam or safe, then see why. */
type Labels = { title?: string; question?: string; scam?: string; safe?: string; perfect?: string; reminder?: string };

/** Also used as "Share it or keep it private?" (labels from the lesson file). */
export function SpotTheScam({ instructions, messages = [], labels = {} }: { instructions?: string; messages?: Message[]; labels?: Labels }) {
  const L = {
    title: labels.title ?? 'Spot the scam',
    question: labels.question ?? 'Is this message a scam, or safe?',
    scam: labels.scam ?? '⚠ Scam',
    safe: labels.safe ?? '✓ Safe',
    perfect: labels.perfect ?? 'Perfect! Scammers will not fool you.',
    reminder: labels.reminder ?? 'Good practice. Remember: never share your PIN, password or codes.',
  };
  const plain = (a: 'scam' | 'safe') => (a === 'scam' ? L.scam : L.safe).replace(/^[^\p{L}]+/u, '').toLowerCase();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<'scam' | 'safe' | null>(null);
  const [score, setScore] = useState(0);
  const finished = i >= messages.length;
  const m = messages[i];

  function pick(a: 'scam' | 'safe') {
    if (picked) return;
    setPicked(a);
    if (a === m.answer) setScore((s) => s + 1);
  }

  return (
    <PracticeFrame title={L.title} instructions={instructions} done={finished}>
      {!finished && m && (
        <div className="grid items-start gap-6 sm:grid-cols-[17rem_1fr]">
          <div className="mx-auto w-full max-w-[17rem] rounded-[2.2rem] border-[10px] border-ink bg-[#f6f1e8] p-3 shadow-xl">
            <div className="mb-3 flex items-center justify-between text-xs text-ink/60">
              <span className="font-semibold">{m.channel}</span>
              <span>
                {i + 1}/{messages.length}
              </span>
            </div>
            <p className="text-xs font-semibold text-ink/70">From: {m.from}</p>
            <div className="mt-2 rounded-2xl rounded-tl-sm bg-white p-3 text-[0.95rem] leading-snug text-ink shadow-sm">{m.text}</div>
          </div>
          <div>
            <p className="font-serif text-xl font-semibold text-ink">{L.question}</p>
            <div className="mt-4 flex gap-3">
              {(['scam', 'safe'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => pick(a)}
                  disabled={Boolean(picked)}
                  className={`flex-1 rounded-2xl border-2 px-4 py-4 text-lg font-bold capitalize transition-colors ${
                    picked ? (a === m.answer ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : picked === a ? 'border-red-400 bg-red-50 text-red-900' : 'border-border text-ink/40') : a === 'scam' ? 'border-red-300 text-red-800 hover:bg-red-50' : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  {a === 'scam' ? L.scam : L.safe}
                </button>
              ))}
            </div>
            {picked && (
              <div className={`mt-4 rounded-2xl p-4 ${picked === m.answer ? 'bg-emerald-50' : 'bg-red-50'}`}>
                <p className="font-semibold text-ink">{picked === m.answer ? 'Right!' : labels.scam ? `Not quite: the answer is “${plain(m.answer)}”.` : `Not quite: this one is ${m.answer === 'scam' ? 'a scam' : 'safe'}.`}</p>
                <p className="mt-1 text-ink/75">{m.reason}</p>
                <button type="button" onClick={() => { setI(i + 1); setPicked(null); }} className="mt-4 rounded-full bg-ink px-6 py-2.5 font-semibold text-white">
                  {i < messages.length - 1 ? 'Next message →' : 'See my score'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {finished && (
        <div className="text-center">
          <p className="font-serif text-4xl font-semibold text-ink">
            {score}/{messages.length}
          </p>
          <p className="mt-2 text-lg text-ink/75">{score === messages.length ? L.perfect : L.reminder}</p>
          <button type="button" onClick={() => { setI(0); setScore(0); setPicked(null); }} className="mt-4 rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink hover:border-gold">
            Try again
          </button>
        </div>
      )}
    </PracticeFrame>
  );
}
