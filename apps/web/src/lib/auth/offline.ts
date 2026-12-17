import type { AuthUser } from '@/lib/db/types';

/**
 * Staying signed in while Supabase's sign-in service cannot be reached (maintenance, an outage).
 *
 * Normally every request asks Supabase who is signed in. When Supabase does not answer, the site
 * checks the sign-in token the learner's browser already holds, using Supabase's PUBLIC key for this
 * project (ES256): a token that verifies was really issued by Supabase, so nobody can fake one. Only
 * used when Supabase is unreachable; a token past its expiry is accepted for a few hours only then.
 *
 * Key from https://<project>.supabase.co/auth/v1/.well-known/jwks.json (fetched 2026-12-13). If
 * Supabase rotates its signing key, this fallback simply stops working (people would be signed out
 * during an outage, as before) until the new public key is put here.
 */
const SUPABASE_JWKS: (JsonWebKey & { kid: string })[] = [
  { kty: 'EC', crv: 'P-256', x: 'llB3EBAzB9j8UU9k7EOHtJMHy6v4rUHJmXUfbFnIzaM', y: '5qb9i_BLSMgfv1YYiAWbSQ9LC3Vqw68wH4GIYqlHJT0', kid: 'f74222bc-0bbb-4671-b858-719a21aec7db' },
];
const GRACE_SECONDS = 6 * 3600;

const fromB64u = (s: string) => {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0));
};

type Claims = { sub: string; email?: string; exp: number; aud?: string; role?: string; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> };

/** The token's claims when its signature is Supabase's and it has not long expired; otherwise null. */
export async function verifyOffline(token: string, now = Date.now() / 1000, grace = GRACE_SECONDS): Promise<Claims | null> {
  try {
    const [h, p, s] = token.split('.');
    if (!h || !p || !s) return null;
    const header = JSON.parse(new TextDecoder().decode(fromB64u(h))) as { alg?: string; kid?: string };
    const jwk = SUPABASE_JWKS.find((k) => k.kid === header.kid);
    if (header.alg !== 'ES256' || !jwk) return null;
    const { kid: _kid, ...pub } = jwk;
    void _kid;
    const key = await crypto.subtle.importKey('jwk', pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromB64u(s), new TextEncoder().encode(`${h}.${p}`));
    if (!ok) return null;
    const claims = JSON.parse(new TextDecoder().decode(fromB64u(p))) as Claims;
    if (!claims.sub || claims.role !== 'authenticated' || !claims.exp || claims.exp + grace < now) return null;
    return claims;
  } catch {
    return null;
  }
}

/** The signed-in person from verified claims, shaped like Supabase's user. */
export const userFromClaims = (c: Claims) =>
  ({ id: c.sub, email: c.email, aud: c.aud ?? 'authenticated', role: c.role, app_metadata: c.app_metadata ?? {}, user_metadata: c.user_metadata ?? {}, created_at: '' }) as unknown as AuthUser;

/** Did Supabase fail to answer (as opposed to saying "nobody is signed in")? */
export const authUnreachable = (e: unknown) => {
  const err = e as { name?: string; status?: number; message?: string } | null;
  if (!err) return false;
  return err.name === 'AuthRetryableFetchError' || err.status === 0 || (typeof err.status === 'number' && err.status >= 500) || /fetch failed|network|timed? ?out|abort/i.test(err.message ?? '');
};
