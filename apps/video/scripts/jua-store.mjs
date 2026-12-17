// Jua's database and files for the video builder: Cloudflare D1 and R2, through the web app's internal
// API (JUA_API_URL, default https://juainstitute.tech; key JUA_INTERNAL_KEY). Public files are in
// "lesson-videos" (ads/…, hub/…, site/…) and served from media.juainstitute.tech.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getEnvVar } from './env.mjs';

const webEnv = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'web', '.env.local');
const env = (k) => {
  try {
    return getEnvVar(k, webEnv).trim();
  } catch {
    return '';
  }
};
const API = (env('JUA_API_URL') || 'https://juainstitute.tech').replace(/\/+$/, '');
const KEY = env('JUA_INTERNAL_KEY');
const MEDIA = 'https://media.juainstitute.tech/lesson-videos';
const BUCKET = 'lesson-videos';

async function jua(calls, table, canRetry) {
  if (!KEY) throw new Error('JUA_INTERNAL_KEY is not set.');
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${API}/api/internal/db`, { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ table, calls }) });
      if (!res.ok) throw new Error(`Jua API ${res.status}`);
      const r = await res.json();
      if (r.error) throw Object.assign(new Error(`${table}: ${r.error.message}`), { final: true });
      return r.data;
    } catch (e) {
      // Reads retry; a write is never sent twice.
      if (e.final || !canRetry || i >= 3) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  }
}

/** Rows of a table: { select, eq: {col: value}, order: [col, ascending], limit }. */
export async function select(table, { select: cols = '*', eq = {}, order, limit } = {}) {
  const calls = [['select', [cols]], ...Object.entries(eq).map(([c, v]) => ['eq', [c, v]])];
  if (order) calls.push(['order', [order[0], { ascending: order[1] !== false }]]);
  if (limit) calls.push(['limit', [limit]]);
  return jua(calls, table, true);
}
export async function update(table, eq, fields) {
  return jua([['update', [fields]], ...Object.entries(eq).map(([c, v]) => ['eq', [c, v]])], table, false);
}
export async function insert(table, row) {
  return jua([['insert', [row]], ['select', ['*']], ['single', []]], table, false);
}

/** The public address of a file in lesson-videos. */
export const publicUrl = (p) => `${MEDIA}/${p}`;

/** Uploads (or replaces) a public file and returns its address with a version stamp, so browsers fetch the new one. */
export async function putPublic(p, bytes, type, cache = 'max-age=31536000') {
  if (!KEY) throw new Error('JUA_INTERNAL_KEY is not set.');
  for (let i = 0; ; i++) {
    const res = await fetch(`${API}/api/internal/files?bucket=${BUCKET}&path=${encodeURIComponent(p)}`, { method: 'PUT', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': type, 'cache-control': cache }, body: bytes }).catch((e) => e);
    if (res instanceof Response && res.ok) break;
    if (i >= 3) throw new Error(`Upload ${p} failed: ${res instanceof Response ? res.status : res.message}`);
    await new Promise((r) => setTimeout(r, 2000 * 2 ** i));
  }
  return `${publicUrl(p)}?v=${Date.now()}`;
}
