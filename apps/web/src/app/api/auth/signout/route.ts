import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, endSession, setSessionCookies } from '@/lib/auth/jua';
import { cookieDomainFor } from '@/lib/supabase/cookie-domain';
import { onCloudflareStore } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/** Signs this browser out. */
export async function POST(request: Request) {
  const res = NextResponse.json({ ok: true });
  if (onCloudflareStore()) {
    await endSession((await cookies()).get(SESSION_COOKIE)?.value).catch(() => undefined);
    setSessionCookies(res.cookies, cookieDomainFor(request.headers.get('host')), null);
    return res;
  }
  await (await createServerSupabaseClient()).auth.signOut();
  return res;
}
