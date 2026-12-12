'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * The installable, offline Jua learning app (elearn.juainstitute.tech): registers the service worker
 * (public/sw.js), keeps the browser's "Install" offer for our own Install buttons, shows when the
 * learner is offline, and sends progress saved offline once they are back online.
 */

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    notify();
  });
}

export type Device = 'installed' | 'ios' | 'ios-other' | 'android' | 'desktop' | 'unsupported';

function detect(): Device {
  if (typeof window === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone || installed) return 'installed';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS/i.test(ua) ? 'ios-other' : 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Firefox\//i.test(ua) && !deferred) return 'unsupported';
  return 'desktop';
}

/** Can we show the one-tap install, and on which kind of device are we? */
export function useInstall() {
  const canPrompt = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => !!deferred,
    () => false,
  );
  const [device, setDevice] = useState<Device>('desktop');
  useEffect(() => {
    const update = () => setDevice(detect());
    update();
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);
  const install = async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    notify();
    return outcome === 'accepted';
  };
  return { canPrompt, device, install };
}

/** Forget everything kept on this device (pages, queued progress): on sign-out, for shared hub computers. */
export async function clearOfflineData() {
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: 'clear' });
    for (const k of await caches.keys()) if (k.includes('-pages')) await caches.delete(k);
  } catch {
    /* nothing kept */
  }
}

/** Keep these pages (a lesson and its files) on the device now. */
export function saveForOffline(urls: string[]) {
  return new Promise<{ saved: number; total: number }>((resolve) => {
    const sw = navigator.serviceWorker?.controller;
    if (!sw) return resolve({ saved: 0, total: urls.length });
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== 'jua-saved') return;
      navigator.serviceWorker.removeEventListener('message', onMsg);
      resolve(e.data);
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    sw.postMessage({ type: 'save', urls });
    setTimeout(() => resolve({ saved: 0, total: urls.length }), 60_000);
  });
}

export function AppRuntime() {
  const [online, setOnline] = useState(true);
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    // The learning app only (and local development): the public website stays a normal website.
    const host = window.location.hostname;
    const app = host.startsWith('elearn.') || host === 'localhost' || host === '127.0.0.1';
    if (app && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'jua-outbox') setWaiting(e.data.left ?? 0);
    };
    navigator.serviceWorker?.addEventListener('message', onMsg);
    const up = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) navigator.serviceWorker?.controller?.postMessage({ type: 'replay' });
    };
    up();
    window.addEventListener('online', up);
    window.addEventListener('offline', up);
    return () => {
      navigator.serviceWorker?.removeEventListener('message', onMsg);
      window.removeEventListener('online', up);
      window.removeEventListener('offline', up);
    };
  }, []);
  if (online && !waiting) return null;
  return (
    <div role="status" className={`fixed inset-x-0 bottom-20 z-[60] mx-auto w-fit max-w-[92vw] rounded-full px-4 py-2 text-center text-sm font-semibold shadow-lg md:bottom-5 ${online ? 'bg-emerald-600 text-white' : 'bg-ink text-white'}`}>
      {online ? `Back online: sending ${waiting} saved update${waiting === 1 ? '' : 's'}…` : "You're offline. Lessons you opened before still work; your progress is saved on this device."}
    </div>
  );
}
