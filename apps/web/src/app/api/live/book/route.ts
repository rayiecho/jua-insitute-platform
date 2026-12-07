import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAdmin, requireUser } from '@/lib/auth/guards';
import { slotsForLearner } from '@/lib/live/slots';
import { canJoin } from '@/lib/access';

/**
 * Book (instant classes) or request (approval classes) a seat in an open course's class with a
 * free seat that has not ended. Booking also enrols the learner in that course (the tutor then
 * knows where they are). A declined or cancelled learner may ask again.
 */
export async function POST(request: Request) {
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const { classSessionId } = (await request.json().catch(() => ({}))) as { classSessionId?: string };
  if (!classSessionId) return NextResponse.json({ error: 'classSessionId is required' }, { status: 400 });

  const admin = createAdminClient();
  const { slots } = await slotsForLearner(admin, user.id);
  const slot = slots.find((s) => s.id === classSessionId);
  if (!slot || slot.booking_mode === 'assigned') return NextResponse.json({ error: 'This class is not open for booking.' }, { status: 404 });
  if (slot.my_status === 'approved' || slot.my_status === 'requested') return NextResponse.json({ ok: true, status: slot.my_status });
  if (slot.seats_taken >= slot.capacity) return NextResponse.json({ error: 'This class is full. Choose another time.' }, { status: 409 });

  const may = await canJoin(admin, user.id, slot.course_id, { staff: isAdmin(user.email) });
  if (!may.ok) return NextResponse.json({ error: may.message }, { status: 402 });
  const status = slot.booking_mode === 'instant' ? 'approved' : 'requested';
  const now = new Date().toISOString();
  const { error } = await admin
    .from('class_session_enrollments')
    .upsert(
      { class_session_id: classSessionId, user_id: user.id, status, requested_at: now, decided_at: status === 'approved' ? now : null, joined_at: null },
      { onConflict: 'class_session_id,user_id' },
    );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await admin.from('enrollments').upsert({ user_id: user.id, course_id: slot.course_id }, { onConflict: 'user_id,course_id', ignoreDuplicates: true });
  return NextResponse.json({ ok: true, status });
}
