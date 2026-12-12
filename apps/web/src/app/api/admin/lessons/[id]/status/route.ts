import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

/** Staff review: a hub lesson goes from draft to reviewed (visible to learners), or back. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const { id } = await params;
  const { status } = (await request.json().catch(() => ({}))) as { status?: string };
  if (!['draft', 'reviewed', 'live'].includes(status ?? '')) return NextResponse.json({ error: 'status must be draft, reviewed or live' }, { status: 400 });

  const { error } = await createAdminClient().from('curriculum_nodes').update({ content_status: status }).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
