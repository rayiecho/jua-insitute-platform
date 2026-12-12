'use client';

import { useState } from 'react';
import type { PortfolioRow } from '@/lib/portfolio';

type Auto = { programmes: { title: string; pct: number; certificateId: string | null }[]; mission: { problem: string; pitch: string; prototype: string; link: string } };
const input = 'w-full rounded-xl border-2 border-border bg-white px-4 py-2.5 outline-none focus:border-gold';

/** Edit the portfolio a learner graduates with; publish it to share one link with employers and partners. */
export function PortfolioEditor({ start, auto, origin }: { start: PortfolioRow; auto: Auto; origin: string }) {
  const [p, setP] = useState<PortfolioRow>({ ...start, headline: start.headline ?? '', about: start.about ?? '', links: start.links ?? [], items: start.items ?? [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const set = (o: Partial<PortfolioRow>) => setP((x) => ({ ...x, ...o }));

  async function save(published = p.published) {
    setBusy(true);
    setMsg('');
    const r = await fetch('/api/portfolio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...p, published }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setMsg(j.error ?? 'You are offline. Try again when you are connected.');
    set({ published, slug: j.slug });
    setMsg(j.message);
  }

  const addMission = () =>
    set({ items: [...p.items, { title: 'My mission', text: [auto.mission.problem && `The problem: ${auto.mission.problem}`, auto.mission.prototype && `What I built: ${auto.mission.prototype}`, auto.mission.pitch].filter(Boolean).join('\n\n'), url: auto.mission.link }] });
  const hasMission = auto.mission.problem || auto.mission.pitch || auto.mission.prototype;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">About you</h2>
          <label className="mt-4 block text-sm font-semibold text-ink">
            Headline
            <input className={`${input} mt-1 font-normal`} value={p.headline ?? ''} maxLength={160} onChange={(e) => set({ headline: e.target.value })} placeholder="For example: Digital marketer helping small shops in Nakuru sell online" />
          </label>
          <label className="mt-4 block text-sm font-semibold text-ink">
            About me
            <textarea className={`${input} mt-1 min-h-32 font-normal`} value={p.about ?? ''} maxLength={2000} onChange={(e) => set({ about: e.target.value })} placeholder="Who you are, what you can do, and the change you want to make." />
          </label>
        </section>

        <section className="rounded-3xl border border-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-ink">My work</h2>
            <div className="flex gap-2">
              {hasMission && (
                <button type="button" onClick={addMission} className="rounded-full bg-gold/20 px-4 py-2 text-sm font-semibold text-ink">
                  + Add my mission
                </button>
              )}
              <button type="button" onClick={() => set({ items: [...p.items, { title: '', text: '', url: '' }] })} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                + Add work
              </button>
            </div>
          </div>
          {!p.items.length && <p className="mt-3 text-sm text-ink/60">Add the projects you are proud of: your capstones, your mission, things you made for real people.</p>}
          <div className="mt-4 space-y-4">
            {p.items.map((it, i) => (
              <div key={i} className="rounded-2xl bg-card p-4">
                <div className="flex gap-2">
                  <input className={input} value={it.title} placeholder="Title" maxLength={120} onChange={(e) => set({ items: p.items.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                  <button type="button" aria-label="Move up" disabled={!i} onClick={() => set({ items: p.items.map((x, j, a) => (j === i - 1 ? a[i] : j === i ? a[i - 1] : x)) })} className="rounded-xl px-3 text-ink/60 disabled:opacity-30">
                    ↑
                  </button>
                  <button type="button" aria-label="Remove" onClick={() => set({ items: p.items.filter((_, j) => j !== i) })} className="rounded-xl px-3 text-ink/60 hover:text-red-700">
                    ✕
                  </button>
                </div>
                <textarea className={`${input} mt-2 min-h-24`} value={it.text} placeholder="What it is, who it is for, what you did and what happened." maxLength={1500} onChange={(e) => set({ items: p.items.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                <input className={`${input} mt-2`} value={it.url} placeholder="Link (https://…), optional" onChange={(e) => set({ items: p.items.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink">Links</h2>
            <button type="button" onClick={() => set({ links: [...p.links, { label: '', url: '' }] })} className="rounded-full bg-card px-4 py-2 text-sm font-semibold text-ink ring-1 ring-border">
              + Add link
            </button>
          </div>
          <p className="mt-1 text-sm text-ink/60">LinkedIn, your website, your shop page, GitHub.</p>
          <div className="mt-3 space-y-2">
            {p.links.map((l, i) => (
              <div key={i} className="flex gap-2">
                <input className={`${input} w-40`} value={l.label} placeholder="LinkedIn" onChange={(e) => set({ links: p.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <input className={input} value={l.url} placeholder="https://…" onChange={(e) => set({ links: p.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                <button type="button" aria-label="Remove link" onClick={() => set({ links: p.links.filter((_, j) => j !== i) })} className="px-2 text-ink/60">
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-3xl bg-ink p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{p.published ? 'Published' : 'Private'}</p>
          <p className="mt-1 text-sm text-white/75">{p.published ? 'Anyone with the link can see it.' : 'Only you can see it until you publish.'}</p>
          {p.published && p.slug && (
            <a href={`${origin}/p/${p.slug}`} target="_blank" rel="noreferrer" className="mt-2 block break-all text-sm font-semibold text-gold underline">
              {origin.replace(/^https?:\/\//, '')}/p/{p.slug}
            </a>
          )}
          <div className="mt-4 grid gap-2">
            <button type="button" disabled={busy} onClick={() => save()} className="rounded-full bg-gold px-5 py-2.5 font-semibold text-ink disabled:opacity-50">
              {busy ? 'Saving…' : 'Save'}
            </button>
            <button type="button" disabled={busy} onClick={() => save(!p.published)} className="rounded-full bg-white/10 px-5 py-2.5 font-semibold text-white disabled:opacity-50">
              {p.published ? 'Make private' : 'Save and publish'}
            </button>
          </div>
          {msg && <p className="mt-3 text-sm text-white/80" role="status">{msg}</p>}
        </div>
        <div className="rounded-3xl border border-border bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Added for you</p>
          <p className="mt-1 text-sm text-ink/60">Your programmes and certificates show on your portfolio by themselves.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {auto.programmes.map((r) => (
              <li key={r.title} className="flex justify-between gap-2">
                <span className="text-ink">{r.title}</span>
                <span className="shrink-0 text-ink/55">{r.certificateId ? 'Certificate ✓' : `${r.pct}%`}</span>
              </li>
            ))}
            {!auto.programmes.length && <li className="text-ink/50">Nothing yet.</li>}
          </ul>
        </div>
      </aside>
    </div>
  );
}
