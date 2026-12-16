import { getCloudflareContext } from '@opennextjs/cloudflare';
import { makeClient, type Db, type Executor, type Result, type Row } from '@/lib/db/query';

/**
 * Jua's database: Cloudflare D1 (binding DB), through the Supabase-shaped client in ./query.ts.
 * The two database functions the apps call are here too, as plain SQL.
 */
type D1Stmt = { bind(...v: unknown[]): D1Stmt; all<T = Row>(): Promise<{ results: T[]; meta: { changes?: number } }> };
export type D1 = { prepare(sql: string): D1Stmt; batch(s: D1Stmt[]): Promise<unknown[]> };

export function d1Executor(db: D1): Executor {
  return {
    async all(sql, params) {
      return (await db.prepare(sql).bind(...params).all()).results;
    },
    async run(sql, params) {
      const r = await db.prepare(sql).bind(...params).all();
      return { changes: r.meta?.changes ?? r.results.length, rows: r.results };
    },
  };
}

const ok = (data: unknown): Result<unknown> => ({ data, error: null, count: null, status: 200, statusText: 'OK' });
const bad = (message: string, code = 'P0001'): Result<unknown> => ({ data: null, error: { message, code }, count: null, status: 400, statusText: 'Bad Request' });
const secs = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));

/** The database functions (Supabase rpc), same names and arguments. */
export function d1Rpc(exec: Executor) {
  return async (name: string, a: Row): Promise<Result<unknown>> => {
    try {
      switch (name) {
        case 'add_voice_seconds': {
          const r = await exec.run(
            `INSERT INTO voice_usage_daily (user_id, day, stt_seconds) VALUES (?, ?, ?)
             ON CONFLICT (user_id, day) DO UPDATE SET stt_seconds = voice_usage_daily.stt_seconds + excluded.stt_seconds
             RETURNING stt_seconds`,
            [a.p_user, a.p_day, secs(a.p_seconds)],
          );
          return ok(r.rows?.[0]?.stt_seconds ?? null);
        }
        case 'add_tutor_seconds': {
          const r = await exec.run(
            `INSERT INTO tutor_week_use (user_id, week_start, seconds) VALUES (?, ?, ?)
             ON CONFLICT (user_id, week_start) DO UPDATE SET seconds = tutor_week_use.seconds + excluded.seconds
             RETURNING seconds`,
            [a.p_user, a.p_week, secs(a.p_seconds)],
          );
          return ok(r.rows?.[0]?.seconds ?? null);
        }
        default:
          return bad(`Unknown function ${name}`, '42883');
      }
    } catch (e) {
      return bad(e instanceof Error ? e.message : String(e));
    }
  };
}

export function clientFor(db: D1): Db {
  const exec = d1Executor(db);
  return makeClient(exec, d1Rpc(exec));
}

/** The D1 client for this request (server only). */
export async function getDb(): Promise<Db> {
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as unknown as { DB?: D1 }).DB;
  if (!db) throw new Error('The database is not connected here.');
  return clientFor(db);
}
