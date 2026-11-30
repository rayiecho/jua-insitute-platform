'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const field = 'w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-gold';

/** Record money in or out. Monthly items (rent, salaries, a sponsor's monthly gift) repeat on their own. */
export function RecordMoney({ incomeCategories, expenseCategories }: { incomeCategories: string[]; expenseCategories: string[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState(expenseCategories[0]);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('KES');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [monthly, setMonthly] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const cats = kind === 'income' ? incomeCategories : expenseCategories;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, category, amount, currency, occurred_on: date, repeats: monthly ? 'monthly' : 'none', note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ text: data.error ?? 'Could not save.', ok: false });
    setMsg({ text: 'Saved.', ok: true });
    setAmount('');
    setNote('');
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-card p-1">
        {(['income', 'expense'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setKind(k);
              setCategory((k === 'income' ? incomeCategories : expenseCategories)[0]);
            }}
            className={`rounded-lg py-2 text-sm font-semibold ${kind === k ? (k === 'income' ? 'bg-gold text-ink' : 'bg-ink text-white') : 'text-ink/60'}`}
          >
            {k === 'income' ? 'Money in' : 'Money out'}
          </button>
        ))}
      </div>
      <select value={category} onChange={(e) => setCategory(e.target.value)} className={field} aria-label="Category">
        {cats.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <div className="flex gap-2">
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="Amount" className={field} aria-label="Amount" required />
        <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${field} w-24`} aria-label="Currency">
          <option>KES</option>
          <option>USD</option>
          <option>RWF</option>
        </select>
      </div>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} aria-label="Date" />
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional): who, what for" className={field} aria-label="Note" />
      <label className="flex items-center gap-2 text-sm text-ink/75">
        <input type="checkbox" checked={monthly} onChange={(e) => setMonthly(e.target.checked)} className="h-4 w-4 accent-[#E8A93C]" />
        Repeats every month (rent, salaries, a monthly sponsor)
      </label>
      <button type="submit" disabled={busy} className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? 'Saving…' : 'Save'}
      </button>
      {msg && <p className={`text-sm font-medium ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.text}</p>}
    </form>
  );
}

export function EntryActions({ id, monthly, ended }: { id: string; monthly: boolean; ended: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run(init: RequestInit, url = '/api/admin/finance') {
    setBusy(true);
    await fetch(url, init);
    setBusy(false);
    router.refresh();
  }
  return (
    <span className="flex shrink-0 gap-2 text-xs font-semibold">
      {monthly && !ended && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run({ method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ends_on: new Date().toISOString().slice(0, 10) }) })}
          className="text-tan hover:text-ink"
          title="Stop repeating from this month on; past months stay counted"
        >
          Stop
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => confirm('Delete this entry?') && run({ method: 'DELETE' }, `/api/admin/finance?id=${id}`)}
        className="text-red-700/80 hover:text-red-800"
      >
        Delete
      </button>
    </span>
  );
}

export function FinanceSettingsForm({ usdToKes, rwfToKes, feePerLearnerMonth }: { usdToKes: number; rwfToKes: number; feePerLearnerMonth: number }) {
  const router = useRouter();
  const [v, setV] = useState({ usdToKes: String(usdToKes), rwfToKes: String(rwfToKes), feePerLearnerMonth: String(feePerLearnerMonth) });
  const [saved, setSaved] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/finance', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
    setSaved(true);
    router.refresh();
  }
  const row = (key: keyof typeof v, label: string, hint: string) => (
    <label className="block text-sm">
      <span className="font-semibold text-ink">{label}</span>
      <span className="block text-xs text-ink/55">{hint}</span>
      <input value={v[key]} onChange={(e) => { setV({ ...v, [key]: e.target.value }); setSaved(false); }} inputMode="decimal" className={`${field} mt-1`} />
    </label>
  );
  return (
    <form onSubmit={save} className="space-y-3">
      {row('feePerLearnerMonth', 'Fee per learner, per month (KSh)', 'What one learner pays (or a sponsor pays for them) each month.')}
      {row('usdToKes', '1 US dollar in KSh', 'Used to convert AI and class costs, which are billed in dollars.')}
      {row('rwfToKes', '1 Rwandan franc in KSh', 'For anything paid in RWF.')}
      <button type="submit" className="w-full rounded-xl border border-border py-2 text-sm font-semibold text-ink hover:border-gold">
        {saved ? 'Saved ✓' : 'Save settings'}
      </button>
    </form>
  );
}
