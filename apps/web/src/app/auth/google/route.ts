import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { googleStart } from '@/lib/auth/google';

const NEXT_COOKIE = 'auth_next';

/** Starts Google sign-in (the "Continue with Google" button links here); Google returns to /auth/google/callback. */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const next = decodeURIComponent((await cookies()).get(NEXT_COOKIE)?.value ?? '');
  const safeNext = /^\/(?![/\\])/.test(next) ? next : '';
  try {
    return NextResponse.redirect(await googleStart(origin, safeNext));
  } catch (e) {
    return NextResponse.redirect(`${origin}${safeNext.startsWith('/admin') ? '/admin/login' : '/login'}?authError=${encodeURIComponent(`Google sign-in could not start: ${e instanceof Error ? e.message : String(e)}`)}`);
  }
}
