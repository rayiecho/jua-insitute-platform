import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { APP_HOST, APP_ORIGIN, SITE_ORIGIN } from '@/lib/supabase/cookie-domain';

/** The public website's pages: on the learning app they open on juainstitute.tech. */
const SITE_PAGES = ['/about', '/programs', '/hubs', '/get-involved', '/faq', '/contact', '/apply', '/support', '/careers', '/volunteer', '/financial-aid', '/programme', '/assess', '/enroll', '/p'];
/** Learner pages: on juainstitute.tech they open in the learning app. */
const APP_PAGES = ['/dashboard', '/learn', '/install'];
const startsWithAny = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);
  // A redirect from the session step (a sign-in code that landed on "/") goes first.
  if (response.headers.get('location')) return response;
  const host = (request.headers.get('host') ?? '').split(':')[0].toLowerCase();
  const { pathname, search } = request.nextUrl;
  // Redirects keep the session cookies this request refreshed or moved (see updateSession).
  const go = (url: string | URL, status?: number) => {
    const r = NextResponse.redirect(url, status);
    for (const c of response.headers.getSetCookie()) r.headers.append('Set-Cookie', c);
    return r;
  };

  // elearn.juainstitute.tech: the learning app only.
  if (host === APP_HOST) {
    if (pathname === '/') return go(`${APP_ORIGIN}/dashboard`);
    if (startsWithAny(pathname, SITE_PAGES)) return go(`${SITE_ORIGIN}${pathname}${search}`);
  }
  // juainstitute.tech: learner pages (and learner sign-in) move to the learning app. Staff areas stay here.
  if (host === 'juainstitute.tech' || host === 'www.juainstitute.tech') {
    const next = request.nextUrl.searchParams.get('next') ?? '';
    const staffLogin = pathname === '/login' && /^\/(admin|facilitator)/.test(next);
    if (startsWithAny(pathname, APP_PAGES) || (pathname === '/login' && !staffLogin)) return go(`${APP_ORIGIN}${pathname}${search}`, 308);
  }

  // The site also answers on its old workers.dev address: keep that copy out of search, so
  // Google and AI assistants only know juainstitute.tech (login links that use it keep working).
  if (host.endsWith('.workers.dev')) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  matcher: [
    // Skip static assets and Next.js internals — no session refresh needed there.
    '/((?!_next/static|_next/image|favicon.ico|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest)$).*)',
  ],
};
