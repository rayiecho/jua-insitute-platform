'use client';

import { useState } from 'react';
import { FAQS } from '@/content/site';

/** Expandable questions (content from the Website Content Brief). */
export function Faq({ items = FAQS, firstOpen = true }: { items?: { q: string; a: string }[]; firstOpen?: boolean }) {
  const [openIndex, setOpenIndex] = useState<number | null>(firstOpen ? 0 : null);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3">
      {items.map((item, i) => {
        const open = openIndex === i;
        return (
          <div key={item.q} className={`rounded-2xl border bg-white transition-colors ${open ? 'border-gold shadow-sm' : 'border-border'}`}>
            <button
              type="button"
              onClick={() => setOpenIndex(open ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
              aria-expanded={open}
            >
              <span className="text-base font-semibold text-ink sm:text-lg">{item.q}</span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg transition-transform ${open ? 'rotate-45 bg-gold text-ink' : 'bg-card text-ink/60'}`}
                aria-hidden
              >
                +
              </span>
            </button>
            {open && <p className="px-5 pb-5 leading-relaxed text-ink/75 sm:px-6">{item.a}</p>}
          </div>
        );
      })}
    </div>
  );
}
