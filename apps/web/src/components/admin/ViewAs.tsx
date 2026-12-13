'use client';

import { useState } from 'react';
import { ROLES, ROLE_KEYS } from '@/lib/auth/roles';

async function switchTo(role: string | null) {
  await fetch('/api/admin/view-as', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role }) });
  window.location.href = '/admin';
}

/** Super admin: see the staff area exactly as one role sees it. */
export function ViewAsPicker() {
  const [busy, setBusy] = useState(false);
  return (
    <label className="hidden items-center gap-2 text-sm text-ink/60 md:flex">
      View as
      <select
        disabled={busy}
        defaultValue=""
        onChange={(e) => {
          if (!e.target.value) return;
          setBusy(true);
          void switchTo(e.target.value);
        }}
        className="rounded-full border border-border bg-white px-3 py-1.5 text-sm font-semibold text-ink"
      >
        <option value="">Super admin</option>
        {ROLE_KEYS.map((r) => (
          <option key={r} value={r}>
            {ROLES[r].label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Shown while the super admin views as a role. */
export function ViewAsBar({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3 bg-gold px-4 py-2.5 text-sm text-ink sm:px-8">
      <span className="flex-1">
        You are viewing the staff area as <b>{label}</b>: exactly what someone with this role sees and can do.
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void switchTo(null);
        }}
        className="rounded-full bg-ink px-4 py-1.5 font-semibold text-white disabled:opacity-50"
      >
        Back to super admin
      </button>
    </div>
  );
}
