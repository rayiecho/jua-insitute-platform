import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireUser } from '@/lib/auth/guards';

/** A learner gives up their seat or withdraws a request (frees the seat for someone else). */
export async function POST(request: Request) {
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const { classSessionId } = (await request.json().catch(() => ({}))) as { classSessionId?: string };
  if (!classSessionId) return NextResponse.json({ error: 'classSessionId is required' }, { status: 400 });
  const { error } = await createAdminClient()
    .from('class_session_enrollments')
    .update({ status: 'cancelled', decided_at: new Date().toISOString() })
    .eq('class_session_id', classSessionId)
    .eq('user_id', user.id)
    .in('status', ['requested', 'approved']);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
