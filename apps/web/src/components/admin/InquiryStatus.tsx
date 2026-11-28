'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const LABEL: Record<string, string> = { new: 'New', contacted: 'Contacted', closed: 'Closed' };
const TONE: Record<string, string> = {
  new: 'bg-gold/20 text-[#8a4f12] ring-gold/50',
  contacted: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  closed: 'bg-ink/[0.05] text-ink/60 ring-ink/10',
};

/** Change a website message's status in place. */
export function InquiryStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);
  return (
    <select
      value={value}
      disabled={saving}
      onChange={async (e) => {
        const next = e.target.value;
        setValue(next);
        setSaving(true);
        const res = await fetch(`/api/admin/inquiries/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
        setSaving(false);
        if (!res.ok) setValue(status);
        router.refresh();
      }}
      className={`cursor-pointer rounded-full border-0 py-1 pl-3 pr-7 text-xs font-semibold ring-1 ring-inset ${TONE[value] ?? TONE.new}`}
      aria-label="Message status"
    >
      {Object.entries(LABEL).map(([k, l]) => (
        <option key={k} value={k}>
          {l}
        </option>
      ))}
    </select>
  );
}
