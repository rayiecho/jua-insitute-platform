import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

/** Admin approves or declines a learner's request for a seat (plain form POST from the class page). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin('learning');
  if (denied) return denied;
  const { id } = await params;
  const form = await request.formData();
  const userId = form.get('userId')?.toString();
  const decision = form.get('decision')?.toString();
  if (!userId || (decision !== 'approved' && decision !== 'declined')) return NextResponse.json({ error: 'userId and decision are required' }, { status: 400 });
  await createAdminClient()
    .from('class_session_enrollments')
    .update({ status: decision, decided_at: new Date().toISOString() })
    .eq('class_session_id', id)
    .eq('user_id', userId);
  return NextResponse.redirect(new URL(`/admin/classes/${id}`, request.url), { status: 303 });
}
