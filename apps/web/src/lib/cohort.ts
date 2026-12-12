import type { SupabaseClient } from '@supabase/supabase-js';
import { COHORT } from '@/content/programme';

/**
 * Where an admitted learner is in their cohort: week 1–12 (weeks 1–8 programmes, 9–12 mission),
 * before the start (orientation), or graduated. Null for learners outside the Jua Programme.
 */
const DAY = 86_400_000;
export type CohortPlace = { cohort: string; name: string; startsAt: number; week: number; phase: 'before' | 'skills' | 'mission' | 'after'; award: string | null; payPlan: string | null; programmes: string[]; attend: string | null };

export async function cohortOf(admin: SupabaseClient, userId: string, now = Date.now()): Promise<CohortPlace | null> {
  const { data } = await admin.from('programme_applications').select('cohort, award, pay_plan, programmes, attend').eq('user_id', userId).eq('status', 'admitted').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  const startsAt = Date.parse(COHORT.startsAt);
  const week = Math.floor((now - startsAt) / (7 * DAY)) + 1;
  const phase = now < startsAt ? 'before' : week <= 8 ? 'skills' : week <= 12 ? 'mission' : 'after';
  return { cohort: data.cohort, name: COHORT.name, startsAt, week: Math.max(0, Math.min(week, 13)), phase, award: data.award, payPlan: data.pay_plan, programmes: data.programmes ?? [], attend: data.attend };
}

/** The date a cohort week starts. */
export const weekStart = (startsAt: number, n: number) => new Date(startsAt + (n - 1) * 7 * DAY);
export const dayLabel = (d: Date | string) => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' });
