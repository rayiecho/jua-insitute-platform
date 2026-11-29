'use client';

import { useState } from 'react';

/** A key word in lesson text: tap it to see the Swahili word. */
export function GlossWord({ sw, children }: { sw: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="rounded-sm border-b-2 border-dotted border-amber font-semibold text-ink hover:bg-gold/15"
        aria-label={`${typeof children === 'string' ? children : 'word'}: in Swahili, ${sw}`}
      >
        {children}
      </button>
      {open && (
        <span role="tooltip" className="absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-3 py-1.5 text-sm font-semibold text-white shadow-lg">
          <span className="mr-1.5 text-xs font-bold uppercase tracking-wide text-gold">Kiswahili</span>
          {sw}
        </span>
      )}
    </span>
  );
}
