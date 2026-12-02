'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const LABELS: Record<string, string> = { live: 'Live on the website', coming_soon: 'Coming soon', hidden: 'Hidden' };

export function CourseStatusSelect({ id, status, title, approved }: { id: string; status: string; title: string; approved: number }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);
  const change = async (next: string) => {
    if (next === 'live' && approved === 0 && !confirm(`${title} has no approved lessons yet. Make it live anyway?`)) return;
    setBusy(true);
    const res = await fetch('/api/admin/courses', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: next }) });
    setBusy(false);
    if (res.ok) {
      setValue(next);
      router.refresh();
    } else alert((await res.json().catch(() => ({}))).error ?? 'Could not change the status.');
  };
  return (
    <select value={value} disabled={busy} onChange={(e) => change(e.target.value)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${value === 'live' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : value === 'coming_soon' ? 'border-gold bg-gold/15 text-ink' : 'border-border bg-white text-ink/60'}`}>
      {Object.entries(LABELS).map(([k, l]) => (
        <option key={k} value={k}>
          {l}
        </option>
      ))}
    </select>
  );
}
