import { NextResponse } from 'next/server';
import { moveToBin } from '@/lib/recycle';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, denied } = await requireAdmin('learning');
  if (denied) return denied;

  const { id } = await params;
  const formData = await request.formData();
  const userId = formData.get('userId')?.toString();

  if (userId) {
    const admin = createAdminClient();
    const { data: who } = await admin.from('platform_users').select('first_name, last_name, email').eq('id', userId).maybeSingle();
    await moveToBin(admin, { area: 'Learning & support', label: `Seat in a group class: ${[who?.first_name, who?.last_name].filter(Boolean).join(' ') || who?.email || 'a learner'}`, by: user.email ?? '', parts: [{ table: 'class_session_enrollments', match: { class_session_id: id, user_id: userId } }] });
  }

  return NextResponse.redirect(new URL(`/admin/classes/${id}`, request.url), { status: 303 });
}
