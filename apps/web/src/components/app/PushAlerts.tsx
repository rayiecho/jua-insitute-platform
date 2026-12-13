'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { VAPID_PUBLIC_KEY } from '@/lib/pushPublic';

const DISMISS = 'jua-alerts-later';
const toKey = (b64: string) => {
  const t = b64.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0));
};

async function saveSubscription(sub: PushSubscription) {
  const j = sub.toJSON();
  const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: j.endpoint, keys: j.keys }) });
  return r.ok;
}

type State = 'hidden' | 'ask' | 'ios-install' | 'busy' | 'done' | 'blocked';

/**
 * Pop-up notifications on this device: a friendly card that asks once (the browser only lets a page ask
 * after a tap), then keeps the device's subscription up to date with Jua quietly.
 */
export function PushAlerts() {
  const [state, setState] = useState<State>('hidden');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    void (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      const later = Number(localStorage.getItem(DISMISS) ?? 0) > Date.now();
      if (!supported) {
        if (ios && !installed && !later) setState('ios-install'); // iPhone: alerts work once the app is installed
        return;
      }
      if (Notification.permission === 'denied') return;
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return; // the app's service worker runs on elearn.juainstitute.tech
      if (Notification.permission === 'granted') {
        // Already allowed: make sure Jua has this device (subscriptions can change).
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(VAPID_PUBLIC_KEY) }).catch(() => null));
        if (sub && !sessionStorage.getItem('jua-alerts-synced')) {
          if (await saveSubscription(sub).catch(() => false)) sessionStorage.setItem('jua-alerts-synced', '1');
        }
        return;
      }
      if (!later) setState('ask');
    })();
  }, []);

  async function turnOn() {
    setState('busy');
    setMsg('');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'blocked' : 'ask');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(VAPID_PUBLIC_KEY) }));
      if (!(await saveSubscription(sub))) throw new Error('save');
      sessionStorage.setItem('jua-alerts-synced', '1');
      await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'test' }) }).catch(() => undefined);
      setState('done');
    } catch {
      setState('ask');
      setMsg('That did not work this time. Check your connection and try again.');
    }
  }

  const later = () => {
    localStorage.setItem(DISMISS, String(Date.now() + 14 * 86_400_000));
    setState('hidden');
  };

  if (state === 'hidden') return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl border border-gold/60 bg-gold/10 p-5" role="region" aria-label="Alerts on this device">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 20a2 2 0 0 1-3.4 0" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        {state === 'done' ? (
          <>
            <p className="font-semibold text-ink">Alerts are on for this device.</p>
            <p className="text-sm text-ink/65">You will get a pop-up for new lessons, resources and messages, even when Jua is closed.</p>
          </>
        ) : state === 'blocked' ? (
          <>
            <p className="font-semibold text-ink">Alerts are blocked in this browser.</p>
            <p className="text-sm text-ink/65">To turn them on, open your browser&apos;s site settings for Jua and allow notifications.</p>
          </>
        ) : state === 'ios-install' ? (
          <>
            <p className="font-semibold text-ink">Want a pop-up when something new arrives?</p>
            <p className="text-sm text-ink/65">On iPhone, install the Jua app first. Then open it and turn on alerts.</p>
          </>
        ) : (
          <>
            <p className="font-semibold text-ink">Get a pop-up when something new arrives</p>
            <p className="text-sm text-ink/65">New lessons and resources, messages from your facilitator and announcements, like any app on your phone or computer.</p>
            {msg && <p className="mt-1 text-sm font-semibold text-red-700">{msg}</p>}
          </>
        )}
      </div>
      <div className="flex gap-2">
        {state === 'ios-install' && (
          <Link href="/install" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
            Install the app
          </Link>
        )}
        {(state === 'ask' || state === 'busy') && (
          <button type="button" onClick={turnOn} disabled={state === 'busy'} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {state === 'busy' ? 'Turning on…' : 'Turn on alerts'}
          </button>
        )}
        {state !== 'done' && state !== 'busy' && (
          <button type="button" onClick={later} className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink/60 hover:text-ink">
            Not now
          </button>
        )}
        {(state === 'done' || state === 'blocked') && (
          <button type="button" onClick={() => setState('hidden')} className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink/60 hover:text-ink">
            Close
          </button>
        )}
      </div>
    </div>
  );
}
