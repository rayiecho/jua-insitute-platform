// Turns the exported Supabase data (export-supabase.mjs) into SQL for D1, with the same value
// conversions as the D1 client (apps/web/src/lib/db/query.ts): booleans 0/1, JSON and lists as JSON
// text, times as ISO with Z. Statements stay under D1's 100 KB limit: rows are grouped, and a very
// large value is written in parts. Links to public files point at R2 (media.juainstitute.tech).
//   node scripts/cloudflare/to-d1-sql.mjs <data dir> <out.sql>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const schema = JSON.parse(fs.readFileSync(path.join(REPO, 'apps', 'web', 'src', 'lib', 'db', 'schema.json'), 'utf8'));
const [dataDir, outFile] = process.argv.slice(2);
const LIMIT = 90_000;

const normTime = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v)) return v;
  const d = new Date(v.replace(' ', 'T'));
  return isNaN(d.getTime()) ? v : d.toISOString();
};
function toDb(meta, v) {
  if (v === undefined || v === null) return null;
  switch (meta?.kind) {
    case 'bool':
      return v === true || v === 'true' || v === 1 ? 1 : 0;
    case 'json':
    case 'array':
      return JSON.stringify(v);
    case 'time':
      return normTime(v);
    default:
      return typeof v === 'object' ? JSON.stringify(v) : v;
  }
}
// Public file links move from Supabase storage to R2 (copy-storage.mjs keeps the same paths).
const FILES = /(?:https:\/\/[a-z0-9]+\.supabase\.co)?\/storage\/v1\/object\/public\/lesson-videos\//g;
const MEDIA = 'https://media.juainstitute.tech/lesson-videos/';
const relink = (v) => (typeof v === 'string' ? v.replace(FILES, MEDIA) : v);
const lit = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const q = (s) => `"${s}"`;

const out = ['PRAGMA defer_foreign_keys = true;'];
let rowsTotal = 0;
let parted = 0;
for (const [table, meta] of Object.entries(schema.tables)) {
  const file = path.join(dataDir, `${table}.json`);
  // Every table is emptied first, so rows made since (or while testing) never survive a reload.
  out.push(`DELETE FROM ${q(table)};`);
  const rows = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  if (!rows.length) continue;
  const cols = Object.keys(meta.columns);
  let batch = [];
  let size = 0;
  const flush = () => {
    if (!batch.length) return;
    out.push(`INSERT INTO ${q(table)} (${cols.map(q).join(', ')}) VALUES\n${batch.join(',\n')};`);
    batch = [];
    size = 0;
  };
  for (const r of rows) {
    const vals = cols.map((c) => lit(relink(toDb(meta.columns[c], r[c]))));
    const tuple = `(${vals.join(', ')})`;
    if (tuple.length > LIMIT) {
      // A very large row: insert it with its biggest value empty, then add that value in parts.
      flush();
      const big = cols.reduce((a, c, i) => (vals[i].length > vals[a].length ? i : a), 0);
      const raw = String(relink(toDb(meta.columns[cols[big]], r[cols[big]])));
      const first = [...vals];
      first[big] = "''";
      out.push(`INSERT INTO ${q(table)} (${cols.map(q).join(', ')}) VALUES (${first.join(', ')});`);
      const where = meta.pk.map((c) => `${q(c)} = ${lit(toDb(meta.columns[c], r[c]))}`).join(' AND ');
      for (let i = 0; i < raw.length; i += 60_000) out.push(`UPDATE ${q(table)} SET ${q(cols[big])} = ${q(cols[big])} || ${lit(raw.slice(i, i + 60_000))} WHERE ${where};`);
      parted++;
      rowsTotal++;
      continue;
    }
    if (size + tuple.length > LIMIT) flush();
    batch.push(tuple);
    size += tuple.length + 2;
    rowsTotal++;
  }
  flush();
}
// Sign-in accounts (export-auth-users.mjs) into Jua's own sign-in tables (packages/d1/auth.sql).
const authFile = path.join(dataDir, 'auth_users.json');
if (fs.existsSync(authFile)) {
  out.push(fs.readFileSync(path.join(REPO, 'packages', 'd1', 'auth.sql'), 'utf8').replace(/^--.*$/gm, '').trim());
  out.push('DELETE FROM "auth_sessions";', 'DELETE FROM "auth_codes";', 'DELETE FROM "auth_users";');
  const users = JSON.parse(fs.readFileSync(authFile, 'utf8'));
  for (let i = 0; i < users.length; i += 200) {
    const rows = users
      .slice(i, i + 200)
      .map((u) => `(${[u.id, u.email, normTime(u.created_at), normTime(u.last_sign_in_at), normTime(u.email_confirmed_at), JSON.stringify(u.user_metadata ?? {}), JSON.stringify(u.app_metadata ?? {})].map((v) => lit(v ?? null)).join(', ')})`);
    out.push(`INSERT INTO "auth_users" (id, email, created_at, last_sign_in_at, email_confirmed_at, user_metadata, app_metadata) VALUES\n${rows.join(',\n')};`);
  }
  rowsTotal += users.length;
}
fs.writeFileSync(outFile, out.join('\n') + '\n');
console.log(`${rowsTotal} rows, ${out.length} statements (${parted} large row(s) written in parts) → ${outFile}`);
