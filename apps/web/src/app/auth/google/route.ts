import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { googleStart } from '@/lib/auth/google';
import { onCloudflareStore } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const NEXT_COOKIE = 'auth_next';

/** Starts Google sign-in (the "Continue with Google" button links here). */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const next = decodeURIComponent((await cookies()).get(NEXT_COOKIE)?.value ?? '');
  const safeNext = /^\/(?![/\\])/.test(next) ? next : '';
  const fail = (msg: string) => NextResponse.redirect(`${origin}${safeNext.startsWith('/admin') ? '/admin/login' : '/login'}?authError=${encodeURIComponent(msg)}`);
  try {
    if (onCloudflareStore()) return NextResponse.redirect(await googleStart(origin, safeNext));
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true } });
    if (error || !data.url) throw error ?? new Error('no address');
    return NextResponse.redirect(data.url);
  } catch (e) {
    return fail(`Google sign-in could not start: ${e instanceof Error ? e.message : String(e)}`);
  }
}
