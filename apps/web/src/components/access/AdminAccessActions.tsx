'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';

/** Staff controls for access and Jua Foundation Scholarships (all post to /api/admin/access). */
const call = async (body: Record<string, unknown>) => {
  const res = await fetch('/api/admin/access', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = res ? await res.json().catch(() => ({})) : { error: 'No connection.' };
  return { ok: !!res?.ok, message: (d as { message?: string }).message, error: (d as { error?: string }).error };
};
const input = 'w-full rounded-xl border border-border px-3 py-2 text-sm';
const btn = 'rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50';

function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const run = async (body: Record<string, unknown>) => {
    setBusy(true);
    const r = await call(body);
    setBusy(false);
    setMsg({ t: r.message ?? r.error ?? (r.ok ? 'Done.' : 'Something went wrong.'), ok: r.ok });
    if (r.ok) router.refresh();
    return r.ok;
  };
  const note = msg ? <p className={`text-sm ${msg.ok ? 'text-emerald-800' : 'text-red-700'}`}>{msg.t}</p> : null;
  return { busy, run, note };
}

/** One button, one action. */
export function Act({ body, label, tone = 'light', confirm }: { body: Record<string, unknown>; label: string; tone?: 'dark' | 'light' | 'gold' | 'red'; confirm?: string }) {
  const { busy, run, note } = useAct();
  const cls = tone === 'dark' ? 'bg-ink text-white' : tone === 'gold' ? 'bg-gold text-ink' : tone === 'red' ? 'bg-red-50 text-red-800' : 'border border-border bg-white text-ink';
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" disabled={busy} onClick={() => (!confirm || window.confirm(confirm)) && run(body)} className={`${btn} ${cls}`}>
        {busy ? '…' : label}
      </button>
      {note}
    </span>
  );
}

/** Award (with a tier, suggested one first) or decline, with a private note. */
export function ReviewPanel({ id, suggested, requested, note: initialNote, fullLeft, partialLeft }: { id: string; suggested: string | null; requested: string | null; note: string; fullLeft: number; partialLeft: number }) {
  const { busy, run, note } = useAct();
  const [tier, setTier] = useState(suggested ?? requested ?? 'p50');
  const [text, setText] = useState(initialNote);
  const names: Record<string, string> = { full: 'Full Scholarship', p80: 'Partial Scholarship, 80%', p50: 'Partial Scholarship, 50%' };
  return (
    <div className="space-y-3">
      <div className="grid gap-2">
        {(['full', 'p80', 'p50'] as const).map((t) => {
          const left = t === 'full' ? fullLeft : partialLeft;
          return (
            <label key={t} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm ${tier === t ? 'border-gold bg-gold/15' : 'border-border'} ${left <= 0 ? 'opacity-50' : ''}`}>
              <input type="radio" checked={tier === t} onChange={() => setTier(t)} disabled={left <= 0} />
              <span className="flex-1 font-semibold">{names[t]}</span>
              <span className="text-xs text-ink/60">
                {t === suggested ? 'Suggested · ' : ''}
                {t === requested ? 'Asked for · ' : ''}
                {left} left
              </span>
            </label>
          );
        })}
      </div>
      <label className="block text-sm font-semibold">
        Private note (only staff see it)
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className={`${input} mt-1`} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => run({ action: 'decide', id, decision: 'award', tier, note: text })} className={`${btn} bg-ink text-white`}>
          Award {names[tier]}
        </button>
        <button type="button" disabled={busy} onClick={() => window.confirm('Decline this application? The learner gets a kind message with the payment options.') && run({ action: 'decide', id, decision: 'decline', note: text })} className={`${btn} border border-border bg-white`}>
          Decline
        </button>
        <button type="button" disabled={busy} onClick={() => run({ action: 'note', id, note: text })} className={`${btn} border border-border bg-white`}>
          Save note
        </button>
      </div>
      {note}
    </div>
  );
}

/** Confirm a manual M-Pesa / MoMo payment (amount editable), or reject it. */
export function ConfirmPayment({ id, amount, currency }: { id: string; amount: number; currency: string }) {
  const { busy, run, note } = useAct();
  const [a, setA] = useState(String(amount));
  const [why, setWhy] = useState('');
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input value={a} onChange={(e) => setA(e.target.value)} className="w-28 rounded-lg border border-border px-2 py-1.5 text-sm" inputMode="decimal" aria-label="Amount received" />
      <span className="text-sm text-ink/60">{currency}</span>
      <button type="button" disabled={busy} onClick={() => run({ action: 'manual_confirm', id, amount: Number(a) })} className={`${btn} bg-ink text-white`}>
        Confirm
      </button>
      <input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Reason if rejecting" className="w-44 rounded-lg border border-border px-2 py-1.5 text-sm" />
      <button type="button" disabled={busy} onClick={() => run({ action: 'manual_reject', id, note: why })} className={`${btn} bg-red-50 text-red-800`}>
        Reject
      </button>
      {note}
    </div>
  );
}

type Field = { key: string; label: string; kind: 'number' | 'bool' | 'text'; hint?: string; step?: string };

/** The access settings (section 1 of the brief), payment numbers, and instalment blocks per course. */
export function SettingsForm({ values, fields, courses }: { values: Record<string, unknown>; fields: { title: string; rows: Field[] }[]; courses: { slug: string; title: string; weeks: number }[] }) {
  const { busy, run, note } = useAct();
  const [v, setV] = useState<Record<string, unknown>>(values);
  const blocks = (v.instalment_blocks ?? {}) as Record<string, number[]>;
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        run({ action: 'settings', values: v });
      }}
    >
      {fields.map((g) => (
        <fieldset key={g.title} className="rounded-2xl border border-border bg-white p-5">
          <legend className="px-1 font-semibold text-ink">{g.title}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {g.rows.map((f) => (
              <label key={f.key} className="text-sm font-semibold text-ink">
                {f.kind === 'bool' ? (
                  <span className="flex items-center gap-2">
                    <input type="checkbox" checked={!!v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.checked })} className="h-4 w-4" />
                    {f.label}
                  </span>
                ) : (
                  <>
                    {f.label}
                    <input value={String(v[f.key] ?? '')} onChange={(e) => setV({ ...v, [f.key]: f.kind === 'number' ? e.target.value : e.target.value })} inputMode={f.kind === 'number' ? 'decimal' : undefined} className={`${input} mt-1 font-normal`} />
                  </>
                )}
                {f.hint && <span className="mt-0.5 block text-xs font-normal text-ink/55">{f.hint}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="rounded-2xl border border-border bg-white p-5">
        <legend className="px-1 font-semibold text-ink">Instalment parts per course</legend>
        <p className="mb-3 text-sm text-ink/60">The last week of part 1 and part 2 (part 3 runs to the end and includes the certificate). Leave empty to split the paid weeks evenly.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {courses.map((c) => (
            <label key={c.slug} className="text-sm font-semibold text-ink">
              {c.title} <span className="font-normal text-ink/55">({c.weeks} weeks)</span>
              <input
                defaultValue={(blocks[c.slug] ?? []).join(', ')}
                placeholder="e.g. 4, 6"
                onChange={(e) => setV({ ...v, instalment_blocks: { ...blocks, [c.slug]: e.target.value.split(/[,\s]+/).map(Number).filter((n) => n > 0) } })}
                className={`${input} mt-1 font-normal`}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className={`${btn} bg-ink px-6 py-2.5 text-white`}>
          Save settings
        </button>
        {note}
      </div>
    </form>
  );
}

/** A small form posting named fields. */
export function MiniForm({ action, fields, submit, extra, children }: { action: string; fields: { name: string; label: string; type?: string; value?: string; placeholder?: string; options?: string[] }[]; submit: string; extra?: Record<string, unknown>; children?: ReactNode }) {
  const { busy, run, note } = useAct();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget).entries());
        if (await run({ action, ...extra, ...data })) (e.target as HTMLFormElement).reset();
      }}
    >
      {children}
      {fields.map((f) => (
        <label key={f.name} className="text-sm font-semibold text-ink">
          {f.label}
          {f.options ? (
            <select name={f.name} defaultValue={f.value} className={`${input} mt-1 font-normal`}>
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <input name={f.name} type={f.type ?? 'text'} defaultValue={f.value} placeholder={f.placeholder} className={`${input} mt-1 font-normal`} />
          )}
        </label>
      ))}
      <div className="flex items-end gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={`${btn} bg-ink text-white`}>
          {submit}
        </button>
        {note}
      </div>
    </form>
  );
}
