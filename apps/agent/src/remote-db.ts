/**
 * Jua's database through the Jua web app's internal API (/api/internal/db), with the familiar builder
 * calls: db.from('table').select(…).eq(…), db.rpc(name, args). The query is recorded here
 * and run on Cloudflare D1 by the web app. Keep in step with scripts/lib/jua-db.mjs.
 */
import type { DbResult, Table } from './db-types.js';
type Result = DbResult<any>;
const METHODS = [
  'select', 'insert', 'upsert', 'update', 'delete',
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is', 'like', 'ilike', 'not', 'match', 'filter', 'or', 'textSearch',
  'order', 'limit', 'range', 'single', 'maybeSingle',
] as const;
const WRITES = new Set(['insert', 'upsert', 'update', 'delete']);

export function remoteDb(base: string, key: string) {
  const url = `${base.replace(/\/+$/, '')}/api/internal/db`;
  async function send(body: unknown, canRetry: boolean): Promise<Result> {
    for (let i = 0; ; i++) {
      try {
        const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (res.status >= 500 && canRetry && i < 3) throw new Error(`status ${res.status}`);
        if (!res.ok) return { data: null, error: { message: `Jua API ${res.status}`, code: String(res.status) }, count: null, status: 0, statusText: 'error' };
        return (await res.json()) as Result;
      } catch (e) {
        // Reads are retried; a write is never sent twice.
        if (!canRetry || i >= 3) return { data: null, error: { message: e instanceof Error ? e.message : String(e), code: 'NETWORK' }, count: null, status: 0, statusText: 'error' };
        await new Promise((r) => setTimeout(r, 500 * 2 ** i));
      }
    }
  }
  class Query implements PromiseLike<Result> {
    calls: [string, unknown[]][] = [];
    constructor(private table: string) {}
    then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
      const write = this.calls.some(([m]) => WRITES.has(m));
      return send({ table: this.table, calls: this.calls }, !write).then(ok, bad);
    }
  }
  for (const m of METHODS) {
    (Query.prototype as any)[m] = function (this: Query, ...args: unknown[]) {
      this.calls.push([m, args]);
      return this;
    };
  }
  return {
    from: (table: string) => new Query(table) as unknown as Table,
    rpc: (name: string, args: Record<string, unknown> = {}): PromiseLike<DbResult<any>> => send({ rpc: name, args }, false),
  };
}
