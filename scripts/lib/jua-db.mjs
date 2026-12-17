// Jua's database for local scripts, through the web app's internal API (/api/internal/db, D1).
// `rest(method, 'table?select=…&col=eq.x&order=…', body, prefer)` takes the same calls the scripts
// used to send to Supabase's REST API, and answers the same way (rows, or null for return=minimal).
// Key: JUA_INTERNAL_KEY in apps/web/.env.local (never printed). Site: JUA_API_URL or https://juainstitute.tech.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function settings() {
  const file = path.join(REPO, 'apps', 'web', '.env.local');
  const vars = fs.existsSync(file) ? Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^"|"$/g, '')])) : {};
  const key = process.env.JUA_INTERNAL_KEY ?? vars.JUA_INTERNAL_KEY;
  if (!key) throw new Error('JUA_INTERNAL_KEY not found (apps/web/.env.local)');
  return { api: (process.env.JUA_API_URL ?? 'https://juainstitute.tech').replace(/\/+$/, ''), key };
}

const unquote = (v) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replace(/\\"/g, '"') : v);
const literal = (v) => (v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : v);
function list(v) {
  // in.(a,b,"c,d")
  const inner = v.replace(/^\(|\)$/g, '');
  const out = [];
  let cur = '';
  let q = false;
  for (const ch of inner) {
    if (ch === '"') q = !q;
    if (ch === ',' && !q) { out.push(unquote(cur)); cur = ''; } else cur += ch;
  }
  if (cur) out.push(unquote(cur));
  return out;
}
function filter(col, expr) {
  let neg = false;
  let e = expr;
  if (e.startsWith('not.')) { neg = true; e = e.slice(4); }
  const dot = e.indexOf('.');
  const op = e.slice(0, dot);
  const val = e.slice(dot + 1);
  const value = op === 'in' ? list(val) : op === 'is' ? literal(val) : unquote(val);
  if (neg) return ['not', [col, op, op === 'in' ? `(${list(val).join(',')})` : value]];
  if (!['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'is', 'in'].includes(op)) throw new Error(`jua-db: unsupported filter ${col}=${expr}`);
  return [op, [col, value]];
}

/** Translates one Supabase REST call into recorded query calls for /api/internal/db. */
export function translate(method, pathAndQuery, body, prefer = '') {
  const [table, qs = ''] = pathAndQuery.split('?');
  const params = new URLSearchParams(qs);
  const calls = [];
  const filters = [];
  let select = null;
  let order = [];
  let limit = null;
  let onConflict = null;
  for (const [k, v] of params) {
    if (k === 'select') select = v;
    else if (k === 'order') order = v.split(',').map((o) => { const [c, dir, nulls] = o.split('.'); return ['order', [c, { ascending: dir !== 'desc', ...(nulls ? { nullsFirst: nulls === 'nullsfirst' } : {}) }]]; });
    else if (k === 'limit') limit = Number(v);
    else if (k === 'on_conflict') onConflict = v;
    else filters.push(filter(k, v));
  }
  const wantRows = /return=representation/.test(prefer);
  if (method === 'GET') calls.push(['select', [select ?? '*']]);
  else if (method === 'POST') {
    if (/resolution=merge-duplicates/.test(prefer)) calls.push(['upsert', [body, onConflict ? { onConflict } : {}]]);
    else if (/resolution=ignore-duplicates/.test(prefer)) calls.push(['upsert', [body, { ...(onConflict ? { onConflict } : {}), ignoreDuplicates: true }]]);
    else calls.push(['insert', [body]]);
  } else if (method === 'PATCH') calls.push(['update', [body]]);
  else if (method === 'DELETE') calls.push(['delete', []]);
  else throw new Error(`jua-db: unsupported method ${method}`);
  calls.push(...filters);
  if (method !== 'GET' && wantRows) calls.push(['select', [select ?? '*']]);
  calls.push(...order);
  if (limit != null) calls.push(['limit', [limit]]);
  return { table, calls, returns: method === 'GET' || wantRows };
}

/** Same as a Supabase REST call: rows (GET, return=representation) or null. Throws on error. */
export async function rest(method, pathAndQuery, body, prefer = 'return=representation') {
  const { api, key } = settings();
  const { table, calls, returns } = translate(method, pathAndQuery, body, prefer);
  const write = method !== 'GET';
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${api}/api/internal/db`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ table, calls }) });
      if (!res.ok) throw Object.assign(new Error(`${method} ${table}: HTTP ${res.status}`), { final: res.status < 500 });
      const r = await res.json();
      if (r.error) throw Object.assign(new Error(`${method} ${table}: ${r.error.message}`), { final: true });
      return returns ? (r.data ?? []) : null;
    } catch (e) {
      // Reads retry; a write is never sent twice.
      if (e.final || write || i >= 4) throw e;
      await new Promise((z) => setTimeout(z, 1000 * 2 ** i));
    }
  }
}

/** Builder-style client, like Supabase's: db.from('t').select(...).eq(...). Reads only retry. */
export function juaDb() {
  const { api, key } = settings();
  const METHODS = ['select', 'insert', 'upsert', 'update', 'delete', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is', 'like', 'ilike', 'not', 'match', 'filter', 'or', 'textSearch', 'order', 'limit', 'range', 'single', 'maybeSingle'];
  const send = async (body, canRetry) => {
    for (let i = 0; ; i++) {
      try {
        const res = await fetch(`${api}/api/internal/db`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (e) {
        if (!canRetry || i >= 4) return { data: null, error: { message: e.message }, count: null };
        await new Promise((z) => setTimeout(z, 1000 * 2 ** i));
      }
    }
  };
  class Query {
    constructor(table) { this.table = table; this.calls = []; }
    then(ok, bad) { const write = this.calls.some(([m]) => ['insert', 'upsert', 'update', 'delete'].includes(m)); return send({ table: this.table, calls: this.calls }, !write).then(ok, bad); }
  }
  for (const m of METHODS) Query.prototype[m] = function (...args) { this.calls.push([m, args]); return this; };
  return { from: (t) => new Query(t), rpc: (name, args = {}) => send({ rpc: name, args }, false) };
}
