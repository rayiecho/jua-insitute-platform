import { verifyOffline } from './offline';
import { createSession, userById } from './jua';

/**
 * Moving a sign-in over from Supabase (once, after the move to Cloudflare). A browser signed in
 * before the move holds Supabase's cookie "sb-<project>-auth-token" (sometimes split into .0, .1, …).
 * Its access token is checked with Supabase's PUBLIC key (lib/auth/offline.ts), so it cannot be
 * forged; if it belongs to a Jua account and is not older than 60 days, the browser gets a Jua
 * session instead, and the Supabase cookies are cleared. Nobody has to sign in again.
 */
const CARRY_GRACE = 60 * 86400;

type CookieLike = { name: string; value: string };
export const supabaseCookieNames = (all: CookieLike[]) => all.filter((c) => /^sb-[a-z0-9]+-auth-token(\.\d+)?$/.test(c.name)).map((c) => c.name);

/** The access token inside Supabase's cookie(s), or null. */
export function supabaseAccessToken(all: CookieLike[]): string | null {
  const parts = all
    .filter((c) => /^sb-[a-z0-9]+-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => Number(a.name.split('.').pop() ?? 0) - Number(b.name.split('.').pop() ?? 0) || a.name.localeCompare(b.name));
  if (!parts.length) return null;
  let raw = parts.map((c) => c.value).join('');
  try {
    raw = decodeURIComponent(raw);
  } catch {
    /* already plain */
  }
  try {
    if (raw.startsWith('base64-')) {
      const t = raw.slice(7).replace(/-/g, '+').replace(/_/g, '/');
      raw = new TextDecoder().decode(Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)));
    }
    const v = JSON.parse(raw) as { access_token?: string } | [string, ...unknown[]];
    return Array.isArray(v) ? (typeof v[0] === 'string' ? v[0] : null) : (v.access_token ?? null);
  } catch {
    return null;
  }
}

/** A Jua session token for the Supabase sign-in this browser holds, or null. */
export async function carryOver(all: CookieLike[], userAgent?: string | null): Promise<string | null> {
  const token = supabaseAccessToken(all);
  if (!token) return null;
  const claims = await verifyOffline(token, Date.now() / 1000, CARRY_GRACE);
  if (!claims?.sub) return null;
  const user = await userById(claims.sub);
  if (!user) return null;
  return createSession(user.id, userAgent);
}
