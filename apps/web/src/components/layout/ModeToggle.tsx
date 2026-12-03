'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type Mode = 'learning' | 'staff';
const saved = (): Mode => (typeof document !== 'undefined' && /(?:^|; )jua_mode=learning/.test(document.cookie) ? 'learning' : 'staff');
function save(m: Mode) {
  document.cookie = `jua_mode=${m}; path=/; max-age=31536000; SameSite=Lax`;
}

/**
 * Staff only: switch between learning (seen exactly as a learner) and the staff area, in the same tab.
 * On a lesson it changes the view in place. Shown only after the browser knows this is staff.
 */
export function ModeToggle({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const path = usePathname();
  const router = useRouter();
  const [chosen, setChosen] = useState<Mode>(saved);
  const mode: Mode = path.startsWith('/admin') ? 'staff' : path.startsWith('/dashboard') ? 'learning' : chosen;
  const go = (m: Mode) => {
    save(m);
    setChosen(m);
    if (path.startsWith('/learn/')) router.refresh();
    else router.push(m === 'staff' ? '/admin' : '/dashboard');
  };
  return (
    <div role="group" aria-label="View as" className={`inline-flex rounded-full p-1 text-sm font-semibold ${dark ? 'bg-white/10' : 'bg-ink'} ${className}`}>
      {(['learning', 'staff'] as const).map((m) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => go(m)} className={`flex-1 whitespace-nowrap rounded-full px-3 py-1.5 ${mode === m ? 'bg-gold text-ink' : 'text-white/75 hover:text-white'}`}>
          {m === 'learning' ? 'My learning' : 'Staff area'}
        </button>
      ))}
    </div>
  );
}
