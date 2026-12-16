// Lists every file in Supabase storage (all buckets), with sizes. Read only.
//   node scripts/cloudflare/list-storage.mjs <out.json>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const env = Object.fromEntries(
  fs.readFileSync(path.join(REPO, 'apps', 'web', '.env.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
);
const URL_ = (process.env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

async function call(method, p, body) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${URL_}${p}`, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      return await res.json();
    } catch (e) {
      if (i >= 10) throw e;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
}
async function walk(bucket, prefix, out) {
  for (let offset = 0; ; offset += 1000) {
    const items = await call('POST', `/storage/v1/object/list/${bucket}`, { prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    for (const it of items) {
      const p = prefix ? `${prefix}/${it.name}` : it.name;
      if (it.id === null) await walk(bucket, p, out);
      else out.push({ bucket, path: p, size: it.metadata?.size ?? 0, type: it.metadata?.mimetype ?? '', cache: it.metadata?.cacheControl ?? '' });
    }
    if (items.length < 1000) break;
  }
}
const buckets = await call('GET', '/storage/v1/bucket');
const files = [];
for (const b of buckets) await walk(b.id, '', files);
fs.writeFileSync(process.argv[2], JSON.stringify({ buckets: buckets.map((b) => ({ id: b.id, public: b.public })), files }, null, 1));
for (const b of buckets) {
  const f = files.filter((x) => x.bucket === b.id);
  console.log(`${b.id} (${b.public ? 'public' : 'private'}): ${f.length} files, ${(f.reduce((a, x) => a + x.size, 0) / 1e6).toFixed(1)} MB`);
}
