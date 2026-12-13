'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/** Something failed while showing a page: say so calmly, offer to try again, never show the technical error. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('page error', error.digest ?? '', error.message);
  }, [error]);
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center bg-card px-6 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tan">Something went wrong</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">This page didn&apos;t load properly.</h1>
      <p className="mt-3 max-w-md text-ink/65">It&apos;s usually a weak connection or a busy moment. Your work is saved. Please try again.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="rounded-full bg-gold px-6 py-3 font-semibold text-ink">
          Try again
        </button>
        <Link href="/" className="rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-border">
          Home
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-ink/40">Reference: {error.digest}</p>}
    </main>
  );
}
