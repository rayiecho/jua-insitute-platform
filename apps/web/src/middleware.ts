import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { ADMIN_HOST, ADMIN_ORIGIN, APP_HOST, APP_ORIGIN, SITE_ORIGIN } from '@/lib/supabase/cookie-domain';

/** The public website's pages: on the learning app they open on juainstitute.tech. */
const SITE_PAGES = ['/about', '/programs', '/hubs', '/get-involved', '/faq', '/contact', '/apply', '/support', '/careers', '/volunteer', '/financial-aid', '/scholarships', '/programme', '/assess', '/enroll', '/p'];
/** Learner pages: on juainstitute.tech they open in the learning app. */
const APP_PAGES = ['/dashboard', '/learn', '/install'];
/** Staff pages: they open on admins.juainstitute.tech. */
const STAFF_PAGES = ['/admin', '/facilitator', '/review'];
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

  const prod = host === APP_HOST || host === ADMIN_HOST || host === 'juainstitute.tech' || host === 'www.juainstitute.tech';

  // admins.juainstitute.tech: the staff website only (admin area, facilitators, reviewers), never indexed.
  if (host === ADMIN_HOST) {
    if (pathname === '/' || pathname === '/login') return go(`${ADMIN_ORIGIN}/admin${pathname === '/login' ? '/login' : ''}`);
    if (startsWithAny(pathname, SITE_PAGES)) return go(`${SITE_ORIGIN}${pathname}${search}`);
    if (startsWithAny(pathname, APP_PAGES)) return go(`${APP_ORIGIN}${pathname}${search}`);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }
  // Everywhere else on the domain, staff pages move to the staff website.
  if (prod && startsWithAny(pathname, STAFF_PAGES)) return go(`${ADMIN_ORIGIN}${pathname}${search}`, 308);
  // Staff who follow an old link to the learner sign-in go to the staff sign-in.
  if (prod && pathname === '/login' && /^\/(admin|facilitator|review)/.test(request.nextUrl.searchParams.get('next') ?? '')) return go(`${ADMIN_ORIGIN}/admin/login`);

  // elearn.juainstitute.tech: the learning app only.
  if (host === APP_HOST) {
    if (pathname === '/') return go(`${APP_ORIGIN}/dashboard`);
    if (startsWithAny(pathname, SITE_PAGES)) return go(`${SITE_ORIGIN}${pathname}${search}`);
  }
  // juainstitute.tech: learner pages (and learner sign-in) move to the learning app.
  if (host === 'juainstitute.tech' || host === 'www.juainstitute.tech') {
    if (startsWithAny(pathname, APP_PAGES) || pathname === '/login') return go(`${APP_ORIGIN}${pathname}${search}`, 308);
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
