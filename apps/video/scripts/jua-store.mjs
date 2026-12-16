// Jua's database and files for the video builder, on either back end, with the same calls:
//   with JUA_API_URL + JUA_INTERNAL_KEY → Cloudflare (D1 and R2, through the web app's internal API)
//   otherwise                          → Supabase (REST and storage, service-role key)
// Public files are in "lesson-videos" (ads/…, hub/…, site/…).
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
const API = env('JUA_API_URL').replace(/\/+$/, '');
const KEY = env('JUA_INTERNAL_KEY');
export const onCloudflare = Boolean(API && KEY);
const MEDIA = 'https://media.juainstitute.tech/lesson-videos';
const BUCKET = 'lesson-videos';

const supa = () => ({ url: (env('SUPABASE_URL') || env('NEXT_PUBLIC_SUPABASE_URL')).replace(/\/+$/, ''), key: env('SUPABASE_SERVICE_ROLE_KEY') });

async function supaApi(method, p, body, headers = {}) {
  const { url, key } = supa();
  const res = await fetch(`${url}${p}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, ...(body && !(body instanceof Buffer) ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body instanceof Buffer ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${p.split('?')[0]}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

async function jua(calls, table, canRetry) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${API}/api/internal/db`, { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ table, calls }) });
      if (!res.ok) throw new Error(`Jua API ${res.status}`);
      const r = await res.json();
      if (r.error) throw Object.assign(new Error(`${table}: ${r.error.message}`), { final: true });
      return r.data;
    } catch (e) {
      if (e.final || !canRetry || i >= 3) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  }
}

const qs = (eq) => Object.entries(eq).map(([c, v]) => `${c}=eq.${encodeURIComponent(v)}`).join('&');

/** Rows of a table: { select, eq: {col: value}, order: [col, ascending], limit }. */
export async function select(table, { select: cols = '*', eq = {}, order, limit } = {}) {
  if (onCloudflare) {
    const calls = [['select', [cols]], ...Object.entries(eq).map(([c, v]) => ['eq', [c, v]])];
    if (order) calls.push(['order', [order[0], { ascending: order[1] !== false }]]);
    if (limit) calls.push(['limit', [limit]]);
    return jua(calls, table, true);
  }
  const parts = [`select=${cols}`, qs(eq), order ? `order=${order[0]}.${order[1] === false ? 'desc' : 'asc'}` : '', limit ? `limit=${limit}` : ''].filter(Boolean);
  return supaApi('GET', `/rest/v1/${table}?${parts.join('&')}`);
}
export async function update(table, eq, fields) {
  if (onCloudflare) return jua([['update', [fields]], ...Object.entries(eq).map(([c, v]) => ['eq', [c, v]])], table, false);
  return supaApi('PATCH', `/rest/v1/${table}?${qs(eq)}`, fields, { Prefer: 'return=minimal' });
}
export async function insert(table, row) {
  if (onCloudflare) return jua([['insert', [row]], ['select', ['*']], ['single', []]], table, false);
  const [r] = await supaApi('POST', `/rest/v1/${table}`, row, { Prefer: 'return=representation' });
  return r;
}

/** The public address of a file in lesson-videos. */
export function publicUrl(p) {
  return onCloudflare ? `${MEDIA}/${p}` : `${supa().url}/storage/v1/object/public/${BUCKET}/${p}`;
}
/** Uploads (or replaces) a public file and returns its address with a version stamp, so browsers fetch the new one. */
export async function putPublic(p, bytes, type, cache = 'max-age=31536000') {
  if (onCloudflare) {
    for (let i = 0; ; i++) {
      const res = await fetch(`${API}/api/internal/files?bucket=${BUCKET}&path=${encodeURIComponent(p)}`, { method: 'PUT', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': type, 'cache-control': cache }, body: bytes }).catch((e) => e);
      if (res instanceof Response && res.ok) break;
      if (i >= 3) throw new Error(`Upload ${p} failed: ${res instanceof Response ? res.status : res.message}`);
      await new Promise((r) => setTimeout(r, 2000 * 2 ** i));
    }
  } else {
    await supaApi('POST', `/storage/v1/object/${BUCKET}/${p}`, bytes, { 'Content-Type': type, 'x-upsert': 'true', 'cache-control': cache });
  }
  return `${publicUrl(p)}?v=${Date.now()}`;
}
