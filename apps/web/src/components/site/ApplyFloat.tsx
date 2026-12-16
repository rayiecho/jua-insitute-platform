'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { COHORT, programmeOpen } from '@/content/programme';

/** Pages where the floating button would get in the way (the application itself, sign-in, documents). */
const HIDE = ['/apply', '/login', '/auth', '/p/', '/certificate', '/verify'];

/**
 * "Apply for Cohort 1 2027": slides in once the visitor scrolls a little on any public page, and stays in
 * view while they read. Hidden on the application pages and when applications are closed.
 */
export function ApplyFloat() {
  const path = usePathname() ?? '/';
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const on = () => setShown(window.scrollY > 280);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  if (!programmeOpen() || HIDE.some((h) => path === h || path.startsWith(h.endsWith('/') ? h : `${h}/`))) return null;
  return (
    <div className={`pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-start px-5 sm:justify-center transition-all duration-300 print:hidden ${shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`} aria-hidden={!shown}>
      <Link
        href="/apply#apply"
        tabIndex={shown ? 0 : -1}
        className="pointer-events-auto flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-ink shadow-2xl ring-4 ring-gold/25 transition hover:scale-[1.03] hover:bg-amber hover:text-white"
      >
        Apply for {COHORT.name} 2027
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
