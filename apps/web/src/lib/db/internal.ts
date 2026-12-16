import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { Db } from '@/lib/db/query';

/**
 * The internal API (/api/internal/*) for Jua's own back-end programs: the AI tutor agent, the video
 * builder, scripts. They send `Authorization: Bearer <JUA_INTERNAL_KEY>`; the key lives only in
 * Cloudflare, GitHub and LiveKit secrets.
 */
export async function internalAllowed(request: Request) {
  const { env } = await getCloudflareContext({ async: true });
  const key = (env as unknown as { JUA_INTERNAL_KEY?: string }).JUA_INTERNAL_KEY ?? '';
  const got = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (key.length < 32 || got.length !== key.length) return false;
  let diff = 0;
  for (let i = 0; i < key.length; i++) diff |= key.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

/** The builder calls a remote client may make, in order: [method, args]. Nothing else is replayed. */
export type Call = [string, unknown[]];
const ALLOWED = new Set([
  'select', 'insert', 'upsert', 'update', 'delete',
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is', 'like', 'ilike', 'not', 'match', 'filter', 'or', 'textSearch',
  'order', 'limit', 'range', 'single', 'maybeSingle',
]);

/** Replays one remote query on the D1 client. */
export async function replay(db: Db, q: { table?: unknown; calls?: unknown; rpc?: unknown; args?: unknown }) {
  if (typeof q.rpc === 'string') return db.rpc(q.rpc, (q.args ?? {}) as Record<string, unknown>);
  if (typeof q.table !== 'string' || !/^[a-z_][a-z0-9_]*$/.test(q.table)) throw new Error('Bad table');
  const calls = Array.isArray(q.calls) ? (q.calls as Call[]) : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let b: any = db.from(q.table);
  for (const [m, args] of calls) {
    if (!ALLOWED.has(m) || !Array.isArray(args)) throw new Error(`Not allowed: ${String(m)}`);
    b = b[m](...args);
  }
  return await b;
}
