import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { AuthUser } from '@/lib/db/types';
import type { D1 } from '@/lib/db/d1';
import { sendEmail } from '@/lib/email/send';

/**
 * Jua's own sign-in (replaces Supabase Auth once JUA_STORE is "cloudflare"; tables in packages/d1/auth.sql).
 *
 *  - A 6-digit code by email (Amazon SES), valid 15 minutes, 5 tries, at most 5 codes an hour per address.
 *  - Google sign-in (lib/auth/google.ts).
 *  - A signed-in browser holds a random token in the httpOnly cookie "jua_session" (shared by
 *    juainstitute.tech, elearn. and admins.); the database keeps only its SHA-256, so a leaked
 *    database cannot sign anyone in. Sessions last 180 days from the last visit; signing out ends one.
 *  - The same user ids as Supabase Auth. A browser still holding a Supabase sign-in is moved over once
 *    (lib/auth/carry.ts), so nobody is signed out by the move.
 */
export const SESSION_COOKIE = 'jua_session';
/** A readable marker (no secret in it) so the browser only asks who is signed in when someone is. */
export const HINT_COOKIE = 'jua_in';
export const SESSION_DAYS = 180;
const CODE_MINUTES = 15;
const MAX_TRIES = 5;
const MAX_CODES_PER_HOUR = 5;

type Env = { DB?: D1; APP_SECRET?: string };
async function env() {
  const { env: e } = await getCloudflareContext({ async: true });
  const x = e as unknown as Env;
  if (!x.DB) throw new Error('The database is not connected here.');
  return x as Required<Pick<Env, 'DB'>> & Env;
}
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const randomToken = (bytes = 32) => b64url(crypto.getRandomValues(new Uint8Array(bytes)));
const now = () => Math.floor(Date.now() / 1000);
export const normEmail = (e: string) => e.trim().toLowerCase();
export const validEmail = (e: string) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e) && e.length <= 254;

async function codeHash(email: string, code: string) {
  const secret = (await env()).APP_SECRET;
  if (!secret || secret.length < 32) throw new Error('APP_SECRET is not set.');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(`jua-code-v1|${email}|${code}`)));
}
/** Same length, compared without early exit. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// ---- users ----------------------------------------------------------------------------------------
type UserRow = { id: string; email: string; created_at: string; last_sign_in_at: string | null; email_confirmed_at: string | null; user_metadata: string; app_metadata: string };
const parse = (s: string | null) => {
  try {
    return s ? (JSON.parse(s) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
/** A user shaped like Supabase's, so every page that reads one keeps working. */
export const toUser = (r: UserRow) =>
  ({
    id: r.id,
    email: r.email,
    aud: 'authenticated',
    role: 'authenticated',
    created_at: r.created_at,
    last_sign_in_at: r.last_sign_in_at ?? undefined,
    email_confirmed_at: r.email_confirmed_at ?? undefined,
    confirmed_at: r.email_confirmed_at ?? undefined,
    user_metadata: parse(r.user_metadata),
    app_metadata: { provider: 'email', ...parse(r.app_metadata) },
    identities: [],
  }) as unknown as AuthUser;

export async function userByEmail(email: string) {
  const { DB } = await env();
  const r = await DB.prepare('SELECT * FROM auth_users WHERE lower(email) = ?').bind(normEmail(email)).all<UserRow>();
  return r.results[0] ? toUser(r.results[0]) : null;
}
export async function userById(id: string) {
  const { DB } = await env();
  const r = await DB.prepare('SELECT * FROM auth_users WHERE id = ?').bind(id).all<UserRow>();
  return r.results[0] ? toUser(r.results[0]) : null;
}
/** The user with this email, made if new. Metadata given is added to what is there (new keys only). */
export async function ensureUser(email: string, meta: Record<string, unknown> = {}, confirmed = true) {
  const { DB } = await env();
  const e = normEmail(email);
  const at = new Date().toISOString();
  const existing = await userByEmail(e);
  if (existing) {
    const merged = { ...meta, ...(existing.user_metadata ?? {}) };
    await DB.prepare('UPDATE auth_users SET user_metadata = ?, email_confirmed_at = COALESCE(email_confirmed_at, ?) WHERE id = ?')
      .bind(JSON.stringify(merged), confirmed ? at : null, existing.id)
      .all();
    return { user: (await userById(existing.id))!, created: false };
  }
  const id = crypto.randomUUID();
  await DB.prepare('INSERT INTO auth_users (id, email, created_at, email_confirmed_at, user_metadata) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .bind(id, e, at, confirmed ? at : null, JSON.stringify(meta))
    .all();
  return { user: (await userByEmail(e))!, created: true };
}
export async function deleteUser(id: string) {
  const { DB } = await env();
  await DB.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(id).all();
  await DB.prepare('DELETE FROM auth_users WHERE id = ?').bind(id).all();
}
export async function listUsers(page: number, perPage: number) {
  const { DB } = await env();
  const r = await DB.prepare('SELECT * FROM auth_users ORDER BY created_at LIMIT ? OFFSET ?').bind(perPage, (page - 1) * perPage).all<UserRow>();
  return r.results.map(toUser);
}

// ---- codes ----------------------------------------------------------------------------------------
export type CodeResult = { ok: true } | { ok: false; error: string; status: number };

/** Makes a code for this address and emails it. `meta` (first and last name) is kept for the new account. */
export async function sendCode(emailIn: string, meta: Record<string, unknown> = {}): Promise<CodeResult> {
  const email = normEmail(emailIn);
  if (!validEmail(email)) return { ok: false, error: 'Please enter a valid email address.', status: 400 };
  const { DB } = await env();
  const t = now();
  const prev = (await DB.prepare('SELECT sent_count, window_start FROM auth_codes WHERE email = ?').bind(email).all<{ sent_count: number; window_start: number }>()).results[0];
  const fresh = !prev || t - prev.window_start > 3600;
  if (!fresh && prev.sent_count >= MAX_CODES_PER_HOUR) return { ok: false, error: 'Too many codes for this email. Please wait an hour, then try again.', status: 429 };
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
  const cleanMeta = Object.fromEntries(Object.entries(meta).filter(([k, v]) => ['first_name', 'last_name', 'full_name'].includes(k) && typeof v === 'string').map(([k, v]) => [k, String(v).slice(0, 80)]));
  await DB.prepare(
    `INSERT INTO auth_codes (email, code_hash, expires_at, attempts, sent_count, window_start, meta) VALUES (?, ?, ?, 0, 1, ?, ?)
     ON CONFLICT (email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0,
       sent_count = CASE WHEN ? THEN 1 ELSE auth_codes.sent_count + 1 END,
       window_start = CASE WHEN ? THEN excluded.window_start ELSE auth_codes.window_start END, meta = excluded.meta`,
  )
    .bind(email, await codeHash(email, code), t + CODE_MINUTES * 60, t, JSON.stringify(cleanMeta), fresh ? 1 : 0, fresh ? 1 : 0)
    .all();
  try {
    await sendEmail({ to: email, subject: `${code} is your Jua Institute sign-in code`, text: codeEmail(code) });
  } catch (e) {
    console.error('sign-in code email failed', e instanceof Error ? e.message : e);
    return { ok: false, error: 'We could not send the email just now. Please try again in a minute.', status: 502 };
  }
  return { ok: true };
}

export const codeEmail = (code: string) => `Hello,

Your Jua Institute sign-in code is:

${code}

Type it on the sign-in page to continue. It works for ${CODE_MINUTES} minutes, and only once.

If you did not ask to sign in, you can ignore this email: nobody can sign in without the code.

Jua Institute`;

/** Checks the code; on success the account exists (made if new) and the code is used up. */
export async function verifyCode(emailIn: string, codeIn: string): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string; status: number }> {
  const email = normEmail(emailIn);
  const code = codeIn.replace(/\D/g, '');
  const bad = { ok: false as const, error: 'That code is wrong or has expired. Check the latest email, or send a new code.', status: 400 };
  if (!validEmail(email) || code.length !== 6) return bad;
  const { DB } = await env();
  const row = (await DB.prepare('SELECT code_hash, expires_at, attempts, meta FROM auth_codes WHERE email = ?').bind(email).all<{ code_hash: string; expires_at: number; attempts: number; meta: string }>()).results[0];
  if (!row || row.expires_at < now()) return bad;
  if (row.attempts >= MAX_TRIES) return { ok: false, error: 'Too many wrong tries. Please send a new code.', status: 429 };
  // Count the try first, so parallel guesses cannot get more than five.
  await DB.prepare('UPDATE auth_codes SET attempts = attempts + 1 WHERE email = ?').bind(email).all();
  if (!same(row.code_hash, await codeHash(email, code))) return bad;
  await DB.prepare('DELETE FROM auth_codes WHERE email = ?').bind(email).all();
  const { user } = await ensureUser(email, parse(row.meta));
  return { ok: true, user };
}

// ---- sessions -------------------------------------------------------------------------------------
/** A new session for this user; returns the token for the cookie. */
export async function createSession(userId: string, userAgent?: string | null) {
  const { DB } = await env();
  const token = randomToken();
  const t = now();
  await DB.prepare('INSERT INTO auth_sessions (id, user_id, created_at, expires_at, last_seen_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(await sha256(token), userId, new Date().toISOString(), t + SESSION_DAYS * 86400, t, (userAgent ?? '').slice(0, 300) || null)
    .all();
  await DB.prepare('UPDATE auth_users SET last_sign_in_at = ? WHERE id = ?').bind(new Date().toISOString(), userId).all();
  return token;
}
/** The signed-in user for a session token, or null. A session in use is extended (at most once a day). */
export async function userForToken(token: string | null | undefined): Promise<AuthUser | null> {
  if (!token || token.length < 20 || token.length > 100) return null;
  const { DB } = await env();
  const id = await sha256(token);
  const r = (
    await DB.prepare('SELECT u.*, s.expires_at AS s_exp, s.last_seen_at AS s_seen FROM auth_sessions s JOIN auth_users u ON u.id = s.user_id WHERE s.id = ?')
      .bind(id)
      .all<UserRow & { s_exp: number; s_seen: number }>()
  ).results[0];
  const t = now();
  if (!r || r.s_exp < t) return null;
  if (t - r.s_seen > 86400) await DB.prepare('UPDATE auth_sessions SET last_seen_at = ?, expires_at = ? WHERE id = ?').bind(t, t + SESSION_DAYS * 86400, id).all();
  return toUser(r);
}
export async function endSession(token: string | null | undefined) {
  if (!token) return;
  const { DB } = await env();
  await DB.prepare('DELETE FROM auth_sessions WHERE id = ?').bind(await sha256(token)).all();
}

/** Cookie settings: shared by juainstitute.tech and its subdomains on production, host-only elsewhere. */
export function sessionCookie(domain: string | undefined, maxAgeSeconds = SESSION_DAYS * 86400) {
  return { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/', maxAge: maxAgeSeconds, ...(domain ? { domain } : {}) };
}
type CookieJar = { set(name: string, value: string, opts: Record<string, unknown>): unknown };
/** Sets (token) or clears (null) the session cookie and its marker. */
export function setSessionCookies(jar: CookieJar, domain: string | undefined, token: string | null) {
  const age = token ? SESSION_DAYS * 86400 : 0;
  jar.set(SESSION_COOKIE, token ?? '', sessionCookie(domain, age));
  jar.set(HINT_COOKIE, token ? '1' : '', { ...sessionCookie(domain, age), httpOnly: false });
}
