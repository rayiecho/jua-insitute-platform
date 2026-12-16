import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * AI group office hours (docs/AI_TUTORS_PLAN.md, stage 3): for each live programme whose AI tutor
 * is certified or live, 30-minute sessions for up to 10 learners, on set weekdays and time (Kenya),
 * scheduled two weeks ahead by the daily job. Learners book a seat; the programme's tutor runs
 * them as open questions and answers. Times that clash with one of the programme's classes are skipped.
 */
export type OfficeHourSettings = { days: number[]; time: string; capacity: number; minutes: number };
export const OFFICE_HOUR_DEFAULTS: OfficeHourSettings = { days: [2, 4], time: '17:00', capacity: 10, minutes: 30 };
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function officeHourSettings(admin: SupabaseClient): Promise<OfficeHourSettings> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'office_hours').maybeSingle();
  const v = (data?.value ?? {}) as Partial<OfficeHourSettings>;
  return {
    days: Array.isArray(v.days) && v.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) ? v.days : OFFICE_HOUR_DEFAULTS.days,
    time: typeof v.time === 'string' && /^\d{2}:\d{2}$/.test(v.time) ? v.time : OFFICE_HOUR_DEFAULTS.time,
    capacity: Number.isInteger(v.capacity) && v.capacity! >= 2 && v.capacity! <= 20 ? v.capacity! : OFFICE_HOUR_DEFAULTS.capacity,
    minutes: Number.isInteger(v.minutes) && v.minutes! >= 15 && v.minutes! <= 60 ? v.minutes! : OFFICE_HOUR_DEFAULTS.minutes,
  };
}

/** Create the next 14 days of office hours that do not exist yet. */
export async function scheduleOfficeHours(admin: SupabaseClient, now = Date.now()) {
  const s = await officeHourSettings(admin);
  const { data: tutors } = await admin.from('programme_tutors').select('programme_slug').in('status', ['certified', 'live']);
  const slugs = (tutors ?? []).map((t) => t.programme_slug as string);
  if (!slugs.length) return { created: 0 };
  const { data: courses } = await admin.from('courses').select('id, slug').eq('status', 'live').in('slug', slugs);
  const [h, m] = s.time.split(':').map(Number);
  // Kenya is UTC+3 all year.
  const starts: Date[] = [];
  for (let d = 1; d <= 14; d++) {
    const day = new Date(now + d * 86_400_000 + 3 * 3_600_000); // the Kenya date
    if (!s.days.includes(day.getUTCDay())) continue;
    starts.push(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h - 3, m)));
  }
  let created = 0;
  for (const c of courses ?? []) {
    for (const start of starts) {
      const from = new Date(start.getTime() - 60 * 60_000).toISOString();
      const to = new Date(start.getTime() + s.minutes * 60_000).toISOString();
      const { data: near, error } = await admin.from('class_sessions').select('id, session_kind, scheduled_start, duration_minutes').eq('course_id', c.id).neq('status', 'cancelled').gte('scheduled_start', from).lt('scheduled_start', to);
      if (error) return { created, error: /session_kind/.test(error.message) ? 'Run migration 0042 first.' : error.message };
      if ((near ?? []).some((x) => x.session_kind === 'office_hours' && Date.parse(x.scheduled_start) === start.getTime())) continue;
      // A class of this programme overlapping the time: skip (learners can't be in both).
      if ((near ?? []).some((x) => Date.parse(x.scheduled_start) + x.duration_minutes * 60_000 > start.getTime())) continue;
      const { error: insErr } = await admin.from('class_sessions').insert({
        course_id: c.id,
        week_id: null,
        group_id: null,
        scheduled_start: start.toISOString(),
        duration_minutes: s.minutes,
        capacity: s.capacity,
        booking_mode: 'instant',
        status: 'scheduled',
        session_kind: 'office_hours',
      });
      if (insErr) return { created, error: insErr.message };
      created++;
    }
  }
  return { created };
}
