import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { exchangeCode } from '@/lib/youtube';

/** Google returns here after "Connect YouTube"; the lasting login is saved for server use only. */
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const back = (q: string) => NextResponse.redirect(`${origin}/admin/videos?youtube=${q}`);
  const { user, denied } = await requireAdmin('content');
  if (denied) return denied;

  const store = await cookies();
  const expected = store.get('yt_oauth_state')?.value;
  store.delete('yt_oauth_state');
  if (searchParams.get('error')) return back('cancelled');
  const code = searchParams.get('code');
  if (!code || !expected || searchParams.get('state') !== expected) return back('failed');

  try {
    const conn = await exchangeCode(code, `${origin}/api/admin/youtube/callback`);
    const { error } = await createAdminClient()
      .from('app_integrations')
      .upsert({ key: 'youtube', value: { ...conn, connected_by: user.email }, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return back('connected');
  } catch (e) {
    return NextResponse.redirect(`${origin}/admin/videos?youtube=failed&reason=${encodeURIComponent((e as Error).message.slice(0, 200))}`);
  }
}
