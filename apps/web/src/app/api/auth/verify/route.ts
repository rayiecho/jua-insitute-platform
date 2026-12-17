import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { createSession, setSessionCookies, verifyCode } from '@/lib/auth/jua';
import { cookieDomainFor } from '@/lib/server/cookie-domain';

/** Checks a sign-in code and signs this browser in (the session cookie is set here). Body: { email, code }. */
export async function POST(request: Request) {
  if (await rateLimited(request, 'auth-verify', 20, 10 * 60_000)) return NextResponse.json({ error: 'Too many tries. Please wait a few minutes.' }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const code = typeof b.code === 'string' ? b.code.trim() : '';
  const r = await verifyCode(email, code);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  const token = await createSession(r.user.id, request.headers.get('user-agent'));
  const res = NextResponse.json({ ok: true, user: { id: r.user.id, email: r.user.email } });
  setSessionCookies(res.cookies, cookieDomainFor(request.headers.get('host')), token);
  return res;
}
