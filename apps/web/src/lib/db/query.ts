/**
 * Jua's database client for Cloudflare D1 (SQLite), a drop-in for the part of Supabase's client the
 * code uses: from(table).select/insert/update/upsert/delete with filters (eq, neq, gt, gte, lt, lte,
 * in, is, not, like, ilike, or, match, textSearch), order, limit, range, single, maybeSingle,
 * count ('exact', head), joins in select ('course:courses(title)', nested, '!inner', counts, filters
 * on joined columns), and the same { data, error, count } results, with booleans, JSON, lists and
 * times converted both ways. Runs anywhere an Executor can run SQL: the D1 binding in the website,
 * or HTTPS for the agent and scripts (docs/CLOUDFLARE_MIGRATION.md).
 */
import schemaJson from './schema.json';

export type Row = Record<string, unknown>;
export interface Executor {
  all(sql: string, params: unknown[]): Promise<Row[]>;
  run(sql: string, params: unknown[]): Promise<{ changes: number; rows?: Row[] }>;
}
type ColMeta = { kind: string; autoId?: boolean; autoNow?: boolean };
type TableMeta = { pk: string[]; columns: Record<string, ColMeta>; fks: Record<string, { table: string; column: string }>; uniques: string[]; indexes?: string[][] };
export type Schema = { tables: Record<string, TableMeta> };
const SCHEMA = schemaJson as unknown as Schema;

export type DbError = { message: string; code: string; details?: string; hint?: string };
export type Result<T = unknown> = { data: T; error: DbError | null; count: number | null; status: number; statusText: string };

const q = (id: string) => `"${id.replace(/"/g, '""')}"`;
export const uuid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------- values in and out
/** One time format everywhere (ISO with Z), so text comparisons between times are right. */
function normTime(v: unknown): unknown {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v)) return v;
  const d = new Date(v.replace(' ', 'T'));
  return isNaN(d.getTime()) ? v : d.toISOString();
}
export function toDb(meta: ColMeta | undefined, v: unknown): unknown {
  if (v === undefined) return null;
  if (v === null) return null;
  switch (meta?.kind) {
    case 'bool':
      return v === true || v === 'true' || v === 1 ? 1 : 0;
    case 'json':
    case 'array':
      return typeof v === 'string' && meta.kind === 'json' && !/^[[{"]|^(true|false|null|-?\d)/.test(v.trim()) ? JSON.stringify(v) : typeof v === 'string' ? v : JSON.stringify(v);
    case 'time':
      return v instanceof Date ? v.toISOString() : normTime(v);
    case 'int':
    case 'num':
      return typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)) ? Number(v) : v;
    default:
      return typeof v === 'object' ? JSON.stringify(v) : v;
  }
}
export function fromDb(meta: ColMeta | undefined, v: unknown): unknown {
  if (v === null || v === undefined) return null;
  switch (meta?.kind) {
    case 'bool':
      return v === 1 || v === true || v === '1';
    case 'json':
    case 'array':
      if (typeof v !== 'string') return v;
      try {
        return JSON.parse(v);
      } catch {
        return v;
      }
    default:
      return v;
  }
}

// ---------------------------------------------------------------- the select string
type Field = { kind: 'col'; name: string; alias?: string } | { kind: 'star' } | { kind: 'rel'; alias: string; table: string; hint?: string; inner: boolean; fields: Field[] } | { kind: 'count'; alias: string };
export function parseSelect(s: string): Field[] {
  const out: Field[] = [];
  let i = 0;
  const src = s.replace(/\s+/g, ' ').trim();
  const readUntil = () => {
    let depth = 0;
    const start = i;
    while (i < src.length) {
      const ch = src[i];
      if (ch === '(') depth++;
      else if (ch === ')') {
        if (depth === 0) break;
        depth--;
      } else if (ch === ',' && depth === 0) break;
      i++;
    }
    return src.slice(start, i).trim();
  };
  while (i < src.length) {
    const part = readUntil();
    if (src[i] === ',') i++;
    if (!part) continue;
    const m = /^(?:([a-zA-Z_][\w]*):)?([a-zA-Z_][\w]*)(?:!([a-zA-Z_][\w]*))?\s*\(([\s\S]*)\)$/.exec(part);
    if (m) {
      const [, alias, table, bang, inner] = m;
      if (table === 'count' && !inner.trim()) {
        out.push({ kind: 'count', alias: alias ?? 'count' });
        continue;
      }
      out.push({ kind: 'rel', alias: alias ?? table, table, hint: bang && bang !== 'inner' ? bang : undefined, inner: bang === 'inner', fields: parseSelect(inner) });
      continue;
    }
    if (part === 'count') {
      out.push({ kind: 'count', alias: 'count' });
      continue;
    }
    if (part === '*') {
      out.push({ kind: 'star' });
      continue;
    }
    const c = /^(?:([a-zA-Z_][\w]*):)?([a-zA-Z_][\w]*)(?:::[a-z]+)?$/.exec(part);
    if (c) out.push({ kind: 'col', name: c[2], alias: c[1] });
    else throw new Error(`Unsupported select part: ${part}`);
  }
  return out;
}

// ---------------------------------------------------------------- filters
type Filter = { col: string; op: string; value: unknown; negate?: boolean } | { or: string; foreign?: string };

/** One relationship between two tables: which side holds the foreign key. */
function relation(from: string, to: string, hint?: string) {
  const a = SCHEMA.tables[from];
  const b = SCHEMA.tables[to];
  if (!a || !b) throw new Error(`Unknown table in a join: ${from} → ${to}`);
  // many-to-one: from has a column pointing at to
  const down = Object.entries(a.fks).filter(([c, fk]) => fk.table === to && (!hint || hint === c));
  if (down.length) return { many: false, localCol: down[0][0], remoteCol: down[0][1].column };
  // one-to-many: to has a column pointing at from
  const up = Object.entries(b.fks).filter(([c, fk]) => fk.table === from && (!hint || hint === c));
  if (up.length) return { many: true, localCol: up[0][1].column, remoteCol: up[0][0] };
  throw new Error(`No relationship between ${from} and ${to}`);
}

class SqlParts {
  where: string[] = [];
  params: unknown[] = [];
}

function colMeta(table: string, col: string) {
  return SCHEMA.tables[table]?.columns[col];
}
function condition(table: string, alias: string, f: { col: string; op: string; value: unknown; negate?: boolean }, p: SqlParts): string {
  const meta = colMeta(table, f.col);
  const c = `${alias}.${q(f.col)}`;
  const one = (v: unknown) => {
    p.params.push(toDb(meta, v));
    return '?';
  };
  let sql: string;
  switch (f.op) {
    case 'eq':
      sql = f.value === null ? `${c} IS NULL` : `${c} = ${one(f.value)}`;
      break;
    case 'neq':
      sql = `(${c} IS NULL OR ${c} <> ${one(f.value)})`;
      break;
    case 'gt':
      sql = `${c} > ${one(f.value)}`;
      break;
    case 'gte':
      sql = `${c} >= ${one(f.value)}`;
      break;
    case 'lt':
      sql = `${c} < ${one(f.value)}`;
      break;
    case 'lte':
      sql = `${c} <= ${one(f.value)}`;
      break;
    case 'in': {
      const arr = Array.isArray(f.value) ? f.value : String(f.value).replace(/^\(|\)$/g, '').split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
      // One JSON value for the whole list: no limit on its length (D1 allows 100 values per statement).
      if (arr.length) p.params.push(JSON.stringify(arr.map((v) => toDb(meta, v))));
      sql = arr.length ? `${c} IN (SELECT value FROM json_each(?))` : '0';
      break;
    }
    case 'is':
      sql = f.value === null || f.value === 'null' ? `${c} IS NULL` : f.value === true || f.value === 'true' ? `${c} = 1` : f.value === false || f.value === 'false' ? `${c} = 0` : `${c} IS ${one(f.value)}`;
      break;
    case 'like':
      sql = `${c} GLOB ${one(String(f.value).replace(/\*/g, '%').replace(/%/g, '*').replace(/_/g, '?'))}`;
      break;
    case 'ilike':
      sql = `${c} LIKE ${one(String(f.value).replace(/\*/g, '%'))}`;
      break;
    case 'fts': {
      // Full-text search (tutor knowledge): any of the words, in the row's text columns.
      const words = String(f.value)
        .split(/[|&\s]+/)
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean);
      const text = `lower(coalesce(${alias}."title",'') || ' ' || coalesce(${alias}."body",''))`;
      sql = words.length ? `(${words.map((w) => `${text} LIKE ${one(`%${w}%`)}`).join(' OR ')})` : '0';
      break;
    }
    default:
      throw new Error(`Unsupported filter: ${f.op}`);
  }
  return f.negate ? `NOT (${sql})` : sql;
}

/** "a.eq.1,b.in.(x,y),c.is.null" (and nested and(...)/or(...)) → SQL. */
function orString(table: string, alias: string, s: string, p: SqlParts, joiner = ' OR '): string {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  return `(${parts
    .map((part) => {
      const nest = /^(and|or)\(([\s\S]*)\)$/.exec(part.trim());
      if (nest) return orString(table, alias, nest[2], p, nest[1] === 'and' ? ' AND ' : ' OR ');
      const m = /^([a-zA-Z_][\w]*)\.(not\.)?([a-z]+)\.([\s\S]*)$/.exec(part.trim());
      if (!m) throw new Error(`Unsupported or() part: ${part}`);
      const [, col, not, op, raw] = m;
      const value = op === 'in' ? raw : raw === 'null' ? null : raw === 'true' ? true : raw === 'false' ? false : raw;
      return condition(table, alias, { col, op, value, negate: Boolean(not) }, p);
    })
    .join(joiner)})`;
}

// ---------------------------------------------------------------- the query builder
type Op = 'select' | 'insert' | 'update' | 'upsert' | 'delete';
type CountOpt = { count?: 'exact' | 'planned' | 'estimated' | null; head?: boolean };

export class QueryBuilder<T = Row[]> implements PromiseLike<Result<T>> {
  private op: Op = 'select';
  private fields = '*';
  private selectAfterWrite: string | null = null;
  private filters: Filter[] = [];
  private orders: { col: string; asc: boolean; nullsFirst?: boolean; foreign?: string }[] = [];
  private lim: number | null = null;
  private off: number | null = null;
  private mode: 'many' | 'single' | 'maybe' = 'many';
  private countOpt: CountOpt = {};
  private values: Row[] = [];
  private onConflict: string | null = null;
  private ignoreDup = false;
  private relFilters: Record<string, { col: string; op: string; value: unknown; negate?: boolean }[]> = {};
  private relLimits: Record<string, { limit?: number; orders: { col: string; asc: boolean }[] }> = {};

  constructor(
    private readonly exec: Executor,
    private readonly table: string,
  ) {
    if (!SCHEMA.tables[table]) throw new Error(`Unknown table: ${table}`);
  }

  select(fields = '*', opt: CountOpt = {}) {
    if (this.op === 'select') {
      this.fields = fields;
      this.countOpt = opt;
    } else this.selectAfterWrite = fields;
    return this;
  }
  insert(v: Row | Row[], opt: CountOpt = {}) {
    this.op = 'insert';
    this.values = Array.isArray(v) ? v : [v];
    this.countOpt = opt;
    return this;
  }
  upsert(v: Row | Row[], opt: { onConflict?: string; ignoreDuplicates?: boolean } & CountOpt = {}) {
    this.op = 'upsert';
    this.values = Array.isArray(v) ? v : [v];
    this.onConflict = opt.onConflict ?? null;
    this.ignoreDup = Boolean(opt.ignoreDuplicates);
    this.countOpt = opt;
    return this;
  }
  update(v: Row, opt: CountOpt = {}) {
    this.op = 'update';
    this.values = [v];
    this.countOpt = opt;
    return this;
  }
  delete(opt: CountOpt = {}) {
    this.op = 'delete';
    this.countOpt = opt;
    return this;
  }

  private add(col: string, op: string, value: unknown, negate = false) {
    const dot = col.indexOf('.');
    if (dot > 0) {
      // A filter on a joined table: 'course.status'
      const rel = col.slice(0, dot);
      (this.relFilters[rel] ??= []).push({ col: col.slice(dot + 1), op, value, negate });
    } else this.filters.push({ col, op, value, negate });
    return this;
  }
  eq(c: string, v: unknown) {
    return this.add(c, 'eq', v);
  }
  neq(c: string, v: unknown) {
    return this.add(c, 'neq', v);
  }
  gt(c: string, v: unknown) {
    return this.add(c, 'gt', v);
  }
  gte(c: string, v: unknown) {
    return this.add(c, 'gte', v);
  }
  lt(c: string, v: unknown) {
    return this.add(c, 'lt', v);
  }
  lte(c: string, v: unknown) {
    return this.add(c, 'lte', v);
  }
  in(c: string, v: readonly unknown[]) {
    return this.add(c, 'in', [...v]);
  }
  is(c: string, v: unknown) {
    return this.add(c, 'is', v);
  }
  like(c: string, v: string) {
    return this.add(c, 'like', v);
  }
  ilike(c: string, v: string) {
    return this.add(c, 'ilike', v);
  }
  not(c: string, op: string, v: unknown) {
    return this.add(c, op, op === 'in' && typeof v === 'string' ? v : v, true);
  }
  match(obj: Row) {
    for (const [k, v] of Object.entries(obj)) this.add(k, 'eq', v);
    return this;
  }
  filter(c: string, op: string, v: unknown) {
    return this.add(c, op, v);
  }
  or(s: string, opt: { foreignTable?: string; referencedTable?: string } = {}) {
    this.filters.push({ or: s, foreign: opt.referencedTable ?? opt.foreignTable });
    return this;
  }
  textSearch(c: string, v: string) {
    return this.add(c, 'fts', v);
  }
  order(col: string, opt: { ascending?: boolean; nullsFirst?: boolean; foreignTable?: string; referencedTable?: string } = {}) {
    const foreign = opt.referencedTable ?? opt.foreignTable;
    if (foreign) (this.relLimits[foreign] ??= { orders: [] }).orders.push({ col, asc: opt.ascending !== false });
    else this.orders.push({ col, asc: opt.ascending !== false, nullsFirst: opt.nullsFirst });
    return this;
  }
  limit(n: number, opt: { foreignTable?: string; referencedTable?: string } = {}) {
    const foreign = opt.referencedTable ?? opt.foreignTable;
    if (foreign) (this.relLimits[foreign] ??= { orders: [] }).limit = n;
    else this.lim = n;
    return this;
  }
  range(from: number, to: number) {
    this.off = from;
    this.lim = to - from + 1;
    return this;
  }
  single() {
    this.mode = 'single';
    return this as unknown as QueryBuilder<Row>;
  }
  maybeSingle() {
    this.mode = 'maybe';
    return this as unknown as QueryBuilder<Row | null>;
  }
  returns<U>() {
    return this as unknown as QueryBuilder<U>;
  }
  abortSignal() {
    return this;
  }
  throwOnError() {
    return this;
  }

  then<A = Result<T>, B = never>(ok?: ((v: Result<T>) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null): Promise<A | B> {
    return this.run().then(ok, bad);
  }

  // ------------------------------------------------------------ running
  private where(table: string, alias: string, filters: Filter[], p: SqlParts) {
    const parts: string[] = [];
    for (const f of filters) parts.push('or' in f ? orString(table, alias, f.or, p) : condition(table, alias, f, p));
    return parts;
  }
  /** Filters on joined tables become EXISTS(...) for '!inner' joins (as Supabase does). */
  private innerJoins(fields: Field[], table: string, alias: string, p: SqlParts, path = ''): string[] {
    const parts: string[] = [];
    fields.forEach((f, i) => {
      if (f.kind !== 'rel') return;
      const key = path ? `${path}.${f.alias}` : f.alias;
      const filters = this.relFilters[key] ?? this.relFilters[f.table] ?? [];
      const nested = f.fields.some((x) => x.kind === 'rel' && x.inner);
      if (!f.inner && !nested) return;
      const r = relation(table, f.table, f.hint);
      const a2 = `${alias}_${i}`;
      const sub = new SqlParts();
      const conds = [`${a2}.${q(r.remoteCol)} = ${alias}.${q(r.localCol)}`];
      for (const x of filters) conds.push(condition(f.table, a2, x, sub));
      conds.push(...this.innerJoins(f.fields, f.table, a2, sub, key));
      p.params.push(...sub.params);
      if (f.inner) parts.push(`EXISTS (SELECT 1 FROM ${q(f.table)} ${a2} WHERE ${conds.join(' AND ')})`);
    });
    return parts;
  }

  private async run(): Promise<Result<T>> {
    try {
      const data = await this.execute();
      return data as Result<T>;
    } catch (e) {
      const msg = (e as Error).message ?? String(e);
      const code = /UNIQUE constraint failed/i.test(msg) ? '23505' : /FOREIGN KEY/i.test(msg) ? '23503' : /NOT NULL constraint failed/i.test(msg) ? '23502' : /CHECK constraint failed/i.test(msg) ? '23514' : 'D1';
      return { data: null as T, error: { message: msg, code }, count: null, status: code === '23505' ? 409 : 400, statusText: 'Error' };
    }
  }

  private async execute(): Promise<Result<unknown>> {
    const meta = SCHEMA.tables[this.table];
    const t = q(this.table);
    if (this.op === 'select') {
      const fields = parseSelect(this.fields);
      const p = new SqlParts();
      const where = [...this.where(this.table, 't', this.filters, p), ...this.innerJoins(fields, this.table, 't', p)];
      const whereSql = where.length ? ` WHERE ${where.join(' AND ')}` : '';
      let count: number | null = null;
      if (this.countOpt.count) {
        const [c] = await this.exec.all(`SELECT count(*) AS n FROM ${t} t${whereSql}`, p.params);
        count = Number(c?.n ?? 0);
        if (this.countOpt.head) return { data: null, error: null, count, status: 200, statusText: 'OK' };
      }
      const order = this.orders.length
        ? ` ORDER BY ${this.orders.map((o) => `t.${q(o.col)} IS ${o.nullsFirst ?? !o.asc ? 'NOT ' : ''}NULL, t.${q(o.col)} ${o.asc ? 'ASC' : 'DESC'}`).join(', ')}`
        : '';
      const lim = this.lim != null ? ` LIMIT ${Math.max(0, this.lim)}` : this.off != null ? ' LIMIT -1' : '';
      const off = this.off != null ? ` OFFSET ${this.off}` : '';
      const rows = await this.exec.all(`SELECT t.* FROM ${t} t${whereSql}${order}${lim}${off}`, p.params);
      const shaped = await this.shape(this.table, rows, fields, '');
      return this.finish(shaped, count);
    }

    // ---------------- writes
    // Like Supabase: a column that does not exist is an error, not silently dropped.
    for (const v of this.values) {
      const unknown = Object.keys(v).find((c) => !meta.columns[c]);
      if (unknown) return { data: null, error: { message: `Could not find the '${unknown}' column of '${this.table}' in the schema cache`, code: 'PGRST204' }, count: null, status: 400, statusText: 'Bad Request' };
    }
    const now = nowIso();
    const prepared = this.values.map((v) => {
      const row: Row = { ...v };
      if (this.op !== 'update') {
        for (const [c, m] of Object.entries(meta.columns)) {
          if (m.autoId && row[c] == null) row[c] = uuid();
          if (m.autoNow && row[c] == null) row[c] = now;
        }
      }
      return row;
    });
    const p = new SqlParts();
    let sql = '';
    if (this.op === 'insert' || this.op === 'upsert') {
      // Rows with the same columns go together (missing columns keep their defaults), within D1's
      // limit of 100 values per statement.
      const groups = new Map<string, Row[]>();
      for (const r of prepared) {
        const cols = Object.keys(r).filter((c) => meta.columns[c] && r[c] !== undefined);
        const k = cols.join(',');
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(r);
      }
      const results: Row[] = [];
      let changes = 0;
      for (const [k, rs] of groups) {
        const cols = k ? k.split(',') : [];
        const per = Math.max(1, Math.floor(100 / Math.max(1, cols.length)));
        for (let i = 0; i < rs.length; i += per) {
          const cp = new SqlParts();
          const values = rs
            .slice(i, i + per)
            .map((r) => `(${cols.map((c) => (cp.params.push(toDb(meta.columns[c], r[c])), '?')).join(', ')})`)
            .join(', ');
          const res = await this.exec.run(this.writeSql(cols, values, meta), cp.params);
          changes += res.changes;
          results.push(...(res.rows ?? []));
        }
      }
      return this.afterWrite(results, changes);
    }
    if (this.op === 'update') {
      const set = Object.entries(prepared[0]).filter(([c, v]) => meta.columns[c] && v !== undefined);
      if (!set.length) return this.finish([], 0);
      const setSql = set.map(([c, v]) => {
        p.params.push(toDb(meta.columns[c], v));
        return `${q(c)} = ?`;
      });
      const where = this.where(this.table, t, this.filters, p);
      sql = `UPDATE ${t} SET ${setSql.join(', ')}${where.length ? ` WHERE ${where.join(' AND ')}` : ''} RETURNING *`;
    } else {
      const where = this.where(this.table, t, this.filters, p);
      sql = `DELETE FROM ${t}${where.length ? ` WHERE ${where.join(' AND ')}` : ''} RETURNING *`;
    }
    const res = await this.exec.run(sql, p.params);
    return this.afterWrite(res.rows ?? [], res.changes);
  }

  private writeSql(cols: string[], values: string, meta: TableMeta) {
    const t = q(this.table);
    const colSql = cols.map(q).join(', ');
    if (this.op === 'upsert') {
      const target = (this.onConflict ?? meta.pk.join(',')).split(',').map((s) => s.trim());
      const update = cols.filter((c) => !target.includes(c));
      const action = this.ignoreDup || !update.length ? 'DO NOTHING' : `DO UPDATE SET ${update.map((c) => `${q(c)} = excluded.${q(c)}`).join(', ')}`;
      return `INSERT INTO ${t} (${colSql}) VALUES ${values} ON CONFLICT (${target.map(q).join(', ')}) ${action} RETURNING *`;
    }
    return `INSERT INTO ${t} (${colSql}) VALUES ${values} RETURNING *`;
  }

  private async afterWrite(rows: Row[], changes: number) {
    const count = this.countOpt.count ? changes : null;
    if (this.selectAfterWrite === null) return { data: null, error: null, count, status: 201, statusText: 'OK' } as Result<unknown>;
    const shaped = await this.shape(this.table, rows, parseSelect(this.selectAfterWrite), '');
    return this.finish(shaped, count);
  }

  private finish(rows: Row[], count: number | null): Result<unknown> {
    if (this.mode === 'single') {
      if (rows.length !== 1) return { data: null, error: { message: rows.length ? 'JSON object requested, multiple (or no) rows returned' : 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116', details: `The result contains ${rows.length} rows` }, count, status: 406, statusText: 'Not Acceptable' };
      return { data: rows[0], error: null, count, status: 200, statusText: 'OK' };
    }
    if (this.mode === 'maybe') {
      if (rows.length > 1) return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116', details: `The result contains ${rows.length} rows` }, count, status: 406, statusText: 'Not Acceptable' };
      return { data: rows[0] ?? null, error: null, count, status: 200, statusText: 'OK' };
    }
    return { data: rows, error: null, count, status: 200, statusText: 'OK' };
  }

  /** Rows from SQL → the shape the select asked for, with joins filled in (one query per join). */
  private async shape(table: string, rows: Row[], fields: Field[], path: string): Promise<Row[]> {
    const meta = SCHEMA.tables[table];
    const out: Row[] = rows.map(() => ({}));
    for (const f of fields) {
      if (f.kind === 'star') {
        rows.forEach((r, i) => {
          for (const [c, m] of Object.entries(meta.columns)) out[i][c] = fromDb(m, r[c]);
        });
      } else if (f.kind === 'col') {
        rows.forEach((r, i) => {
          out[i][f.alias ?? f.name] = fromDb(meta.columns[f.name], r[f.name]);
        });
      } else if (f.kind === 'count') {
        rows.forEach((_, i) => (out[i][f.alias] = rows.length));
      }
    }
    for (const f of fields) {
      if (f.kind !== 'rel') continue;
      const key = path ? `${path}.${f.alias}` : f.alias;
      const r = relation(table, f.table, f.hint);
      const keys = [...new Set(rows.map((x) => x[r.localCol]).filter((v) => v !== null && v !== undefined))];
      const filters = this.relFilters[key] ?? this.relFilters[f.table] ?? [];
      const sub = this.relLimits[key] ?? this.relLimits[f.table];
      const onlyCount = f.fields.length === 1 && f.fields[0].kind === 'count';
      let related: Row[] = [];
      if (keys.length) {
        const p = new SqlParts();
        p.params.push(JSON.stringify(keys));
        const conds = [`r.${q(r.remoteCol)} IN (SELECT value FROM json_each(?))`];
        for (const x of filters) conds.push(condition(f.table, 'r', x, p));
        conds.push(...this.innerJoins(f.fields, f.table, 'r', p, key));
        // No order given: as Postgres reads joined rows, through an index that starts with the joining
        // column when there is one (e.g. course weeks by week number), otherwise in stored order.
        const ix = (SCHEMA.tables[f.table].indexes ?? []).find((cols) => cols[0] === r.remoteCol && cols.length > 1);
        const order = sub?.orders.length
          ? ` ORDER BY ${sub.orders.map((o) => `r.${q(o.col)} ${o.asc ? 'ASC' : 'DESC'}`).join(', ')}`
          : ix
            ? ` ORDER BY ${ix.slice(1).map((c) => `r.${q(c)}`).join(', ')}, r.rowid`
            : ' ORDER BY r.rowid';
        related = await this.exec.all(`SELECT r.* FROM ${q(f.table)} r WHERE ${conds.join(' AND ')}${order}`, p.params);
      }
      const shapedRelated = onlyCount ? related : await this.shape(f.table, related, f.fields.length ? f.fields : [{ kind: 'star' }], key);
      const byKey = new Map<unknown, Row[]>();
      related.forEach((x, i) => {
        const k = x[r.remoteCol];
        if (!byKey.has(k)) byKey.set(k, []);
        byKey.get(k)!.push(onlyCount ? x : shapedRelated[i]);
      });
      rows.forEach((x, i) => {
        const list = byKey.get(x[r.localCol]) ?? [];
        if (onlyCount) out[i][f.alias] = [{ count: list.length }];
        else if (r.many) out[i][f.alias] = sub?.limit != null ? list.slice(0, sub.limit) : list;
        else out[i][f.alias] = list[0] ?? null;
      });
    }
    return out;
  }
}

export type Rpc = (name: string, args: Row) => Promise<Result<unknown>>;

/** The client: db.from('table')… and db.rpc('name', args). */
export function makeClient(exec: Executor, rpc?: Rpc) {
  return {
    from: (table: string) => new QueryBuilder(exec, table),
    rpc: (name: string, args: Row = {}) => (rpc ? rpc(name, args) : Promise.resolve({ data: null, error: { message: `Unknown function ${name}`, code: '42883' }, count: null, status: 404, statusText: 'Not Found' } as Result<unknown>)),
    exec,
  };
}
export type Db = ReturnType<typeof makeClient>;
