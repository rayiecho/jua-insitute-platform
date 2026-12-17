/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Types for Jua's database client and signed-in people (Cloudflare D1, lib/db; sign-in, lib/auth/jua.ts).
 *
 * JuaDb is what createAdminClient() returns: db.from('table').select(…).eq(…), db.rpc(…),
 * db.storage.from(…), db.auth.admin.…  There are no generated table types, so rows are `any`, the same
 * shapes the code was written against: a query gives a list of rows, .single() / .maybeSingle() one row,
 * a write without .select() gives no rows.
 */
export type DbError = { message: string; code?: string; details?: string; hint?: string };
export type DbResult<T> = { data: T | null; error: DbError | null; count: number | null; status: number; statusText: string };

type CountOpt = { count?: 'exact' | 'planned' | 'estimated'; head?: boolean };
type Foreign = { foreignTable?: string; referencedTable?: string };

export interface Query<T = any[]> extends PromiseLike<DbResult<T>> {
  select(columns?: string, opt?: CountOpt): Query<any[]>;
  eq(column: string, value: unknown): Query<T>;
  neq(column: string, value: unknown): Query<T>;
  gt(column: string, value: unknown): Query<T>;
  gte(column: string, value: unknown): Query<T>;
  lt(column: string, value: unknown): Query<T>;
  lte(column: string, value: unknown): Query<T>;
  in(column: string, values: readonly unknown[]): Query<T>;
  is(column: string, value: unknown): Query<T>;
  like(column: string, pattern: string): Query<T>;
  ilike(column: string, pattern: string): Query<T>;
  not(column: string, operator: string, value: unknown): Query<T>;
  match(query: Record<string, unknown>): Query<T>;
  filter(column: string, operator: string, value: unknown): Query<T>;
  or(filters: string, opt?: Foreign): Query<T>;
  textSearch(column: string, query: string, opt?: Record<string, unknown>): Query<T>;
  order(column: string, opt?: { ascending?: boolean; nullsFirst?: boolean } & Foreign): Query<T>;
  limit(n: number, opt?: Foreign): Query<T>;
  range(from: number, to: number): Query<T>;
  single<R = any>(): Query<R>;
  maybeSingle<R = any>(): Query<R>;
  abortSignal(signal: AbortSignal): Query<T>;
  throwOnError(): Query<T>;
}

export interface Table {
  select(columns?: string, opt?: CountOpt): Query<any[]>;
  insert(values: Record<string, unknown> | Record<string, unknown>[], opt?: CountOpt): Query<null>;
  upsert(values: Record<string, unknown> | Record<string, unknown>[], opt?: { onConflict?: string; ignoreDuplicates?: boolean } & CountOpt): Query<null>;
  update(values: Record<string, unknown>, opt?: CountOpt): Query<null>;
  delete(opt?: CountOpt): Query<null>;
}

export type JuaDb = {
  from(table: string): Table;
  rpc(name: string, args?: Record<string, unknown>): PromiseLike<DbResult<any>>;
  /** Files (lib/files.ts). */
  storage: any;
  /** Sign-in accounts (lib/server/admin.ts authAdmin) or, on the session client, who is signed in. */
  auth: any;
};

/** A person who can sign in (auth_users), in the shape the app has always used. */
export type AuthUser = {
  id: string;
  email?: string;
  aud?: string;
  role?: string;
  created_at: string;
  last_sign_in_at?: string;
  email_confirmed_at?: string;
  confirmed_at?: string;
  user_metadata: Record<string, any>;
  app_metadata: Record<string, any>;
  identities?: unknown[];
};
