import type { Db } from '@/lib/portal/core';

/**
 * Problems learners run into, sensed by the app itself (components/app/ErrorWatch.tsx, app/error.tsx,
 * src/instrumentation.ts) and kept in the table app_errors. Staff see them grouped in
 * Admin → Learner issues; every 10 minutes /api/cron/issues emails the new ones, grouped, at most once
 * an hour for the same problem. A learner's own report (the pop-up) also becomes a Support complaint
 * and is emailed at once.
 * Only what went wrong and where is kept: never what the learner typed, and no query strings.
 */

export type ErrorKind = 'crash' | 'request' | 'network' | 'script' | 'server';
export const KINDS: ErrorKind[] = ['crash', 'request', 'network', 'script', 'server'];
export const KIND_LABEL: Record<ErrorKind, string> = {
  crash: 'Page crashed',
  request: 'An action failed',
  network: 'Connection kept failing',
  script: 'Hidden page error',
  server: 'Server error',
};

export type Captured = { kind: ErrorKind; blocking?: boolean; message?: string; page?: string; action?: string; status?: number; digest?: string };

const cut = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n) : '');

/** The page path alone: no query string, no #hash (they can hold codes or tokens). */
export const pathOnly = (v: unknown) => cut(v, 300).replace(/[?#].*$/, '') || '/';

/** One label for the same problem however often it happens: numbers, ids and addresses taken out. */
export function fingerprint(e: { kind: string; message?: string | null; page?: string | null; action?: string | null }) {
  const norm = (s: string | null | undefined) =>
    (s ?? '')
      .toLowerCase()
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, ':id')
      .replace(/https?:\/\/\S+/g, ':url')
      .replace(/\d+/g, '#')
      .slice(0, 160);
  // A path with ids in it (/learn/it-fundamentals/abc-123) groups with its siblings.
  const page = norm(e.page).replace(/\/[^/]*#[^/]*/g, '/:n');
  return `${e.kind}|${e.action ? norm(e.action) : page}|${norm(e.message)}`;
}

/** "Android phone, Chrome" from the browser's user agent. */
export function deviceOf(ua: string | null) {
  const u = ua ?? '';
  const os = /Android/i.test(u) ? 'Android phone' : /iPhone|iPod/i.test(u) ? 'iPhone' : /iPad/i.test(u) ? 'iPad' : /Windows/i.test(u) ? 'Windows computer' : /Mac OS X/i.test(u) ? 'Mac' : /CrOS/i.test(u) ? 'Chromebook' : /Linux/i.test(u) ? 'Linux computer' : 'Unknown device';
  const browser = /SamsungBrowser/i.test(u) ? 'Samsung Internet' : /OPR\/|Opera/i.test(u) ? 'Opera' : /Edg\//i.test(u) ? 'Edge' : /Firefox\//i.test(u) ? 'Firefox' : /CriOS|Chrome\//i.test(u) ? 'Chrome' : /Safari\//i.test(u) ? 'Safari' : '';
  return browser ? `${os}, ${browser}` : os;
}

/** What the learner was doing, in plain words, from the request that failed. */
export function doing(action?: string | null, page?: string | null) {
  const a = action ?? '';
  const p = page ?? '';
  // Reading something (GET) is loading, not saving.
  if (/^GET /.test(a)) {
    if (/^\/learn\//.test(p)) return 'loading a lesson';
    if (/^\/dashboard\/(.+)/.test(p)) return `loading ${p.split('/')[2].replace(/-/g, ' ')}`;
    return 'loading the learning app';
  }
  const rules: [RegExp, string][] = [
    [/lesson-quiz|\/api\/quiz/, 'sending a quiz'],
    [/lesson-complete/, 'marking a lesson done'],
    [/lesson-essay|\/api\/essays/, 'saving an essay'],
    [/lesson-submission|\/api\/grade/, 'sending an assignment'],
    [/\/api\/progress/, 'saving lesson progress'],
    [/lesson-help|practice-ai|\/api\/assistant|tutor-memory/, 'asking the AI tutor'],
    [/\/api\/practice/, 'doing a practice'],
    [/livekit-token|\/api\/live|\/api\/meet|class-host/, 'joining a live class'],
    [/\/api\/voice/, 'talking with the voice tutor'],
    [/\/api\/typing/, 'saving typing practice'],
    [/run-snippet|code-projects/, 'running code'],
    [/\/api\/files|\/api\/portfolio/, 'uploading a file'],
    [/\/api\/pay|\/api\/portal.*fee/, 'paying fees'],
    [/\/api\/placement/, 'taking the placement test'],
    [/\/api\/enroll/, 'enrolling in a programme'],
    [/\/api\/portal/, 'saving something in the learning app'],
  ];
  for (const [re, label] of rules) if (re.test(a)) return label;
  if (/^\/learn\//.test(p)) return 'opening a lesson';
  if (/^\/dashboard\/(.+)/.test(p)) return `using ${p.split('/')[2].replace(/-/g, ' ')}`;
  return 'using the learning app';
}

/** Kenya time, e.g. "Sat 19 Dec, 14:05". */
export const kenyaTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });

export type ErrorRow = {
  id: string;
  user_id: string | null;
  kind: ErrorKind;
  blocking: boolean;
  message: string | null;
  page: string | null;
  action: string | null;
  status: number | null;
  digest: string | null;
  device: string | null;
  fingerprint: string;
  complaint_id: string | null;
  alerted_at: string | null;
  resolved_at: string | null;
  created_at: string;
};

/** Keeps one problem. Never throws: watching for errors must not cause new ones. */
export async function recordError(admin: Db, e: Captured, who: { userId?: string | null; ua?: string | null; complaintId?: string | null; alerted?: boolean } = {}) {
  const kind: ErrorKind = KINDS.includes(e.kind) ? e.kind : 'script';
  const row = {
    user_id: who.userId ?? null,
    kind,
    blocking: Boolean(e.blocking),
    message: cut(e.message, 500) || null,
    page: e.page ? pathOnly(e.page) : null,
    action: cut(e.action, 200).replace(/[?#].*$/, '') || null,
    status: Number.isFinite(e.status) ? Math.trunc(Number(e.status)) : null,
    digest: cut(e.digest, 80) || null,
    device: who.ua ? deviceOf(who.ua) : null,
    complaint_id: who.complaintId ?? null,
    alerted_at: who.alerted ? new Date().toISOString() : null,
  };
  try {
    const { data, error } = await admin
      .from('app_errors')
      .insert({ ...row, fingerprint: fingerprint(row) })
      .select('id')
      .single();
    if (error) console.error('app_errors not saved', error.message);
    return (data as { id: string } | null)?.id ?? null;
  } catch (err) {
    console.error('app_errors not saved', (err as Error).message);
    return null;
  }
}
