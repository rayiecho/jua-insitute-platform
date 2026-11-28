'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/** End-of-lesson card: mark complete (server checks it's unlocked), then go on. */
export function MarkCompleteButton({ nodeId, alreadyDone, nextHref }: { nodeId: string; alreadyDone: boolean; nextHref?: string | null }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  async function handleClick() {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/lesson-complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not save. Try again.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (alreadyDone) {
    return (
      <div className="mt-10 flex flex-wrap items-center gap-4 rounded-3xl bg-ink p-6 text-white">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold text-xl text-ink">✓</span>
        <span className="flex-1">
          <span className="block font-serif text-xl font-semibold">Lesson complete</span>
          <span className="text-sm text-white/65">Nice work. Keep the streak going.</span>
        </span>
        {nextHref && (
          <Link href={nextHref} className="rounded-full bg-gold px-6 py-3 font-semibold text-ink hover:bg-white">
            Next lesson →
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="mt-10 flex flex-wrap items-center gap-4 rounded-3xl border border-gold/60 bg-white p-6">
      <span className="flex-1">
        <span className="block font-serif text-xl font-semibold text-ink">Finished this lesson?</span>
        <span className="text-sm text-ink/60">Mark it complete to save your progress and open the next one.</span>
      </span>
      <button type="button" onClick={handleClick} disabled={submitting} className="rounded-full bg-gold px-6 py-3 font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-60">
        {submitting ? 'Saving…' : 'Mark as complete'}
      </button>
      {error && <p className="w-full text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
