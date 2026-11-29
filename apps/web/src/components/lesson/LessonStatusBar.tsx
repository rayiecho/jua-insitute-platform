'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const LABEL: Record<string, string> = {
  draft: 'Draft: only staff can see this lesson. Learners will see it once you approve it.',
  reviewed: 'Approved: learners can see this lesson.',
  live: 'Live: learners can see this lesson.',
};

/** Staff only: the lesson's review status, and the button to approve (or take back) a lesson. */
export function LessonStatusBar({ nodeId, status }: { nodeId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const draft = status === 'draft';

  async function setStatus(next: string) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/lessons/${nodeId}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Could not change the status.');
    router.refresh();
  }

  return (
    <div className={`mb-6 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm ${draft ? 'bg-amber/15 text-ink' : 'bg-emerald-50 text-emerald-900'}`}>
      <span className="text-xs font-bold uppercase tracking-[0.14em]">Staff</span>
      <span className="min-w-0 flex-1">{LABEL[status] ?? status}</span>
      {draft ? (
        <button type="button" disabled={busy} onClick={() => setStatus('reviewed')} className="rounded-full bg-ink px-4 py-2 font-semibold text-white disabled:opacity-50">
          {busy ? 'Saving…' : 'Approve for learners'}
        </button>
      ) : (
        <button type="button" disabled={busy} onClick={() => setStatus('draft')} className="rounded-full border border-current px-4 py-2 font-semibold disabled:opacity-50">
          Back to draft
        </button>
      )}
      {error && <span className="w-full font-semibold text-red-700">{error}</span>}
    </div>
  );
}
