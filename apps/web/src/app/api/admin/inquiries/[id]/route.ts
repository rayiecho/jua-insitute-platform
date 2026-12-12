import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

const STATUSES = new Set(['new', 'contacted', 'closed']);

/** Admin: mark a website message as new / contacted / closed. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin('communications');
  if (denied) return denied;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { status?: string };
  if (!body.status || !STATUSES.has(body.status)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 });
  const { error } = await createAdminClient().from('inquiries').update({ status: body.status }).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
