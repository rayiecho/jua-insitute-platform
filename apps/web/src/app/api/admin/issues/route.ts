import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

/** Admin → Learner issues: mark a problem fixed (or open again). Learning staff. */
export async function POST(request: Request) {
  const { denied } = await requireAdmin('learning');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { action?: string; fingerprint?: string };
  const fp = typeof b.fingerprint === 'string' ? b.fingerprint.slice(0, 400) : '';
  if (!fp) return NextResponse.json({ error: 'Which problem?' }, { status: 400 });
  const admin = createAdminClient();
  if (b.action === 'resolve') {
    // Only what has happened so far: if it happens again, it shows as open again (and is emailed).
    const { error } = await admin.from('app_errors').update({ resolved_at: new Date().toISOString() }).eq('fingerprint', fp).is('resolved_at', null);
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true, message: 'Marked fixed.' });
  }
  if (b.action === 'reopen') {
    const since = new Date(Date.now() - 14 * 86400_000).toISOString();
    const { error } = await admin.from('app_errors').update({ resolved_at: null }).eq('fingerprint', fp).gte('created_at', since);
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true, message: 'Open again.' });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
