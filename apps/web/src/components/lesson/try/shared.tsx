'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Set by the lesson around each "Try it yourself" block: which lesson and block it is, whether the
 * learner finished it before, and whether it is required (lib/learn/practices.ts).
 */
export const PracticeCtx = createContext<{ nodeId: string; blockIndex: number; doneBefore: boolean; required: boolean } | null>(null);

/** Frame shared by every practice exercise: heading, instructions, then the activity. */
export function PracticeFrame({ title, instructions, children, done }: { title: string; instructions?: string; children: React.ReactNode; done?: boolean }) {
  const ctx = useContext(PracticeCtx);
  const router = useRouter();
  const [saved, setSaved] = useState(Boolean(ctx?.doneBefore));
  const sent = useRef(false);
  // The first time the practice is finished, the lesson records it (once).
  useEffect(() => {
    if (!done || !ctx || ctx.doneBefore || sent.current) return;
    sent.current = true;
    void fetch('/api/practice-done', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId: ctx.nodeId, blockIndex: ctx.blockIndex }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((r: { completed?: boolean } | null) => {
        if (!r) return void (sent.current = false);
        setSaved(true);
        router.refresh();
      })
      .catch(() => void (sent.current = false));
  }, [done, ctx, router]);
  const finished = done || saved;
  return (
    <section className="not-prose my-10 overflow-hidden rounded-[2rem] border-2 border-gold/60 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-border bg-gold/10 px-5 py-4 sm:px-7">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-ink" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 4h3a2 2 0 1 1 4 0h3a1 1 0 0 1 1 1v3a2 2 0 1 1 0 4v3a1 1 0 0 1-1 1h-3a2 2 0 1 0-4 0H8a1 1 0 0 1-1-1v-3a2 2 0 1 0 0-4V5a1 1 0 0 1 1-1Z" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Try it yourself</p>
          <p className="font-serif text-lg font-semibold leading-tight text-ink">{title}</p>
        </div>
        {finished ? (
          <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Done</span>
        ) : (
          ctx?.required && <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Required</span>
        )}
      </div>
      {instructions && <p className="px-5 pt-5 text-[1.05rem] leading-relaxed text-ink/80 sm:px-7">{instructions}</p>}
      {ctx?.required && !finished && (
        <p className="mx-5 mt-3 rounded-xl bg-gold/15 px-4 py-2 text-sm text-ink/80 sm:mx-7">Finish this practice to complete the lesson. You can try as many times as you need.</p>
      )}
      {/* Only the outer frame records: practices inside a project are steps, not separate practices. */}
      <div className="p-5 sm:p-7">
        <PracticeCtx.Provider value={null}>{children}</PracticeCtx.Provider>
      </div>
    </section>
  );
}

/** Numbered step list for task-based simulators; the current step is highlighted. */
export function TaskList({ tasks, doneCount }: { tasks: { id: string; text: string }[]; doneCount: number }) {
  return (
    <ol className="space-y-2">
      {tasks.map((t, i) => {
        const done = i < doneCount;
        const current = i === doneCount;
        return (
          <li key={t.id} className={`flex items-start gap-3 rounded-2xl px-3 py-2.5 text-[0.98rem] ${current ? 'bg-gold/15 font-semibold text-ink' : done ? 'text-ink/50' : 'text-ink/60'}`}>
            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-emerald-600 text-white' : current ? 'bg-gold text-ink' : 'bg-border text-ink/60'}`}>
              {done ? '✓' : i + 1}
            </span>
            <span className={done ? 'line-through' : ''}>{t.text}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Toast({ text, tone = 'info' }: { text: string | null; tone?: 'info' | 'good' | 'bad' }) {
  if (!text) return null;
  const cls = tone === 'good' ? 'bg-emerald-50 text-emerald-900' : tone === 'bad' ? 'bg-red-50 text-red-900' : 'bg-card text-ink';
  return <p className={`mt-4 rounded-2xl px-4 py-3 text-[0.98rem] font-medium ${cls}`}>{text}</p>;
}
