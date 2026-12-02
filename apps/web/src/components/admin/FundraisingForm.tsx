'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const field = 'mt-1 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-ink outline-none focus:border-gold';

export function FundraisingForm({ raised, contributors, goal }: { raised: number; contributors: number; goal: number }) {
  const router = useRouter();
  const [v, setV] = useState({ raised: String(raised), contributors: String(contributors), goal: String(goal) });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/fundraising', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raised: Number(v.raised.replace(/,/g, '')), contributors: Number(v.contributors), goal: Number(v.goal.replace(/,/g, '')) }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? 'Saved. The page shows it now.' : (j.error ?? 'Could not save.'));
    if (res.ok) router.refresh();
  };
  return (
    <form onSubmit={save} className="space-y-4">
      <label className="block text-sm font-semibold text-ink">
        Raised so far (KSh)
        <input inputMode="numeric" value={v.raised} onChange={(e) => setV({ ...v, raised: e.target.value })} className={field} />
      </label>
      <label className="block text-sm font-semibold text-ink">
        Number of contributors
        <input inputMode="numeric" value={v.contributors} onChange={(e) => setV({ ...v, contributors: e.target.value })} className={field} />
      </label>
      <label className="block text-sm font-semibold text-ink">
        Goal (KSh), Phase 1
        <input inputMode="numeric" value={v.goal} onChange={(e) => setV({ ...v, goal: e.target.value })} className={field} />
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Saving…' : 'Save'}
        </button>
        {msg && <span className="text-sm text-ink/70">{msg}</span>}
      </div>
    </form>
  );
}
