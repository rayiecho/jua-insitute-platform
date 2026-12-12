'use client';

import { useSyncExternalStore, useState } from 'react';

/** Low data mode (set in the app's account menu): true when pictures and videos should wait for a tap. */
export function useLowDataMode() {
  return useSyncExternalStore(
    (cb) => {
      const o = new MutationObserver(cb);
      o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      return () => o.disconnect();
    },
    () => document.documentElement.classList.contains('lowdata'),
    () => false,
  );
}

/** In low data mode, shows a "tap to load" button in place of a picture or video until tapped. */
export function TapToLoad({ label, children }: { label: string; children: React.ReactNode }) {
  const low = useLowDataMode();
  const [shown, setShown] = useState(false);
  if (!low || shown) return <>{children}</>;
  return (
    <button type="button" onClick={() => setShown(true)} className="flex w-full flex-col items-center justify-center gap-1 bg-card px-6 py-8 text-center text-ink/70 hover:bg-gold/10">
      <span aria-hidden className="text-2xl">
        📶
      </span>
      <span className="font-semibold text-ink">Tap to load the {label}</span>
      <span className="text-xs">Low data mode is on</span>
    </button>
  );
}
