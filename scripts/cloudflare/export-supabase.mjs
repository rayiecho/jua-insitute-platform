// Downloads every table from Supabase into one JSON file per table (the data for D1):
//   node scripts/cloudflare/export-supabase.mjs <out dir>
// Uses the service key from apps/web/.env.local (never printed). Pages of 1,000 rows, retries.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(REPO, 'apps', 'web', '.env.local'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const URL_ = (process.env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const schema = JSON.parse(fs.readFileSync(path.join(REPO, 'apps', 'web', 'src', 'lib', 'db', 'schema.json'), 'utf8'));
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

async function page(table, from) {
  for (let i = 0; i < 15; i++) {
    try {
      const res = await fetch(`${URL_}/rest/v1/${table}?select=*`, {
        headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${from}-${from + 999}`, 'Range-Unit': 'items', Prefer: 'count=exact' },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok && res.status !== 206 && res.status !== 416) throw new Error(`${res.status} ${await res.text()}`);
      if (res.status === 416) return { rows: [], total: from };
      const total = Number((res.headers.get('content-range') ?? '').split('/')[1] ?? 0);
      return { rows: await res.json(), total };
    } catch (e) {
      if (i === 14) throw e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}

let all = 0;
for (const table of Object.keys(schema.tables)) {
  // Resumable: a table already downloaded in this folder is kept (delete the folder for a fresh copy).
  if (process.argv[3] !== '--fresh' && fs.existsSync(path.join(out, `${table}.json`))) {
    all += JSON.parse(fs.readFileSync(path.join(out, `${table}.json`), 'utf8')).length;
    continue;
  }
  const rows = [];
  let total = Infinity;
  for (let from = 0; from < total; from += 1000) {
    const p = await page(table, from);
    total = p.total;
    rows.push(...p.rows);
    if (!p.rows.length) break;
  }
  fs.writeFileSync(path.join(out, `${table}.json`), JSON.stringify(rows));
  all += rows.length;
  if (rows.length) console.log(`${table}: ${rows.length}`);
}
console.log(`done: ${all} rows from ${Object.keys(schema.tables).length} tables`);
