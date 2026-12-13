import type { Db } from '@/lib/portal/core';

/**
 * The AI tutor one-to-one: every learner has `weekly_minutes` with the AI tutor each Kenya calendar
 * MONTH (decided 2026-12-13 to keep AI costs down; it was each week), started whenever they like, no
 * booking. The setting keeps its old name. Usage is stored per month in tutor_week_use, keyed by the
 * first day of the month. Settings live in app_integrations,
 * key 'tutor'. `at_once` is how many AI tutor sessions (and AI group classes) may run together:
 * LiveKit's free Build plan allows 5, the Ship plan 20.
 */
export type TutorSettings = { weekly_minutes: number; at_once: number };
export const TUTOR_DEFAULTS: TutorSettings = { weekly_minutes: 20, at_once: 5 };

export function cleanTutorSettings(v: Partial<Record<keyof TutorSettings, unknown>> | null | undefined): TutorSettings {
  const n = (x: unknown, d: number, lo: number, hi: number) => {
    const k = Math.round(Number(x));
    return Number.isFinite(k) && x !== null && x !== '' ? Math.min(Math.max(k, lo), hi) : d;
  };
  return { weekly_minutes: n(v?.weekly_minutes, TUTOR_DEFAULTS.weekly_minutes, 0, 300), at_once: n(v?.at_once, TUTOR_DEFAULTS.at_once, 1, 600) };
}

export async function tutorSettings(admin: Db): Promise<TutorSettings> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'tutor').maybeSingle();
  return cleanTutorSettings(data?.value as Partial<TutorSettings> | null);
}

const EAT = 3 * 3600_000;
/** The Monday (Kenya time) that starts the week of `d`, as YYYY-MM-DD. */
export function kenyaWeekStart(d = new Date()): string {
  const k = new Date(d.getTime() + EAT);
  const back = (k.getUTCDay() + 6) % 7; // days since Monday
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - back)).toISOString().slice(0, 10);
}

/** When this Kenya week ends (next Monday 00:00 Kenya time), as an ISO string. */
export function kenyaWeekEnds(d = new Date()): string {
  return new Date(Date.parse(`${kenyaWeekStart(d)}T00:00:00Z`) + 7 * 86_400_000 - EAT).toISOString();
}

/** The first day (Kenya time) of the month of `d`, as YYYY-MM-DD. */
export function kenyaMonthStart(d = new Date()): string {
  const k = new Date(d.getTime() + EAT);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

/** When this Kenya month ends (the 1st of next month, 00:00 Kenya time), as an ISO string. */
export function kenyaMonthEnds(d = new Date()): string {
  const k = new Date(d.getTime() + EAT);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() + 1, 1) - EAT).toISOString();
}

/** This learner's AI tutor time this month, in seconds (`week` is the period key passed to the agent). */
export async function tutorWeek(admin: Db, userId: string, s?: TutorSettings) {
  const cfg = s ?? (await tutorSettings(admin));
  const week = kenyaMonthStart();
  const { data, error } = await admin.from('tutor_week_use').select('seconds').eq('user_id', userId).eq('week_start', week).maybeSingle();
  const limit = cfg.weekly_minutes * 60;
  // If the time cannot be counted, no time is given: the AI tutor costs money per minute (fail closed).
  if (error) {
    console.error('tutor_week_use unavailable', error.message);
    return { week, used: limit, limit, left: 0 };
  }
  const used = data?.seconds ?? 0;
  return { week, used, limit, left: Math.max(0, limit - used) };
}

/** Rooms that hold an AI tutor: group classes (class-…) and one-to-one sessions (tutor-…). */
export const isAiRoom = (name: string) => name.startsWith('class-') || name.startsWith('tutor-');

/** Least time worth starting a session with. */
export const MIN_START_SECONDS = 60;
