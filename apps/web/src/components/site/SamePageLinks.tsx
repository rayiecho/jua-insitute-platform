'use client';

import { useEffect } from 'react';

/**
 * On a long page (the apply page): any link to a section of this same page (#apply, #fees, or
 * /apply#apply from the menu) always scrolls there, even when the address already ends in that
 * #section. Next.js links do nothing in that case, so learners clicking "Start your application"
 * twice stayed where they were.
 */
export function SamePageLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest('a');
      if (!a || a.target === '_blank') return;
      const url = new URL(a.href, window.location.href);
      if (url.pathname !== window.location.pathname || !url.hash) return;
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.location.hash !== url.hash) history.replaceState(history.state, '', url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
