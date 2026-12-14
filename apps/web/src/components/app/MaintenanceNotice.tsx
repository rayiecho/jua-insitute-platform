'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type Health = { db: boolean; notice: { label: string; note: string; now: boolean } | null };

/** Asks the site once whether the database answers and whether maintenance is planned. */
export function useHealth() {
  const [h, setH] = useState<Health | null>(null);
  useEffect(() => {
    if (!navigator.onLine) return;
    fetch('/api/health', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setH)
      .catch(() => setH({ db: false, notice: null }));
  }, []);
  return h;
}

/** A calm notice in the learning app: planned maintenance coming, or Jua updating right now. */
export function MaintenanceNotice() {
  const h = useHealth();
  if (!h || (h.db && !h.notice)) return null;
  const updating = !h.db || h.notice?.now;
  return (
    <div role="status" className={`mb-6 flex flex-wrap items-center gap-3 rounded-3xl p-5 ${updating ? 'bg-ink text-white' : 'border border-gold/60 bg-gold/10 text-ink'}`}>
      <span aria-hidden className="text-2xl">
        {updating ? '🛠️' : '🗓️'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{updating ? 'Jua is updating' : 'Planned update'}</p>
        <p className={`text-sm ${updating ? 'text-white/75' : 'text-ink/65'}`}>
          {updating
            ? 'Some things are briefly unavailable. Lessons you have opened before still work, and your progress is saved and sent when we are back.'
            : `${h.notice!.label}: some things may be briefly unavailable.${h.notice!.note ? ` ${h.notice!.note}` : ''} Lessons you have opened before keep working.`}
        </p>
      </div>
      {updating && (
        <Link href="/dashboard/courses" className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">
          My programmes
        </Link>
      )}
    </div>
  );
}
