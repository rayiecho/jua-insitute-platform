import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireUser } from '@/lib/auth/guards';
import { slotsForLearner } from '@/lib/live/slots';

/** The signed-in learner's live classes: their bookings and the times open to book. */
export async function GET() {
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const admin = createAdminClient();
  const [{ data: learner }, data] = await Promise.all([
    admin.from('platform_users').select('id, first_name, last_name, email').eq('id', user.id).maybeSingle(),
    slotsForLearner(admin, user.id),
  ]);
  return NextResponse.json({
    learner: learner ? { id: learner.id, firstName: learner.first_name, lastName: learner.last_name, email: learner.email } : null,
    // Show the class times to anyone who can book one, enrolled yet or not.
    enrolled: data.enrolledCourseIds.length > 0 || data.slots.length > 0,
    slots: data.slots,
    now: Date.now(),
  });
}
