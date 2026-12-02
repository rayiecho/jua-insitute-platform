'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const PAGE_SIZES = [10, 20, 50, 100];

/** "Showing 1–20 of 241 · Show [20] · Prev · Page 1 of 13 · Next". */
export function PagerBar({ page, size, total, onPage, onSize, noun = 'items', boxed = false }: { page: number; size: number; total: number; onPage: (p: number) => void; onSize: (s: number) => void; noun?: string; boxed?: boolean }) {
  if (total <= PAGE_SIZES[0]) return null;
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(total, page * size);
  const btn = 'rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-ink hover:border-gold disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-border';
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-border bg-card/60 px-5 py-3 text-sm text-ink/70 ${boxed ? 'mt-4 rounded-2xl border' : 'border-t'}`}>
      <span className="min-w-0 flex-1">
        Showing <b className="text-ink">{from}–{to}</b> of <b className="text-ink">{total}</b> {noun}
      </span>
      <label className="flex items-center gap-2">
        Show
        <select value={size} onChange={(e) => onSize(Number(e.target.value))} className="rounded-lg border border-border bg-white px-2 py-1.5 font-semibold text-ink outline-none focus:border-gold">
          {PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <span className="flex items-center gap-2">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← Prev
        </button>
        <span className="whitespace-nowrap px-1">
          Page <b className="text-ink">{page}</b> of {pages}
        </span>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next →
        </button>
      </span>
    </div>
  );
}

/** Paging for a list held in the browser. The page resets when the list changes (a new tab or filter). */
export function usePaged<T>(items: T[], resetKey: string = '', initialSize = 20) {
  const [size, setSize] = useState(initialSize);
  const [state, setState] = useState({ page: 1, key: resetKey });
  if (state.key !== resetKey) setState({ page: 1, key: resetKey });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(state.key === resetKey ? state.page : 1, pages);
  return {
    items: items.slice((page - 1) * size, page * size),
    bar: { page, size, total: items.length, onPage: (p: number) => setState({ page: p, key: resetKey }), onSize: (s: number) => (setSize(s), setState({ page: 1, key: resetKey })) },
  };
}

/** Paging kept in the address (?page=2&size=50), for lists cut on the server. `prefix` lets one page hold several. */
export function UrlPager({ page, size, total, prefix = '', noun, boxed }: { page: number; size: number; total: number; prefix?: string; noun?: string; boxed?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const go = (p: number, s: number) => {
    const q = new URLSearchParams(params.toString());
    q.set(`${prefix}page`, String(p));
    q.set(`${prefix}size`, String(s));
    router.push(`${path}?${q.toString()}`, { scroll: false });
  };
  return <PagerBar page={page} size={size} total={total} noun={noun} boxed={boxed} onPage={(p) => go(p, size)} onSize={(s) => go(1, s)} />;
}
