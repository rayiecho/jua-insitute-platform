'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';

/**
 * Senses problems in the learning app and keeps them for staff (POST /api/errors; lib/learnerErrors.ts):
 *  - a request to our server that fails (HTTP 500 and up), and connection failures while online;
 *  - script errors on the page, even when it looks fine.
 * When a learner is blocked (something they did could not be saved or sent), a card asks them to tell us
 * what happened; the report reaches staff by email at once. Errors found offline are kept on this
 * device and sent when the connection is back. What the learner typed is never sent.
 */

export type Captured = { kind: 'crash' | 'request' | 'network' | 'script'; blocking?: boolean; message?: string; page?: string; action?: string; status?: number; digest?: string };

const QUEUE = 'jua-errq';
const BACKGROUND = /^\/api\/(errors|track|health|push)/; // checks the app makes by itself: no pop-up if they fail
const NOT_OURS = /ResizeObserver loop|^Script error\.?$|chrome-extension:|moz-extension:|safari-extension:/i;
const CONNECTION = /Failed to fetch|NetworkError|Load failed|network connection was lost|AbortError|aborted|timed? ?out/i;

let realFetch: typeof fetch | null = null;
let sentThisPage = 0;
const seen = new Set<string>();

// The card currently asking the learner (one at a time).
let open: Captured | null = null;
const listeners = new Set<() => void>();
const setOpen = (e: Captured | null) => {
  open = e;
  listeners.forEach((l) => l());
};

function queue(): Captured[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) || '[]') as Captured[];
  } catch {
    return [];
  }
}

async function send(list: Captured[]) {
  const f = realFetch ?? fetch;
  try {
    const res = await f('/api/errors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ errors: list }), keepalive: true });
    if (res.ok) return true;
  } catch {
    /* kept below */
  }
  try {
    localStorage.setItem(QUEUE, JSON.stringify([...queue(), ...list].slice(-20)));
  } catch {
    /* storage full or blocked: nothing more to do */
  }
  return false;
}

async function flush() {
  const waiting = queue();
  if (!waiting.length || !navigator.onLine) return;
  localStorage.removeItem(QUEUE);
  await send(waiting);
}

/** Keep one problem (at most 15 per page, each only once), and ask the learner if it blocked them. */
export function capture(e: Captured) {
  if (typeof window === 'undefined') return;
  const page = location.pathname;
  const item = { ...e, page: e.page ?? page, message: e.message?.slice(0, 500) };
  const key = `${item.kind}|${item.action ?? ''}|${item.message ?? ''}|${item.page}`;
  if (item.blocking && !open && !/^\/(admin|facilitator)/.test(page)) setOpen(item);
  if (seen.has(key) || sentThisPage >= 15) return;
  seen.add(key);
  sentThisPage++;
  if (!navigator.onLine) {
    try {
      localStorage.setItem(QUEUE, JSON.stringify([...queue(), item].slice(-20)));
    } catch {
      /* ignore */
    }
    return;
  }
  void send([item]);
}

/** The learner's own words about a problem: becomes a Support message, emailed to staff at once. */
export async function sendReport(text: string, error: Captured): Promise<string | null> {
  const f = realFetch ?? fetch;
  try {
    const res = await f('/api/errors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ report: { text, error: { ...error, page: error.page ?? location.pathname } } }) });
    if (res.ok) return null;
    const b = (await res.json().catch(() => ({}))) as { error?: string };
    return b.error ?? 'We could not send this. Please try again.';
  } catch {
    return 'You seem to be offline. Please try again when you are connected, or tell your facilitator.';
  }
}

function install() {
  if (realFetch || typeof window === 'undefined') return;
  realFetch = window.fetch.bind(window);
  const original = realFetch;
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    let url: URL | null = null;
    try {
      url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    } catch {
      /* not a URL we can read: just send it */
    }
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const watched = !!url && url.origin === location.origin && url.pathname.startsWith('/api/') && url.pathname !== '/api/errors';
    const action = url ? `${method} ${url.pathname}` : method;
    try {
      const res = await original(input, init);
      if (watched && res.status >= 500) {
        const said = await res
          .clone()
          .json()
          .then((b: { error?: unknown }) => (typeof b?.error === 'string' ? b.error : ''))
          .catch(() => '');
        // 503 is "busy or updating" (the maintenance notice explains it): kept, but no pop-up.
        const blocking = method !== 'GET' && res.status !== 503 && !BACKGROUND.test(url!.pathname);
        capture({ kind: 'request', blocking, status: res.status, action, message: said || `HTTP ${res.status}` });
      }
      return res;
    } catch (err) {
      const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      // Weak connections drop often: kept (staff are told only when it keeps happening), never a pop-up.
      if (watched && navigator.onLine && !(err instanceof DOMException && err.name === 'AbortError')) capture({ kind: 'network', action, message: msg });
      throw err;
    }
  };

  window.addEventListener('error', (e) => {
    const file = e.filename || '';
    if (!e.message || NOT_OURS.test(e.message) || (file && !file.startsWith(location.origin))) return;
    capture({ kind: 'script', message: e.message, action: file ? `${new URL(file).pathname}:${e.lineno}` : undefined });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as unknown;
    const msg = r instanceof Error ? `${r.name}: ${r.message}` : typeof r === 'string' ? r : '';
    if (!msg || NOT_OURS.test(msg) || CONNECTION.test(msg)) return; // connection problems are already counted above
    capture({ kind: 'script', message: msg });
  });
  window.addEventListener('online', () => void flush());
  void flush();
}

/** The box where a learner tells us what happened (in the pop-up and on the "Something went wrong" page). */
export function ReportBox({ error, onDone, compact }: { error: Captured; onDone?: () => void; compact?: boolean }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState('');
  if (sent)
    return (
      <div className={compact ? '' : 'mx-auto max-w-md'}>
        <p className="font-semibold text-ink">Thank you. Our team has your report.</p>
        <p className="mt-1 text-sm text-ink/70">
          We will get back to you soon. Our answer will appear on your{' '}
          <Link href="/dashboard/support" className="font-semibold text-tan underline underline-offset-2">
            Support page
          </Link>{' '}
          and in your notifications.
        </p>
        {onDone && (
          <button type="button" onClick={onDone} className="mt-3 rounded-full bg-white px-5 py-2 text-sm font-semibold text-ink ring-1 ring-border">
            Close
          </button>
        )}
      </div>
    );
  return (
    <form
      className={compact ? '' : 'mx-auto w-full max-w-md text-left'}
      onSubmit={async (ev) => {
        ev.preventDefault();
        setBusy(true);
        setProblem('');
        const err = await sendReport(text, error);
        setBusy(false);
        if (err) setProblem(err);
        else setSent(true);
      }}
    >
      <label className="block text-sm font-semibold text-ink" htmlFor="jua-report-text">
        What were you trying to do?
      </label>
      <textarea
        id="jua-report-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={compact ? 2 : 3}
        maxLength={2000}
        placeholder="For example: I pressed Submit on the Week 3 quiz"
        className="mt-1.5 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm text-ink placeholder:text-ink/40 focus:border-gold focus:outline-none"
      />
      <p className="mt-1 text-xs text-ink/50">The technical details are added for you. You can also send it without writing anything.</p>
      {problem && <p className="mt-2 text-sm font-medium text-red-700">{problem}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-60">
          {busy ? 'Sending…' : 'Send to Jua'}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-border">
            Not now
          </button>
        )}
      </div>
    </form>
  );
}

/** Mounted once in the learning app (DashboardShell). */
export function ErrorWatch() {
  useEffect(install, []);
  const current = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
    () => null,
  );
  if (!current) return null;
  return (
    <div role="dialog" aria-live="assertive" aria-label="Report a problem" className="fixed inset-x-3 bottom-20 z-[70] mx-auto max-w-md rounded-3xl border border-gold/50 bg-card p-5 shadow-2xl lg:bottom-6 lg:right-6 lg:left-auto lg:mx-0">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Sorry, that didn’t work</p>
      <p className="mt-1 text-sm text-ink/80">Something went wrong on our side. Tell us what happened and our team will help you.</p>
      <div className="mt-4">
        <ReportBox error={current} onDone={() => setOpen(null)} compact />
      </div>
    </div>
  );
}
