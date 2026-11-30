import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Keeps the auth session cookie refreshed on every request — Server
// Components can't write cookies themselves (Next.js restriction), so
// without this, sessions would silently expire instead of auto-refreshing.
//
// Google sign-in returns to /auth/callback, which exchanges the code and
// reports any failure. A token that arrives as a URL fragment (#access_token=)
// is handled in the browser by components/auth/AuthHashHandler.tsx.
export async function updateSession(request: NextRequest) {
  const response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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

  return response;
}
