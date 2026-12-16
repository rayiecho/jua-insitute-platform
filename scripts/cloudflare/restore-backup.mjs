// Turns a nightly backup (jua-private-files/backups/YYYY-MM-DD.json.gz, see apps/web/src/lib/backup.ts)
// into the per-table files to-d1-sql.mjs reads. Restoring a backup:
//   npx wrangler r2 object get jua-private-files/backups/2026-12-17.json.gz --file b.json.gz --remote
//   node scripts/cloudflare/restore-backup.mjs b.json.gz <dir>
//   node scripts/cloudflare/to-d1-sql.mjs <dir> restore.sql
//   npx wrangler d1 execute jua-db --remote --file restore.sql      ← replaces everything in the database
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [file, dir] = process.argv.slice(2);
if (!file || !dir) throw new Error('Usage: restore-backup.mjs <backup.json.gz> <dir>');
const b = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
fs.mkdirSync(dir, { recursive: true });
let rows = 0;
for (const [t, list] of Object.entries(b.tables)) {
  fs.writeFileSync(path.join(dir, `${t}.json`), JSON.stringify(list));
  rows += list.length;
}
fs.writeFileSync(path.join(dir, 'auth_users.json'), JSON.stringify(b.auth_users ?? []));
console.log(`backup taken ${b.taken_at}: ${Object.keys(b.tables).length} tables, ${rows} rows, ${(b.auth_users ?? []).length} sign-in accounts → ${dir}`);
