import type { SupabaseClient } from '@supabase/supabase-js';
import { COHORT } from '@/content/programme';
import { CLASS_MIN, CLASS_WEEKS, classStart, type PlanGroup } from '@/lib/timetable';

export type GroupRow = {
  id: string;
  cohort: string;
  course_id: string;
  letter: string;
  facilitator_id: string | null;
  human_day: number | null;
  human_min: number | null;
  ai_day: number | null;
  ai_min: number | null;
  meet_link: string | null;
  published: boolean;
};

/** Every group in the cohort with its members. */
export async function cohortGroups(admin: SupabaseClient, cohort = COHORT.key) {
  const { data, error } = await admin.from('cohort_groups').select('*').eq('cohort', cohort).order('letter');
  if (error) return { groups: [] as (GroupRow & { members: string[] })[], error };
  const ids = (data ?? []).map((g) => g.id);
  const { data: mem } = ids.length ? await admin.from('cohort_group_members').select('group_id, user_id').in('group_id', ids) : { data: [] };
  return { groups: (data as GroupRow[]).map((g) => ({ ...g, members: (mem ?? []).filter((m) => m.group_id === g.id).map((m) => m.user_id as string) })), error: null };
}

export const toPlan = (g: GroupRow & { members: string[] }): PlanGroup => ({
  courseId: g.course_id,
  letter: g.letter,
  members: g.members,
  facilitatorId: g.facilitator_id,
  human: g.human_day != null && g.human_min != null ? { day: g.human_day, min: g.human_min } : null,
  ai: g.ai_day != null && g.ai_min != null ? { day: g.ai_day, min: g.ai_min } : null,
});

/** A learner's or a facilitator's classes, as dated events for weeks 1-8 (Kenya time). */
export type ClassEvent = { at: number; end: number; kind: 'human' | 'ai'; groupId: string; courseId: string; letter: string; meetLink: string | null; facilitatorId: string | null };
export function classEvents(groups: GroupRow[]): ClassEvent[] {
  const out: ClassEvent[] = [];
  for (const g of groups) {
    if (!g.published) continue;
    for (let w = 1; w <= CLASS_WEEKS; w++) {
      for (const kind of ['human', 'ai'] as const) {
        const day = kind === 'human' ? g.human_day : g.ai_day;
        const min = kind === 'human' ? g.human_min : g.ai_min;
        if (day == null || min == null) continue;
        const at = classStart(w, { day, min }).getTime();
        out.push({ at, end: at + CLASS_MIN * 60_000, kind, groupId: g.id, courseId: g.course_id, letter: g.letter, meetLink: g.meet_link, facilitatorId: g.facilitator_id });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The published groups a learner is in. */
export async function learnerGroups(admin: SupabaseClient, userId: string) {
  const { data: mem, error } = await admin.from('cohort_group_members').select('group_id').eq('user_id', userId);
  if (error || !mem?.length) return [] as GroupRow[];
  const { data } = await admin.from('cohort_groups').select('*').in('id', mem.map((m) => m.group_id)).eq('published', true);
  return (data ?? []) as GroupRow[];
}

/** Does [start, end) overlap any of these classes? (For office-hour bookings.) */
export const overlapsClass = (events: ClassEvent[], start: number, end: number) => events.some((e) => start < e.end && end > e.at);
