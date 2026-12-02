import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);
  // The site also answers on its old workers.dev address: keep that copy out of search, so
  // Google and AI assistants only know juainstitute.tech (login links that use it keep working).
  if (request.nextUrl.hostname.endsWith('.workers.dev')) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  matcher: [
    // Skip static assets and Next.js internals — no session refresh needed there.
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
