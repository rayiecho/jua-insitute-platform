import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, endSession, setSessionCookies } from '@/lib/auth/jua';
import { cookieDomainFor } from '@/lib/server/cookie-domain';

/** Signs this browser out. */
export async function POST(request: Request) {
  const res = NextResponse.json({ ok: true });
  await endSession((await cookies()).get(SESSION_COOKIE)?.value).catch(() => undefined);
  setSessionCookies(res.cookies, cookieDomainFor(request.headers.get('host')), null);
  return res;
}
