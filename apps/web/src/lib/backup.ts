import { getCloudflareContext } from '@opennextjs/cloudflare';
import schema from '@/lib/db/schema.json';
import { getDb, type D1 } from '@/lib/db/d1';

/**
 * Nightly backup of Jua's database (D1) into the private R2 bucket:
 *   jua-private-files/backups/YYYY-MM-DD.json.gz  →  { taken_at, tables: { name: rows[] }, auth_users: [...] }
 * Rows are in the same shape as the Supabase export, so `scripts/cloudflare/restore-backup.mjs` +
 * `to-d1-sql.mjs` turn a backup back into the database. Backups older than KEEP_DAYS are removed.
 * Sign-in sessions and codes are not kept (a restore signs everyone out, which is safe).
 */
const KEEP_DAYS = 30;
const PAGE = 1000;

type R2List = { objects: { key: string }[]; truncated: boolean; cursor?: string };
type R2 = {
  put(key: string, body: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string; contentEncoding?: string } }): Promise<unknown>;
  list(o: { prefix: string; cursor?: string }): Promise<R2List>;
  delete(keys: string[]): Promise<void>;
};

export async function runBackup() {
  const { env } = await getCloudflareContext({ async: true });
  const e = env as unknown as { DB?: D1; PRIVATE_FILES?: R2 };
  if (!e.DB || !e.PRIVATE_FILES) throw new Error('Database or private files not connected.');
  const db = await getDb();
  const started = Date.now();
  const tables: Record<string, unknown[]> = {};
  let rows = 0;
  for (const [name, meta] of Object.entries((schema as { tables: Record<string, { pk: string[] }> }).tables)) {
    const out: unknown[] = [];
    for (let from = 0; ; from += PAGE) {
      let q = db.from(name).select('*');
      for (const k of meta.pk) q = q.order(k, { ascending: true });
      const { data, error } = await q.range(from, from + PAGE - 1);
      if (error) throw new Error(`${name}: ${error.message}`);
      out.push(...((data as unknown[]) ?? []));
      if (!data || data.length < PAGE) break;
    }
    tables[name] = out;
    rows += out.length;
  }
  // Sign-in accounts, with their metadata as objects (the shape export-auth-users.mjs writes).
  const auth = await e.DB.prepare('SELECT * FROM auth_users ORDER BY created_at').all<Record<string, unknown>>();
  const parse = (v: unknown) => {
    try {
      return typeof v === 'string' ? JSON.parse(v) : (v ?? {});
    } catch {
      return {};
    }
  };
  const auth_users = auth.results.map((u) => ({ ...u, user_metadata: parse(u.user_metadata), app_metadata: parse(u.app_metadata) }));

  const day = new Date().toISOString().slice(0, 10);
  const json = JSON.stringify({ taken_at: new Date().toISOString(), tables, auth_users });
  const gz = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const key = `backups/${day}.json.gz`;
  await e.PRIVATE_FILES.put(key, gz, { httpMetadata: { contentType: 'application/gzip' } });

  // Keep the last KEEP_DAYS days.
  const cutoff = new Date(Date.now() - KEEP_DAYS * 86400_000).toISOString().slice(0, 10);
  const old: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await e.PRIVATE_FILES.list({ prefix: 'backups/', cursor });
    for (const o of page.objects) {
      const d = o.key.slice('backups/'.length, 'backups/'.length + 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < cutoff) old.push(o.key);
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  if (old.length) await e.PRIVATE_FILES.delete(old);

  return { key, tables: Object.keys(tables).length, rows, auth_users: auth_users.length, bytes: gz.byteLength, removed: old.length, ms: Date.now() - started };
}
