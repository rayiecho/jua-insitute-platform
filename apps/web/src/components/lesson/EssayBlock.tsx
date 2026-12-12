'use client';

import { useEffect, useState } from 'react';

type Feedback = { strengths?: string[]; improve?: string[]; score?: number };
type Saved = { text: string; ai_feedback: Feedback | null; status: string; facilitator_feedback: string | null };
const words = (t: string) => (t.match(/\S+/g) ?? []).length;

/** A written answer in a lesson: AI feedback straight away, then a facilitator reads it too. */
export function EssayBlock({ nodeId, blockIndex, prompt, min = 80, max = 400, guidance, signedIn }: { nodeId: string; blockIndex: number; prompt: string; min?: number; max?: number; guidance?: string; signedIn: boolean }) {
  const key = `jua-essay:${nodeId}:${blockIndex}`;
  const [text, setText] = useState('');
  const [saved, setSaved] = useState<Saved | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    // A draft is kept on this device as the learner types; a sent essay comes from the server.
    // After the first render (the server never has the device's draft).
    void Promise.resolve().then(() => {
      try {
        setText(localStorage.getItem(key) ?? '');
      } catch {
        /* no storage */
      }
    });
    if (!signedIn || nodeId === 'preview') return;
    fetch(`/api/lesson-essay?nodeId=${nodeId}&block=${blockIndex}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.essay) {
          setSaved(d.essay);
          setText((t) => t || d.essay.text);
        }
      })
      .catch(() => {});
  }, [key, nodeId, blockIndex, signedIn]);

  const n = words(text);
  const send = async () => {
    setErr('');
    if (n < min) return setErr(`Write at least ${min} words (you have ${n}).`);
    if (n > max) return setErr(`Keep it to ${max} words or fewer (you have ${n}).`);
    setBusy(true);
    const res = await fetch('/api/lesson-essay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId, blockIndex, text }) }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : { error: "You're offline. Your writing is saved on this device: send it when you're back online." };
    setBusy(false);
    if (!res?.ok) return setErr(d.error ?? 'That did not work. Please try again.');
    setSaved(d.essay);
  };

  return (
    <section className="not-prose my-10 overflow-hidden rounded-[2rem] border-2 border-gold/60 bg-white">
      <div className="border-b border-border bg-gold/10 px-5 py-4 sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Write your answer</p>
        <p className="mt-1 font-serif text-lg font-semibold leading-snug text-ink">{prompt}</p>
        {guidance && <p className="mt-1 text-sm text-ink/70">{guidance}</p>}
      </div>
      <div className="space-y-3 p-5 sm:p-7">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            try {
              localStorage.setItem(key, e.target.value);
            } catch {
              /* no storage */
            }
          }}
          rows={10}
          placeholder="Write in your own words…"
          className="w-full rounded-2xl border-2 border-border p-4 text-[1.02rem] leading-relaxed text-ink outline-none focus:border-gold"
        />
        <div className="flex flex-wrap items-center gap-3">
          <span className={`text-sm font-semibold ${n >= min && n <= max ? 'text-emerald-700' : 'text-ink/50'}`}>
            {n} words · aim for {min}–{max}
          </span>
          {signedIn ? (
            <button type="button" disabled={busy} onClick={send} className="ml-auto rounded-full bg-gold px-6 py-2.5 font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-50">
              {busy ? 'Reading it…' : saved ? 'Send again' : 'Send for feedback'}
            </button>
          ) : (
            <span className="ml-auto text-sm text-ink/55">Sign in to send it for feedback.</span>
          )}
        </div>
        {err && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{err}</p>}
        {saved?.ai_feedback && (
          <div className="rounded-2xl bg-card p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Feedback from the AI tutor</p>
            {!!saved.ai_feedback.strengths?.length && (
              <ul className="mt-2 space-y-1 text-ink/85">
                {saved.ai_feedback.strengths.map((s) => (
                  <li key={s}>✓ {s}</li>
                ))}
              </ul>
            )}
            {!!saved.ai_feedback.improve?.length && (
              <ul className="mt-2 space-y-1 text-ink/85">
                {saved.ai_feedback.improve.map((s) => (
                  <li key={s}>→ {s}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {saved && (
          <p className="text-sm text-ink/65">
            {saved.facilitator_feedback ? (
              <>
                <b className="text-ink">Your facilitator:</b> {saved.facilitator_feedback}
              </>
            ) : (
              'Sent. A facilitator will read it too.'
            )}
          </p>
        )}
      </div>
    </section>
  );
}
