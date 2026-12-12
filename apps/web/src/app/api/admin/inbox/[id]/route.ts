import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

const STATUSES = new Set(['new', 'read', 'replied', 'archived']);

/** Admin: mark a conversation (its thread id) as new / read / replied / archived. Applies to the emails received in it. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin('communications');
  if (denied) return denied;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Unknown conversation' }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as { status?: string };
  if (!body.status || !STATUSES.has(body.status)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 });
  const { error } = await createAdminClient().from('inbox_emails').update({ status: body.status }).or(`thread_id.eq.${id},id.eq.${id}`).eq('direction', 'in');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
