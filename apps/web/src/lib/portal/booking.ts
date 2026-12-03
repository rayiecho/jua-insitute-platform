import type { Db } from './core';
import { getMonthlyLiveKitUsage } from '@/lib/livekitBudget';

/**
 * Booking times. Facilitators set weekly hours in Kenya time (UTC+3, no daylight saving) and
 * days off; learners book 30-minute slots from them. The AI tutor is open in the hours staff set.
 */
export const SLOT_MIN = 30;
export const DAYS_AHEAD = 14;
const LEAD_MS = 30 * 60_000; // a human facilitator gets at least 30 minutes' notice, and must approve anyway
const EAT = 3 * 3600_000;

export type AiBooking = { enabled: boolean; from: number; to: number };
export const AI_DEFAULT: AiBooking = { enabled: true, from: 8 * 60, to: 18 * 60 };
export async function aiBooking(admin: Db): Promise<AiBooking> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'ai_booking').maybeSingle();
  return { ...AI_DEFAULT, ...((data?.value as Partial<AiBooking>) ?? {}) };
}
/** LiveKit allows 5 classes at once; keep room for scheduled group classes. */
export const AI_AT_ONCE = 3;

type Hours = { weekday: number; start_min: number; end_min: number };
/** Every bookable start in the coming days for these weekly hours, as ISO strings. */
export function slotsFrom(hours: Hours[], daysOff: Set<string>, taken: Set<number>, now = Date.now(), lead = LEAD_MS): string[] {
  const out: string[] = [];
  const todayEat = new Date(now + EAT);
  const midnight = Date.UTC(todayEat.getUTCFullYear(), todayEat.getUTCMonth(), todayEat.getUTCDate());
  for (let d = 0; d < DAYS_AHEAD; d++) {
    const day = midnight + d * 86400_000;
    const iso = new Date(day).toISOString().slice(0, 10);
    if (daysOff.has(iso)) continue;
    const starts = new Set<number>();
    for (const h of hours.filter((x) => x.weekday === new Date(day).getUTCDay())) for (let m = h.start_min; m + SLOT_MIN <= h.end_min; m += SLOT_MIN) starts.add(m);
    for (const m of [...starts].sort((a, b) => a - b)) {
      const t = day + m * 60_000 - EAT;
      if (t < now + lead || taken.has(t)) continue;
      out.push(new Date(t).toISOString());
    }
  }
  return out;
}

export async function facilitatorSlots(admin: Db, facilitatorId: string) {
  const [{ data: hours }, { data: off }, { data: busy }] = await Promise.all([
    admin.from('facilitator_hours').select('weekday, start_min, end_min').eq('facilitator_id', facilitatorId),
    admin.from('facilitator_days_off').select('day').eq('facilitator_id', facilitatorId),
    admin.from('bookings').select('starts_at').eq('facilitator_id', facilitatorId).in('status', ['requested', 'approved']).gte('starts_at', new Date().toISOString()),
  ]);
  return slotsFrom(hours ?? [], new Set((off ?? []).map((o) => o.day)), new Set((busy ?? []).map((b) => new Date(b.starts_at).getTime())));
}

export async function aiSlots(admin: Db) {
  const cfg = await aiBooking(admin);
  if (!cfg.enabled) return [];
  // Never book past the month's live-class minutes (lib/livekitBudget.ts).
  const use = await getMonthlyLiveKitUsage(admin);
  if (use.agentMinutesUsed + SLOT_MIN > use.agentMinutesBudget) return [];
  const soon = new Date(Date.now() - 2 * 3600_000).toISOString();
  const { data: sessions } = await admin.from('class_sessions').select('scheduled_start, duration_minutes').eq('status', 'scheduled').gte('scheduled_start', soon);
  const all = slotsFrom(
    [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start_min: cfg.from, end_min: cfg.to })),
    new Set(),
    new Set(),
    Date.now(),
    15 * 60_000,
  );
  return all.filter((iso) => {
    const a = new Date(iso).getTime();
    const b = a + SLOT_MIN * 60_000;
    return (sessions ?? []).filter((s) => new Date(s.scheduled_start).getTime() < b && new Date(s.scheduled_start).getTime() + s.duration_minutes * 60_000 > a).length < AI_AT_ONCE;
  });
}

/** Google Calendar link for a session. */
export function googleCalendarUrl(b: { starts_at: string; duration_minutes: number; topic: string }, join = '/dashboard/bookings') {
  const f = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const s = new Date(b.starts_at).getTime();
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `Jua session: ${b.topic}`, dates: `${f(s)}/${f(s + b.duration_minutes * 60_000)}`, details: `Join on Jua: https://juainstitute.tech${join}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}
