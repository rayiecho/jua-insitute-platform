'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

type Mode = 'learning' | 'staff';
const saved = (): Mode => (typeof document !== 'undefined' && /(?:^|; )jua_mode=learning/.test(document.cookie) ? 'learning' : 'staff');
function save(m: Mode) {
  document.cookie = `jua_mode=${m}; path=/; max-age=31536000; SameSite=Lax`;
}

/**
 * Staff only: switch between learning (seen exactly as a learner) and the staff area, in the same tab.
 * Lessons open in whichever one was used last. Shown only after the browser knows this is staff.
 */
export function ModeToggle({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const path = usePathname();
  const mode: Mode = path.startsWith('/admin') ? 'staff' : path.startsWith('/dashboard') ? 'learning' : saved();
  // Being in one of the two areas is choosing it, so a lesson opened from there stays there.
  useEffect(() => {
    if (/^\/(admin|dashboard)/.test(path)) save(mode);
  }, [path, mode]);
  const go = (m: Mode) => {
    save(m);
    // A full load, so nothing from the other area stays on screen.
    window.location.assign(m === 'staff' ? '/admin' : '/dashboard');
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
