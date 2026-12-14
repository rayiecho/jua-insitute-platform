import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { cookieDomainFor } from './cookie-domain';

// Keeps the auth session cookie refreshed on every request — Server
// Components can't write cookies themselves (Next.js restriction), so
// without this, sessions would silently expire instead of auto-refreshing.
//
// Google sign-in returns to /auth/callback, which exchanges the code and
// reports any failure. A token that arrives as a URL fragment (#access_token=)
// is handled in the browser by components/auth/AuthHashHandler.tsx.
export async function updateSession(request: NextRequest) {
  const response = NextResponse.next({ request });
  const domain = cookieDomainFor(request.headers.get('host'));

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Runs before every page: a Supabase that does not answer must not hold up the site (5 seconds).
      global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(5_000) }) },
      cookieOptions: domain ? { domain } : undefined,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // A sign-in code that lands on the home page (Supabase falls back to the Site URL when
  // the requested return address is not allowed) is handed to /auth/callback, which signs
  // in properly and shows any error. Codes on every other path belong to their own route
  // (/auth/callback itself, the YouTube connect callback, ...) and must be left alone:
  // using them here consumed Google's code and sent people silently back to the start.
  const code = request.nextUrl.searchParams.get('code');
  if (code && request.nextUrl.pathname === '/') {
    const target = new URL('/auth/callback', request.url);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target);
  }

  // Must call getUser() (not just getSession()) — this is what actually
  // triggers the refresh and re-validates the token against Supabase.
  await supabase.auth.getUser();

  // Move a sign-in made before the shared domain (host-only cookies on juainstitute.tech) to the
  // parent domain once, so it works on elearn.juainstitute.tech too and nobody is signed out.
  if (domain && !request.cookies.get('jua_ck')) {
    const old = request.cookies.getAll().filter((c) => c.name.startsWith('sb-'));
    for (const c of old) if (!response.cookies.get(c.name)) response.cookies.set(c.name, c.value, { domain, path: '/', sameSite: 'lax', secure: true, maxAge: 400 * 86_400 });
    response.cookies.set('jua_ck', '1', { domain, path: '/', sameSite: 'lax', secure: true, maxAge: 400 * 86_400 });
    // The host-only copies go (a separate header: the cookie store keeps one entry per name).
    for (const c of old) response.headers.append('Set-Cookie', `${c.name}=; Path=/; Max-Age=0; SameSite=Lax; Secure`);
  }

  return response;
}
