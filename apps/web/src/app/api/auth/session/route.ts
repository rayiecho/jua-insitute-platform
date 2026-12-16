import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/** Who is signed in on this browser: { user: { id, email, user_metadata } | null }. Never cached. */
export async function GET() {
  const {
    data: { user },
  } = await (await createServerSupabaseClient()).auth.getUser().catch(() => ({ data: { user: null } }));
  return NextResponse.json(
    { user: user ? { id: user.id, email: user.email ?? null, user_metadata: user.user_metadata ?? {} } : null },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
