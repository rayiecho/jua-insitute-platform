'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { saveForOffline } from '@/components/app/AppRuntime';

const SEEN = 'jua-offline-saved';

/**
 * Saves the learning app for offline use without the learner doing anything: when online, the pages
 * this page links to (every tab, and the lessons shown) are kept on the device, a few seconds after
 * it opens. Once a day per page; skipped on "data saver" and very slow connections.
 */
export function OfflineSaver() {
  const path = usePathname();
  useEffect(() => {
    const host = window.location.hostname;
    if (!(host.startsWith('elearn.') || host === 'localhost') || !navigator.onLine || !navigator.serviceWorker?.controller) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? '')) return;
    const t = setTimeout(() => {
      let seen: Record<string, number> = {};
      try {
        seen = JSON.parse(localStorage.getItem(SEEN) ?? '{}');
      } catch {
        seen = {};
      }
      const day = Date.now() - 86_400_000;
      const urls = [...new Set([...document.querySelectorAll<HTMLAnchorElement>('a[href^="/dashboard"], a[href^="/learn/"]')].map((a) => a.getAttribute('href')!.split('#')[0]))]
        .filter((u) => u && u !== path && !(seen[u] > day))
        .slice(0, 40);
      if (!urls.length) return;
      void saveForOffline(urls).then(() => {
        const now = Date.now();
        for (const u of urls) seen[u] = now;
        try {
          localStorage.setItem(SEEN, JSON.stringify(Object.fromEntries(Object.entries(seen).filter(([, v]) => v > day))));
        } catch {
          /* no storage */
        }
      });
    }, 5000);
    return () => clearTimeout(t);
  }, [path]);
  return null;
}
