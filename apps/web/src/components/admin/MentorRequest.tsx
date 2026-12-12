'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** One request to the mentor and coach pool: connect it, or close it. */
export function MentorRequestForm({ id, status, matched, note }: { id: string; status: string; matched: string | null; note: string | null }) {
  const router = useRouter();
  const [who, setWho] = useState(matched ?? '');
  const [msg, setMsg] = useState(note ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save(next: string, tell = false) {
    setBusy(true);
    setErr('');
    const r = await fetch('/api/admin/mentors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, status: next, matched_with: who, note: msg, tell }) });
    setBusy(false);
    if (!r.ok) return setErr((await r.json().catch(() => ({}))).error ?? 'Not saved.');
    router.refresh();
  }
  return (
    <div className="mt-3 space-y-2">
      <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Connected with (name and how to reach them)" className="w-full rounded-lg border border-border px-3 py-2 text-sm" />
      <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Note to the learner (optional)" className="min-h-16 w-full rounded-lg border border-border px-3 py-2 text-sm" />
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => save('matched', true)} className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
          {status === 'matched' ? 'Update and tell the learner' : 'Connect and tell the learner'}
        </button>
        {status !== 'closed' && (
          <button disabled={busy} onClick={() => save('closed')} className="rounded-full bg-card px-4 py-1.5 text-sm font-semibold text-ink ring-1 ring-border disabled:opacity-50">
            Close
          </button>
        )}
        {status !== 'open' && (
          <button disabled={busy} onClick={() => save('open')} className="rounded-full px-4 py-1.5 text-sm font-semibold text-ink/60">
            Reopen
          </button>
        )}
      </div>
      {err && <p className="text-sm text-red-700">{err}</p>}
    </div>
  );
}
