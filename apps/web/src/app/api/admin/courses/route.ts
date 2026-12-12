import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

const STATUSES = ['live', 'coming_soon', 'hidden'];

/** Staff: show a course on the website (live), as coming soon, or hide it. */
export async function PATCH(request: Request) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { id?: string; status?: string };
  if (!b.id || !STATUSES.includes(b.status ?? '')) return NextResponse.json({ error: 'id and a status (live, coming_soon, hidden) are required' }, { status: 400 });
  const { error } = await createAdminClient().from('courses').update({ status: b.status }).eq('id', b.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
