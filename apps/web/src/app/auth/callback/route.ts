import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { provisionAndVerify } from '@/lib/auth/provision';

const NEXT_COOKIE = 'auth_next';

/**
 * Where Google sign-in returns (EmailAuthForm asks Supabase for
 * `${origin}/auth/callback`). The code is exchanged here, on the server, so
 * the login cookie is set before the learner is sent anywhere. Any failure
 * goes back to /login WITH the reason shown, never silently.
 *
 * If Supabase ignores the requested address (it is not in the project's
 * allowed Redirect URLs) the learner lands on the site root instead, and
 * components/auth/AuthHashHandler.tsx completes the sign-in there.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const fail = (msg: string) => NextResponse.redirect(`${origin}/login?authError=${encodeURIComponent(msg)}`);

  const oauthError = searchParams.get('error_description') ?? searchParams.get('error');
  if (oauthError) return fail(`Google sign-in was not completed: ${oauthError}`);

  const code = searchParams.get('code');
  if (!code) return fail('Google sign-in did not return a code. Please try again.');

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error('oauth exchange failed', error?.message);
    return fail(`Sign-in could not be completed: ${error?.message ?? 'no user returned'}`);
  }

  const { redirectTo, error: provisionError } = await provisionAndVerify(createAdminClient(), data.user);
  if (provisionError) {
    console.error('provision failed', provisionError);
    return fail(`Signed in, but your learner profile could not be set up: ${provisionError}`);
  }

  const store = await cookies();
  const next = decodeURIComponent(store.get(NEXT_COOKIE)?.value ?? '');
  store.delete(NEXT_COOKIE);
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '';
  return NextResponse.redirect(`${origin}${redirectTo ?? (safeNext || '/dashboard')}`);
}
