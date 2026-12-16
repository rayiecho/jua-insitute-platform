import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { D1 } from '@/lib/db/d1';
import { randomToken } from './jua';

/**
 * Google sign-in for Jua's own sign-in (OpenID Connect, code flow with PKCE). The Google OAuth client
 * is GOOGLE_SIGNIN_CLIENT_ID / GOOGLE_SIGNIN_CLIENT_SECRET (Cloudflare secrets); its allowed redirect
 * URIs must include https://<each Jua host>/auth/google/callback.
 */
type Env = { DB?: D1; GOOGLE_SIGNIN_CLIENT_ID?: string; GOOGLE_SIGNIN_CLIENT_SECRET?: string };
async function env() {
  const { env: e } = await getCloudflareContext({ async: true });
  return e as unknown as Env;
}
const b64url = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function googleConfigured() {
  const e = await env();
  return Boolean(e.GOOGLE_SIGNIN_CLIENT_ID && e.GOOGLE_SIGNIN_CLIENT_SECRET);
}

/** The Google address to send the browser to. */
export async function googleStart(origin: string, next: string) {
  const e = await env();
  if (!e.DB || !e.GOOGLE_SIGNIN_CLIENT_ID) throw new Error('Google sign-in is not set up yet.');
  const state = randomToken(24);
  const verifier = randomToken(48);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const t = Math.floor(Date.now() / 1000);
  await e.DB.prepare('DELETE FROM auth_oauth WHERE expires_at < ?').bind(t).all();
  await e.DB.prepare('INSERT INTO auth_oauth (state, verifier, next, expires_at) VALUES (?, ?, ?, ?)').bind(state, verifier, next || null, t + 600).all();
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({
    client_id: e.GOOGLE_SIGNIN_CLIENT_ID,
    redirect_uri: `${origin}/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return u.toString();
}

/** Finishes Google sign-in: the verified email and name, and where to go next. */
export async function googleFinish(origin: string, code: string, state: string) {
  const e = await env();
  if (!e.DB || !e.GOOGLE_SIGNIN_CLIENT_ID || !e.GOOGLE_SIGNIN_CLIENT_SECRET) throw new Error('Google sign-in is not set up yet.');
  const row = (await e.DB.prepare('SELECT verifier, next, expires_at FROM auth_oauth WHERE state = ?').bind(state).all<{ verifier: string; next: string | null; expires_at: number }>()).results[0];
  await e.DB.prepare('DELETE FROM auth_oauth WHERE state = ?').bind(state).all();
  if (!row || row.expires_at < Date.now() / 1000) throw new Error('This sign-in took too long. Please try again.');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: e.GOOGLE_SIGNIN_CLIENT_ID,
      client_secret: e.GOOGLE_SIGNIN_CLIENT_SECRET,
      redirect_uri: `${origin}/auth/google/callback`,
      grant_type: 'authorization_code',
      code_verifier: row.verifier,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as { id_token?: string; error_description?: string; error?: string };
  if (!res.ok || !data.id_token) throw new Error(data.error_description ?? data.error ?? `Google answered ${res.status}`);
  // The ID token came straight from Google's token endpoint over TLS, so its contents can be trusted
  // (OpenID Connect Core 3.1.3.7); the audience and issuer are still checked.
  const p = data.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p + '='.repeat((4 - (p.length % 4)) % 4)), (c) => c.charCodeAt(0)))) as {
    aud?: string; iss?: string; email?: string; email_verified?: boolean; name?: string; given_name?: string; family_name?: string; picture?: string;
  };
  if (claims.aud !== e.GOOGLE_SIGNIN_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(claims.iss ?? '')) throw new Error('Google sign-in could not be checked.');
  if (!claims.email || !claims.email_verified) throw new Error('Your Google account has no confirmed email address.');
  return {
    email: claims.email.toLowerCase(),
    meta: { full_name: claims.name ?? '', name: claims.name ?? '', first_name: claims.given_name ?? '', last_name: claims.family_name ?? '', avatar_url: claims.picture ?? '' },
    next: row.next ?? '',
  };
}
