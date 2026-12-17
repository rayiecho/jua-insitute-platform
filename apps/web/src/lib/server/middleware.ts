import { NextResponse, type NextRequest } from 'next/server';
import { cookieDomainFor } from './cookie-domain';
import { SESSION_COOKIE, setSessionCookies } from '@/lib/auth/jua';
import { carryOver, supabaseCookieNames } from '@/lib/auth/carry';

/**
 * Runs before every page. Jua's session cookie needs no refreshing (it is checked where it is used),
 * so the only job left is for a browser that still holds a sign-in from before the move to Cloudflare:
 * it gets a Jua session once (lib/auth/carry.ts, checked with Supabase's public key, which needs no
 * Supabase account), and the old cookies are cleared. Nobody who was signed in has to sign in again.
 */
export async function updateSession(request: NextRequest) {
  const domain = cookieDomainFor(request.headers.get('host'));
  const all = request.cookies.getAll();
  const old = supabaseCookieNames(all);
  if (!old.length) return NextResponse.next({ request });
  let token: string | null = null;
  if (!request.cookies.get(SESSION_COOKIE)) {
    token = await carryOver(all, request.headers.get('user-agent')).catch(() => null);
    // The pages this request reaches see the new session at once.
    if (token) request.cookies.set(SESSION_COOKIE, token);
  }
  const response = NextResponse.next({ request });
  if (token) setSessionCookies(response.cookies, domain, token);
  // The old cookies go, on the shared domain and host-only.
  for (const name of old) {
    response.headers.append('Set-Cookie', `${name}=; Path=/; Max-Age=0; SameSite=Lax; Secure${domain ? `; Domain=${domain}` : ''}`);
    if (domain) response.headers.append('Set-Cookie', `${name}=; Path=/; Max-Age=0; SameSite=Lax; Secure`);
  }
  return response;
}
