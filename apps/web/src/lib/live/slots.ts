import type { SupabaseClient } from '@supabase/supabase-js';

/** Live class booking rules, shared by the learner page, the booking routes and the join check. */
export const JOIN_WINDOW_BEFORE_MINUTES = 10;
export const SEAT_TAKING = ['requested', 'approved'] as const;

export type Slot = {
  id: string;
  course_id: string;
  course_title: string;
  week_number: number | null;
  week_title: string | null;
  scheduled_start: string;
  duration_minutes: number;
  capacity: number;
  booking_mode: 'request' | 'instant' | 'assigned';
  seats_taken: number;
  my_status: 'requested' | 'approved' | 'declined' | 'cancelled' | null;
  kind: 'class' | 'office_hours';
};

export const joinWindow = (s: { scheduled_start: string; duration_minutes: number }, now = Date.now()) => {
  const start = new Date(s.scheduled_start).getTime();
  return { from: start - JOIN_WINDOW_BEFORE_MINUTES * 60_000, until: start + s.duration_minutes * 60_000, open: now >= start - JOIN_WINDOW_BEFORE_MINUTES * 60_000 && now <= start + s.duration_minutes * 60_000 };
};

/**
 * Upcoming classes for every open course (so newcomers can book their first class) plus any
 * course the learner is enrolled in, with seats and their own status. Booking enrols them.
 */
export async function slotsForLearner(admin: SupabaseClient, userId: string): Promise<{ enrolledCourseIds: string[]; slots: Slot[] }> {
  const { data: enrollments } = await admin.from('enrollments').select('course_id').eq('user_id', userId);
  const enrolledIds = (enrollments ?? []).map((e) => e.course_id);
  const { data: live } = await admin.from('courses').select('id').eq('status', 'live');
  const courseIds = [...new Set([...enrolledIds, ...(live ?? []).map((c) => c.id)])];
  if (!courseIds.length) return { enrolledCourseIds: [], slots: [] };

  const { data: sessions } = await admin
    .from('class_sessions')
    .select('*, course:courses(title), week:course_weeks(week_number, title)') // '*': session_kind exists after migration 0042
    .in('course_id', courseIds)
    .eq('status', 'scheduled')
    .gte('scheduled_start', new Date(Date.now() - 3 * 3600_000).toISOString())
    .order('scheduled_start')
    .limit(60);
  const ids = (sessions ?? []).map((s) => s.id);
  const { data: places } = ids.length
    ? await admin.from('class_session_enrollments').select('class_session_id, user_id, status').in('class_session_id', ids)
    : { data: [] as { class_session_id: string; user_id: string; status: string }[] };

  const slots: Slot[] = [];
  for (const s of sessions ?? []) {
    // Classes already over are not shown.
    if (joinWindow(s).until < Date.now()) continue;
    const here = (places ?? []).filter((p) => p.class_session_id === s.id);
    const mine = here.find((p) => p.user_id === userId);
    // "Assigned only" classes are visible to the learners the admin added, nobody else.
    if (s.booking_mode === 'assigned' && !mine) continue;
    // AI office hours are for learners of that programme only.
    const kind = s.session_kind === 'office_hours' ? 'office_hours' : 'class';
    if (kind === 'office_hours' && !enrolledIds.includes(s.course_id) && !mine) continue;
    const course = Array.isArray(s.course) ? s.course[0] : s.course;
    const week = Array.isArray(s.week) ? s.week[0] : s.week;
    slots.push({
      id: s.id,
      course_id: s.course_id,
      course_title: kind === 'office_hours' ? `AI office hour: ${course?.title ?? 'your programme'}` : (course?.title ?? 'Class'),
      week_number: week?.week_number ?? null,
      week_title: week?.title ?? null,
      scheduled_start: s.scheduled_start,
      duration_minutes: s.duration_minutes,
      capacity: s.capacity ?? 6,
      booking_mode: (s.booking_mode ?? 'request') as Slot['booking_mode'],
      seats_taken: here.filter((p) => (SEAT_TAKING as readonly string[]).includes(p.status)).length,
      my_status: (mine?.status ?? null) as Slot['my_status'],
      kind,
    });
  }
  return { enrolledCourseIds: enrolledIds, slots };
}
