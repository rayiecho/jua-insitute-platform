import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { googleFinish } from '@/lib/auth/google';
import { createSession, ensureUser, setSessionCookies } from '@/lib/auth/jua';
import { provisionAndVerify } from '@/lib/auth/provision';
import { staffAccess } from '@/lib/auth/guards';
import { isStaffAccess } from '@/lib/auth/roles';
import { cookieDomainFor } from '@/lib/supabase/cookie-domain';
import { createAdminClient } from '@/lib/supabase/admin';

const NEXT_COOKIE = 'auth_next';

/** Where Google returns after Jua's own Google sign-in (see /auth/callback for the Supabase one). */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const store = await cookies();
  const stashed = decodeURIComponent(store.get(NEXT_COOKIE)?.value ?? '');
  const fail = (msg: string, next = stashed) => NextResponse.redirect(`${origin}${next.startsWith('/admin') ? '/admin/login' : '/login'}?authError=${encodeURIComponent(msg)}`);

  const oauthError = searchParams.get('error_description') ?? searchParams.get('error');
  if (oauthError) return fail(`Google sign-in was not completed: ${oauthError}`);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  if (!code || !state) return fail('Google sign-in did not return a code. Please try again.');

  let g: Awaited<ReturnType<typeof googleFinish>>;
  try {
    g = await googleFinish(origin, code, state);
  } catch (e) {
    return fail(`Sign-in could not be completed: ${e instanceof Error ? e.message : String(e)}`);
  }
  const safeNext = /^\/(?![/\\])/.test(g.next) ? g.next : '';
  const { user } = await ensureUser(g.email, g.meta);
  const token = await createSession(user.id, request.headers.get('user-agent'));
  const go = (path: string) => {
    const res = NextResponse.redirect(`${origin}${path}`);
    setSessionCookies(res.cookies, cookieDomainFor(request.headers.get('host')), token);
    res.cookies.set(NEXT_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
  };

  // The staff account skips learner set-up and always lands in the staff area.
  if (isStaffAccess(await staffAccess(user.email))) return go('/admin');
  const { redirectTo, error } = await provisionAndVerify(createAdminClient(), user);
  if (error) return fail(`Signed in, but your learner profile could not be set up: ${error}`, safeNext);
  return go(redirectTo ?? (safeNext || '/dashboard'));
}
