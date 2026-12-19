'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useHealth } from '@/components/app/MaintenanceNotice';
import { ReportBox, capture } from '@/components/app/ErrorWatch';

/** Something failed while showing a page: say so calmly; if Jua is updating, say that and try again by itself. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const h = useHealth();
  const updating = !!h && (!h.db || !!h.notice?.now);
  useEffect(() => {
    console.error('page error', error.digest ?? '', error.message);
    // Kept for staff (Admin → Learner issues). The server's own record of the same error has this digest.
    capture({ kind: 'crash', message: error.message, digest: error.digest });
  }, [error]);
  useEffect(() => {
    if (!updating) return;
    const t = setInterval(() => reset(), 30_000); // back as soon as the update ends
    return () => clearInterval(t);
  }, [updating, reset]);
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center bg-card px-6 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tan">{updating ? 'Jua is updating' : 'Something went wrong'}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">{updating ? 'We will be back in a few minutes.' : 'This page didn’t load properly.'}</h1>
      <p className="mt-3 max-w-md text-ink/65">
        {updating
          ? 'Some things are briefly unavailable while our systems update. Lessons you have opened before still work, and your progress is saved. This page tries again by itself.'
          : 'It’s usually a weak connection or a busy moment. Your work is saved. Please try again.'}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="rounded-full bg-gold px-6 py-3 font-semibold text-ink">
          Try again
        </button>
        <Link href={updating ? '/dashboard/courses' : '/'} className="rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-border">
          {updating ? 'My programmes' : 'Home'}
        </Link>
      </div>
      {!updating && (
        <div className="mt-10 w-full max-w-md rounded-3xl border border-border bg-white p-5 text-left">
          <p className="text-sm font-semibold text-ink">Still not working? Tell us and our team will help you.</p>
          <div className="mt-3">
            <ReportBox error={{ kind: 'crash', message: error.message, digest: error.digest }} compact />
          </div>
        </div>
      )}
      {error.digest && <p className="mt-6 text-xs text-ink/40">Reference: {error.digest}</p>}
    </main>
  );
}
