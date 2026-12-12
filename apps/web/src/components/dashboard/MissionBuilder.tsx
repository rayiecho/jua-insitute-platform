'use client';

import { useEffect, useRef, useState } from 'react';

type Row = { item: string; qty: string; price: string };
type Milestone = { title: string; date: string; done: boolean };
type Mission = {
  problem?: { statement?: string; who?: string; causes?: string[]; effects?: string[] };
  canvas?: Record<string, string>;
  costs?: Row[];
  income?: Row[];
  milestones?: Milestone[];
  prototype?: { what?: string; link?: string; feedback?: string };
  pitch?: string;
};
type Req = { id: string; kind: string; topic: string; message: string; status: string; matched_with: string | null; created_at: string };

const field = 'w-full rounded-xl border-2 border-border bg-white px-3 py-2 text-[0.95rem] text-ink outline-none focus:border-gold';
const STEPS = ['Problem', 'Idea', 'Plan & budget', 'Milestones', 'Prototype', 'Pitch'] as const;
const CANVAS: [string, string][] = [
  ['solution', 'Your idea: what will you do or make?'],
  ['users', 'Who is it for? (the people who will use or buy it)'],
  ['value', 'Why will they want it? (what changes for them)'],
  ['channels', 'How will they hear about it and get it?'],
  ['partners', 'Who can help you? (partners, suppliers, leaders)'],
  ['resources', 'What do you need to start? (skills, tools, money, space)'],
];
const num = (s: string) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
const sum = (rows: Row[] = []) => rows.reduce((t, r) => t + num(r.qty) * num(r.price), 0);
const fmt = (n: number) => Math.round(n).toLocaleString('en-GB');

function Rows({ rows, onChange, label }: { rows: Row[]; onChange: (r: Row[]) => void; label: string }) {
  return (
    <div>
      <div className="grid grid-cols-[1fr_5rem_7rem_6rem_2rem] gap-2 text-xs font-bold uppercase tracking-wide text-ink/50">
        <span>{label}</span>
        <span>How many</span>
        <span>Price each</span>
        <span className="text-right">Total</span>
        <span />
      </div>
      {rows.map((r, i) => (
        <div key={i} className="mt-2 grid grid-cols-[1fr_5rem_7rem_6rem_2rem] items-center gap-2">
          <input value={r.item} onChange={(e) => onChange(rows.map((x, k) => (k === i ? { ...x, item: e.target.value } : x)))} placeholder="e.g. Seedling trays" className={field} />
          <input value={r.qty} onChange={(e) => onChange(rows.map((x, k) => (k === i ? { ...x, qty: e.target.value } : x)))} inputMode="decimal" className={field} />
          <input value={r.price} onChange={(e) => onChange(rows.map((x, k) => (k === i ? { ...x, price: e.target.value } : x)))} inputMode="decimal" className={field} />
          <span className="text-right font-semibold text-ink">{fmt(num(r.qty) * num(r.price))}</span>
          <button type="button" aria-label="Remove row" onClick={() => onChange(rows.filter((_, k) => k !== i))} className="text-ink/40 hover:text-red-700">
            ✕
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, { item: '', qty: '1', price: '' }])} className="mt-2 text-sm font-semibold text-tan">
        + Add a line
      </button>
    </div>
  );
}

function ListEditor({ items, onChange, placeholder }: { items: string[]; onChange: (x: string[]) => void; placeholder: string }) {
  return (
    <div className="space-y-2">
      {items.map((x, i) => (
        <div key={i} className="flex gap-2">
          <input value={x} onChange={(e) => onChange(items.map((y, k) => (k === i ? e.target.value : y)))} placeholder={placeholder} className={field} />
          <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, k) => k !== i))} className="px-2 text-ink/40 hover:text-red-700">
            ✕
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ''])} className="text-sm font-semibold text-tan">
        + Add
      </button>
    </div>
  );
}

/** Mission builder: from the problem to a pitch, saved as you type. */
export function MissionBuilder({ currency }: { currency: string }) {
  const [m, setM] = useState<Mission | null>(null);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<'saved' | 'saving' | 'offline'>('saved');
  const [reqs, setReqs] = useState<Req[]>([]);
  const [ask, setAsk] = useState({ kind: 'mentor', topic: '', message: '' });
  const [askMsg, setAskMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch('/api/mission')
      .then((r) => r.json())
      .then((d) => {
        setM(d.data ?? {});
        setReqs(d.requests ?? []);
      })
      .catch(() => {
        try {
          setM(JSON.parse(localStorage.getItem('jua-mission') ?? '{}'));
        } catch {
          setM({});
        }
      });
  }, []);

  const update = (next: Mission) => {
    setM(next);
    setSaved('saving');
    try {
      localStorage.setItem('jua-mission', JSON.stringify(next));
    } catch {
      /* no storage */
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const res = await fetch('/api/mission', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', data: next }) }).catch(() => null);
      setSaved(res?.ok ? 'saved' : 'offline');
    }, 900);
  };
  if (!m) return <p className="text-ink/60">Loading your mission…</p>;

  const p = m.problem ?? {};
  const costs = sum(m.costs);
  const income = sum(m.income);
  const filled = [p.statement, Object.values(m.canvas ?? {}).some(Boolean), (m.costs ?? []).length, (m.milestones ?? []).length, m.prototype?.what, m.pitch].filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className="flex flex-wrap gap-2">
          {STEPS.map((s, i) => (
            <button key={s} type="button" onClick={() => setStep(i)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${step === i ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
              {i + 1}. {s}
            </button>
          ))}
          <span className={`ml-auto self-center text-xs font-semibold ${saved === 'offline' ? 'text-amber' : 'text-ink/45'}`}>{saved === 'saving' ? 'Saving…' : saved === 'offline' ? 'Saved on this device (offline)' : 'All saved ✓'}</span>
        </div>

        <div className="mt-5 space-y-4 rounded-3xl border border-border bg-white p-5 sm:p-7">
          {step === 0 && (
            <>
              <p className="font-serif text-xl font-semibold text-ink">The problem you want to solve</p>
              <label className="block text-sm font-semibold text-ink">
                The problem, in one or two sentences
                <textarea value={p.statement ?? ''} onChange={(e) => update({ ...m, problem: { ...p, statement: e.target.value } })} rows={3} className={`${field} mt-1`} />
              </label>
              <label className="block text-sm font-semibold text-ink">
                Who has this problem? Where?
                <input value={p.who ?? ''} onChange={(e) => update({ ...m, problem: { ...p, who: e.target.value } })} className={`${field} mt-1`} />
              </label>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-ink">Causes (the roots)</p>
                  <ListEditor items={p.causes ?? ['', '', '']} onChange={(x) => update({ ...m, problem: { ...p, causes: x } })} placeholder="Why does it happen?" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Effects (the branches)</p>
                  <ListEditor items={p.effects ?? ['', '']} onChange={(x) => update({ ...m, problem: { ...p, effects: x } })} placeholder="What does it cause?" />
                </div>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <p className="font-serif text-xl font-semibold text-ink">Your idea on one page</p>
              <div className="grid gap-4 md:grid-cols-2">
                {CANVAS.map(([k, label]) => (
                  <label key={k} className="block text-sm font-semibold text-ink">
                    {label}
                    <textarea value={m.canvas?.[k] ?? ''} onChange={(e) => update({ ...m, canvas: { ...(m.canvas ?? {}), [k]: e.target.value } })} rows={3} className={`${field} mt-1`} />
                  </label>
                ))}
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <p className="font-serif text-xl font-semibold text-ink">A plan with real numbers ({currency})</p>
              <p className="text-sm text-ink/60">Check every price locally: ask a shop, an agent or a supplier. Guesses make weak plans.</p>
              <Rows label="Costs to start" rows={m.costs ?? [{ item: '', qty: '1', price: '' }]} onChange={(r) => update({ ...m, costs: r })} />
              <Rows label="Money coming in (first 3 months)" rows={m.income ?? [{ item: '', qty: '1', price: '' }]} onChange={(r) => update({ ...m, income: r })} />
              <div className="grid grid-cols-3 gap-3 rounded-2xl bg-card p-4 text-center">
                <p>
                  <span className="block text-xs text-ink/55">Costs</span>
                  <b className="font-serif text-xl text-ink">{fmt(costs)}</b>
                </p>
                <p>
                  <span className="block text-xs text-ink/55">Income</span>
                  <b className="font-serif text-xl text-ink">{fmt(income)}</b>
                </p>
                <p>
                  <span className="block text-xs text-ink/55">{income - costs >= 0 ? 'Left over' : 'Short by'}</span>
                  <b className={`font-serif text-xl ${income - costs >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{fmt(Math.abs(income - costs))}</b>
                </p>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <p className="font-serif text-xl font-semibold text-ink">Milestones</p>
              {(m.milestones ?? []).map((ms, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <input type="checkbox" checked={ms.done} onChange={(e) => update({ ...m, milestones: (m.milestones ?? []).map((x, k) => (k === i ? { ...x, done: e.target.checked } : x)) })} className="h-5 w-5 accent-amber" aria-label="Done" />
                  <input value={ms.title} onChange={(e) => update({ ...m, milestones: (m.milestones ?? []).map((x, k) => (k === i ? { ...x, title: e.target.value } : x)) })} placeholder="e.g. Talk to 10 farmers" className={`${field} min-w-[12rem] flex-1 ${ms.done ? 'line-through opacity-60' : ''}`} />
                  <input type="date" value={ms.date} onChange={(e) => update({ ...m, milestones: (m.milestones ?? []).map((x, k) => (k === i ? { ...x, date: e.target.value } : x)) })} className={`${field} w-40`} />
                  <button type="button" aria-label="Remove" onClick={() => update({ ...m, milestones: (m.milestones ?? []).filter((_, k) => k !== i) })} className="text-ink/40 hover:text-red-700">
                    ✕
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => update({ ...m, milestones: [...(m.milestones ?? []), { title: '', date: '', done: false }] })} className="text-sm font-semibold text-tan">
                + Add a milestone
              </button>
            </>
          )}
          {step === 4 && (
            <>
              <p className="font-serif text-xl font-semibold text-ink">Your prototype</p>
              <label className="block text-sm font-semibold text-ink">
                What did you make or test? (a first small version)
                <textarea value={m.prototype?.what ?? ''} onChange={(e) => update({ ...m, prototype: { ...(m.prototype ?? {}), what: e.target.value } })} rows={4} className={`${field} mt-1`} />
              </label>
              <label className="block text-sm font-semibold text-ink">
                A link to it (a website, a video, a form, photos)
                <input value={m.prototype?.link ?? ''} onChange={(e) => update({ ...m, prototype: { ...(m.prototype ?? {}), link: e.target.value } })} placeholder="https://" className={`${field} mt-1`} />
              </label>
              <label className="block text-sm font-semibold text-ink">
                What did people say? What will you change?
                <textarea value={m.prototype?.feedback ?? ''} onChange={(e) => update({ ...m, prototype: { ...(m.prototype ?? {}), feedback: e.target.value } })} rows={4} className={`${field} mt-1`} />
              </label>
            </>
          )}
          {step === 5 && (
            <>
              <p className="font-serif text-xl font-semibold text-ink">Your pitch</p>
              <p className="text-sm text-ink/60">One paragraph a funder or a university could read: the problem, your idea, your proof, what you need next. In your own words.</p>
              <textarea value={m.pitch ?? ''} onChange={(e) => update({ ...m, pitch: e.target.value })} rows={8} className={field} />
              <p className="text-xs text-ink/50">{(m.pitch?.match(/\S+/g) ?? []).length} words · it goes into your portfolio</p>
            </>
          )}
          <div className="flex justify-between pt-2">
            <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink disabled:opacity-30">
              ← Back
            </button>
            {step < STEPS.length - 1 && (
              <button type="button" onClick={() => setStep(step + 1)} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">
                Next: {STEPS[step + 1]} →
              </button>
            )}
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-ink p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Your mission</p>
          <p className="mt-1 font-serif text-2xl font-semibold">{filled} of 6 parts started</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-gold" style={{ width: `${(filled / 6) * 100}%` }} />
          </div>
        </div>
        <div className="rounded-3xl border border-border bg-white p-5">
          <p className="font-semibold text-ink">Ask a mentor or coach</p>
          <p className="mt-1 text-sm text-ink/60">We connect you with someone experienced from our pool.</p>
          <div className="mt-3 space-y-2">
            <select value={ask.kind} onChange={(e) => setAsk({ ...ask, kind: e.target.value })} className={field} aria-label="Mentor or coach">
              <option value="mentor">A mentor (your field, your direction)</option>
              <option value="coach">A coach (one skill: pitching, budgets, websites…)</option>
            </select>
            <input value={ask.topic} onChange={(e) => setAsk({ ...ask, topic: e.target.value })} placeholder="Topic, e.g. Farming business" className={field} />
            <textarea value={ask.message} onChange={(e) => setAsk({ ...ask, message: e.target.value })} rows={4} placeholder="What do you need help with?" className={field} />
            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/mission', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'request', ...ask }) }).catch(() => null);
                const d = res ? await res.json().catch(() => ({})) : { error: 'Check your internet.' };
                setAskMsg({ t: d.message ?? d.error, ok: !!res?.ok });
                if (res?.ok) {
                  setReqs([{ id: String(Date.now()), ...ask, status: 'open', matched_with: null, created_at: new Date().toISOString() }, ...reqs]);
                  setAsk({ kind: ask.kind, topic: '', message: '' });
                }
              }}
              className="w-full rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink"
            >
              Send my request
            </button>
            {askMsg && <p className={`text-sm ${askMsg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{askMsg.t}</p>}
          </div>
          {reqs.length > 0 && (
            <ul className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
              {reqs.map((r) => (
                <li key={r.id}>
                  <b className="text-ink">{r.topic}</b> <span className="text-ink/55">({r.kind})</span>
                  <span className="block text-xs text-ink/55">{r.status === 'matched' ? `Connected with ${r.matched_with ?? 'a mentor'}` : r.status === 'closed' ? 'Closed' : 'Waiting to be matched'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
