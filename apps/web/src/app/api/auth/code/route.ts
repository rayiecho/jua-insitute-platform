import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { sendCode } from '@/lib/auth/jua';
import { onCloudflareStore } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * Emails a sign-in code. Body: { email, first_name?, last_name? } (names are kept for a new account).
 * The browser calls this whichever sign-in system runs (Jua's own, or Supabase before the move).
 */
export async function POST(request: Request) {
  if (await rateLimited(request, 'auth-code', 6, 10 * 60_000)) return NextResponse.json({ error: 'Too many codes asked for. Please wait a few minutes.' }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const meta: Record<string, string> = {};
  for (const k of ['first_name', 'last_name'] as const) if (typeof b[k] === 'string' && b[k]) meta[k] = String(b[k]).slice(0, 80);
  if (onCloudflareStore()) {
    const r = await sendCode(email, meta);
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: Object.keys(meta).length ? { data: meta } : undefined });
  return error ? NextResponse.json({ error: error.message }, { status: error.status ?? 400 }) : NextResponse.json({ ok: true });
}
