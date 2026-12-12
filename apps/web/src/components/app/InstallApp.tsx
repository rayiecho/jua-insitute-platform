'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useInstall } from './AppRuntime';

const btn = 'inline-flex items-center justify-center gap-2 rounded-full bg-gold px-7 py-3.5 text-base font-semibold text-ink shadow-sm hover:bg-amber hover:text-white disabled:opacity-50';

function Steps({ items }: { items: [string, string][] }) {
  return (
    <ol className="space-y-3">
      {items.map(([icon, text], i) => (
        <li key={text} className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-border">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-gold">{i + 1}</span>
          <span className="pt-1 text-ink">
            {text} <span aria-hidden className="ml-1 text-xl">{icon}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The install area on /install: one tap where the browser allows it, clear steps everywhere else. */
export function InstallPanel() {
  const { canPrompt, device, install } = useInstall();
  const [done, setDone] = useState(false);

  if (device === 'installed' || done)
    return (
      <div className="rounded-3xl bg-emerald-50 p-6 text-emerald-950">
        <p className="font-serif text-2xl font-semibold">Jua is installed ✓</p>
        <p className="mt-2">Open it from your home screen or apps list: look for the gold sun on a dark square.</p>
        <Link href="/dashboard" className={`${btn} mt-5`}>
          Open my learning
        </Link>
      </div>
    );

  return (
    <div className="space-y-5">
      {canPrompt && (
        <button
          type="button"
          onClick={async () => {
            if (await install()) setDone(true);
          }}
          className={`${btn} w-full py-4 text-lg sm:w-auto`}
        >
          ⬇ Install Jua: one tap
        </button>
      )}
      {device === 'ios' && (
        <Steps
          items={[
            ['⎋', 'Tap the Share button at the bottom of Safari (a square with an arrow pointing up).'],
            ['➕', 'Scroll down and tap “Add to Home Screen”.'],
            ['✓', 'Tap “Add”. Jua is now on your home screen.'],
          ]}
        />
      )}
      {device === 'ios-other' && <p className="rounded-2xl bg-amber/10 p-4 text-ink">On iPhone and iPad, open this page in <b>Safari</b> to install Jua: copy the link, open Safari, paste it, then follow the steps there.</p>}
      {device === 'android' && !canPrompt && (
        <Steps
          items={[
            ['⋮', 'Tap the menu (three dots) at the top right of Chrome.'],
            ['📲', 'Tap “Install app” or “Add to Home screen”.'],
            ['✓', 'Tap “Install”. Jua is now with your other apps.'],
          ]}
        />
      )}
      {device === 'desktop' && !canPrompt && (
        <Steps
          items={[
            ['⊕', 'In Chrome or Edge, click the install icon at the right end of the address bar.'],
            ['✓', 'Click “Install”. Jua opens in its own window, and you find it with your other apps.'],
          ]}
        />
      )}
      {device === 'unsupported' && <p className="rounded-2xl bg-amber/10 p-4 text-ink">This browser can&apos;t install apps. Open this page in <b>Chrome</b> or <b>Edge</b> (or Safari on iPhone) to install Jua, or just bookmark it.</p>}
      <p className="text-sm text-ink/60">Small: under 2 MB to install, no app store needed. Lessons you open keep working without internet.</p>
    </div>
  );
}

/** A small "Install app" button for the app's header; hidden once installed. */
export function InstallButton({ className = '' }: { className?: string }) {
  const { canPrompt, device, install } = useInstall();
  if (device === 'installed') return null;
  return canPrompt ? (
    <button type="button" onClick={() => void install()} className={`inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-sm font-semibold text-ink hover:bg-amber hover:text-white ${className}`}>
      ⬇ Install app
    </button>
  ) : (
    <Link href="/install" className={`inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3.5 py-1.5 text-sm font-semibold text-ink hover:bg-gold ${className}`}>
      ⬇ Get the app
    </Link>
  );
}
