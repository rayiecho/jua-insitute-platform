'use client';

import { useEffect, useState } from 'react';
import { useInstall } from '@/components/app/AppRuntime';
import { InstallButton } from '@/components/app/InstallApp';
import { PushAlerts } from '@/components/app/PushAlerts';

const DONE = 'jua-welcome-setup';

/**
 * First sign-in: a short "set up your learning app" window with two steps, install the app and turn on
 * alerts. Shown once; afterwards the alerts card on Today keeps asking weekly until alerts are on.
 */
export function WelcomeSetup() {
  const [open, setOpen] = useState(false);
  const { device } = useInstall();
  useEffect(() => {
    void Promise.resolve().then(() => {
      if (!localStorage.getItem(DONE)) setOpen(true);
    });
  }, []);
  if (!open) return null;
  const close = () => {
    localStorage.setItem(DONE, String(Date.now()));
    setOpen(false);
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="welcome-setup-title">
      <div className="w-full max-w-lg rounded-[2rem] bg-white p-6 shadow-2xl sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-tan">Welcome to Jua</p>
        <h2 id="welcome-setup-title" className="mt-1 font-serif text-2xl font-semibold text-ink">
          Two quick steps to set up your learning app
        </h2>
        <ol className="mt-6 space-y-4">
          <li className="rounded-2xl bg-card p-4">
            <p className="font-semibold text-ink">
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gold text-sm">1</span>
              Install the Jua app
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 text-sm text-ink/70">{device === 'installed' ? '✓ The app is installed.' : 'One tap puts Jua on your home screen, and the lessons you open keep working offline.'}</p>
              <InstallButton />
            </div>
          </li>
          <li className="rounded-2xl bg-card p-4">
            <p className="font-semibold text-ink">
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gold text-sm">2</span>
              Turn on alerts
            </p>
            <div className="mt-2">
              <PushAlerts variant="step" />
            </div>
          </li>
        </ol>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={close} className="rounded-full bg-gold px-6 py-2.5 font-semibold text-ink">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
