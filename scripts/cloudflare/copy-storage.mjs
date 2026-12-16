// Copies every Supabase storage file to R2. Resumable: a file already copied (same size) is skipped,
// so it can be run again at cutover to pick up anything new. Read only on the Supabase side.
//   public bucket lesson-videos  → R2 jua-learning-media, key lesson-videos/<path> (served at media.juainstitute.tech)
//   private buckets              → R2 jua-private-files,  key <bucket>/<path>      (no public address)
//   node scripts/cloudflare/copy-storage.mjs <storage.json from list-storage.mjs> <work dir>
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(exec);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WEB = path.join(REPO, 'apps', 'web');
const env = Object.fromEntries(
  fs.readFileSync(path.join(WEB, '.env.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
);
const URL_ = (process.env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const [listFile, work] = process.argv.slice(2);
const { files } = JSON.parse(fs.readFileSync(listFile, 'utf8'));
fs.mkdirSync(work, { recursive: true });
const doneFile = path.join(work, 'done.json');
const done = fs.existsSync(doneFile) ? JSON.parse(fs.readFileSync(doneFile, 'utf8')) : {};

export const target = (f) => (f.bucket === 'lesson-videos' ? { r2: 'jua-learning-media', key: `lesson-videos/${f.path}` } : { r2: 'jua-private-files', key: `${f.bucket}/${f.path}` });
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');

async function copy(f, n) {
  const { r2, key } = target(f);
  const id = `${r2}/${key}`;
  if (done[id] === f.size) return 'skip';
  const tmp = path.join(work, `f${n}`);
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${URL_}/storage/v1/object/authenticated/${f.bucket}/${enc(f.path)}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
      if (!res.ok) throw new Error(`download ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (f.size && buf.length !== f.size) throw new Error(`size ${buf.length} ≠ ${f.size}`);
      fs.writeFileSync(tmp, buf);
      const q = (v) => `"${String(v).replace(/"/g, '')}"`;
      const cmd = ['npx', 'wrangler', 'r2', 'object', 'put', q(id), '--file', q(tmp), '--remote', ...(f.type ? ['--content-type', q(f.type)] : []), '--cache-control', q(r2 === 'jua-learning-media' ? 'public, max-age=31536000' : 'private, max-age=0')].join(' ');
      await run(cmd, { cwd: WEB, shell: true, maxBuffer: 1 << 24 });
      fs.rmSync(tmp, { force: true });
      done[id] = f.size;
      return 'copied';
    } catch (e) {
      const why = String(e.stderr || e.message || e).split(String.fromCharCode(10)).map((l) => l.trim()).filter(Boolean).slice(-2).join(" | ").slice(0, 300);
      console.log(`  retry ${i + 1} ${id}: ${why}`);
      if (i >= 6) {
        fs.rmSync(tmp, { force: true });
        return `FAILED ${id}: ${String(e.message ?? e).slice(0, 200)}`;
      }
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}

let next = 0;
let copied = 0;
const failed = [];
async function worker() {
  while (next < files.length) {
    const n = next++;
    const r = await copy(files[n], n);
    if (r === 'copied') copied++;
    else if (r !== 'skip') failed.push(r);
    if (r === 'copied') {
      fs.writeFileSync(doneFile, JSON.stringify(done));
      console.log(`${copied} copied (${n + 1}/${files.length})`);
    }
  }
}
await Promise.all(Array.from({ length: Number(process.env.COPY_WORKERS ?? 4) }, worker));
fs.writeFileSync(doneFile, JSON.stringify(done));
console.log(`done: ${copied} copied, ${Object.keys(done).length}/${files.length} in R2, ${failed.length} failed`);
for (const f of failed) console.log(f);
