'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type MemoryRow = { slug: string; tutor: string; programme: string; attendance: number; weak: string[]; strong: string[]; updated: string };

/** What each programme's AI tutor remembers about the learner, with a button to clear it. */
export function TutorMemory({ rows }: { rows: MemoryRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const clear = async (slug: string) => {
    if (!confirm(slug === 'all' ? 'Clear everything your AI tutors remember about you?' : 'Clear what this tutor remembers about you?')) return;
    setBusy(slug);
    const r = await fetch('/api/tutor-memory', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : { error: 'You are offline.' };
    setBusy('');
    setMsg(d.message ?? d.error ?? '');
    if (r?.ok) router.refresh();
  };
  return (
    <section className="mt-8 rounded-2xl border border-border bg-white p-5">
      <h2 className="font-serif text-xl font-semibold text-ink">What your AI tutors remember</h2>
      <p className="mt-1 text-sm text-ink/65">
        Your programme&apos;s AI tutor keeps a short note so each class can help you more: how many classes you joined, and topics from the quick quizzes you found hard or got right. Classes are kept as text only, never audio. You can clear this at any time.
      </p>
      {rows.length ? (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.slug} className="rounded-xl bg-card/60 p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-ink">
                  {r.tutor} <span className="font-normal text-ink/55">· {r.programme}</span>
                </p>
                <button type="button" disabled={busy !== ''} onClick={() => clear(r.slug)} className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-ink/70 hover:border-red-400 hover:text-red-700 disabled:opacity-50">
                  {busy === r.slug ? 'Clearing…' : 'Clear'}
                </button>
              </div>
              <p className="mt-1.5 text-ink/70">Classes joined: {r.attendance}</p>
              {r.weak.length > 0 && <p className="mt-1 text-ink/70">Topics to practise: {r.weak.join(', ')}</p>}
              {r.strong.length > 0 && <p className="mt-1 text-ink/70">Topics you got right: {r.strong.join(', ')}</p>}
              <p className="mt-1 text-xs text-ink/45">Last updated {r.updated}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl bg-card/60 p-4 text-sm text-ink/60">Nothing yet. After your first class with a programme&apos;s AI tutor, its note about you shows here.</p>
      )}
      {rows.length > 1 && (
        <button type="button" disabled={busy !== ''} onClick={() => clear('all')} className="mt-3 text-sm font-semibold text-red-700 disabled:opacity-50">
          {busy === 'all' ? 'Clearing…' : 'Clear everything'}
        </button>
      )}
      {msg && <p className="mt-3 text-sm font-semibold text-ink">{msg}</p>}
    </section>
  );
}
