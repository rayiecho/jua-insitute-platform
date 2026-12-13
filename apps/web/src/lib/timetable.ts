import { COHORT } from '@/content/programme';

/**
 * The cohort timetable (decided 2026-12-13):
 * - learners are grouped per programme, 20 at most in a group;
 * - each group has two 45-minute classes a week in weeks 1-8: one with its facilitator, one with the AI tutor;
 * - classes run Monday-Friday 17:00-21:00 and Saturday 09:00-17:00, Kenya time;
 * - each learner also has one 15-minute office hour with a facilitator every week, and one 20-minute
 *   one-on-one coaching session with the AI tutor every MONTH (cut from weekly on 2026-12-13 to lower AI cost); was: one 20-minute session with
 *   the AI tutor every week, for all 12 weeks;
 * - nobody (learner or facilitator) is ever in two classes at once.
 */
export const GROUP_MAX = 20;
export const CLASS_MIN = 45;
export const CLASS_WEEKS = 8;
export const COHORT_WEEKS = 12;
export const OFFICE_HUMAN_MIN = 15;
export const OFFICE_AI_MIN = 20; // per learner per month
export const COHORT_MONTHS = 3;
/** Class weeks in each of the two skills months (weeks 1-4, weeks 5-8). */
export const CLASS_WEEKS_PER_MONTH = 4;
/** Measured cost of one hour of live AI tutoring (scripts/voice_cost_report.mjs: US$1.42–1.98 per tutor-hour), rounded up. */
export const AI_USD_PER_HOUR = 2;
/** LiveKit Cloud's free plan: agent minutes a month (lib/livekitBudget.ts). */
export const LIVEKIT_FREE_MIN = 1000;

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export type Slot = { day: number; min: number };
/** Class start times: hourly, so every 45-minute class has 15 minutes before the next. */
const EVENINGS = [17, 18, 19, 20].map((h) => h * 60);
const SATURDAY = [9, 10, 11, 12, 13, 14, 15, 16].map((h) => h * 60);
/** In the order they are filled: spread across the week (one per day first), evenings before Saturday. */
export const SLOTS: Slot[] = (() => {
  const out: Slot[] = [];
  for (let r = 0; r < Math.max(EVENINGS.length, SATURDAY.length); r++) {
    for (const d of [1, 2, 3, 4, 5]) if (EVENINGS[r] != null) out.push({ day: d, min: EVENINGS[r] });
    if (SATURDAY[r] != null) out.push({ day: 6, min: SATURDAY[r] });
  }
  return out;
})();
const key = (s: Slot) => `${s.day}:${s.min}`;

export type PlanLearner = { userId: string; courseIds: string[] };
export type PlanGroup = {
  courseId: string;
  letter: string;
  members: string[];
  facilitatorId: string | null;
  human: Slot | null;
  ai: Slot | null;
};

/**
 * Builds groups and a timetable. Keeps groups already published (their times and members), and only
 * places new learners and new groups around them.
 */
export function buildPlan(o: { learners: PlanLearner[]; courseIds: string[]; teachers: Map<string, string[]>; keep: PlanGroup[] }): { groups: PlanGroup[]; warnings: string[] } {
  const warnings: string[] = [];
  const groups: PlanGroup[] = o.keep.map((g) => ({ ...g, members: [...g.members] }));
  const placed = new Set(groups.flatMap((g) => g.members.map((m) => `${g.courseId}:${m}`)));

  // 1. Groups: new learners fill the kept groups first (up to 20), then new groups split evenly.
  for (const c of o.courseIds) {
    const waiting = o.learners.filter((l) => l.courseIds.includes(c) && !placed.has(`${c}:${l.userId}`)).map((l) => l.userId);
    if (!waiting.length) continue;
    for (const g of groups.filter((x) => x.courseId === c)) while (g.members.length < GROUP_MAX && waiting.length) g.members.push(waiting.shift()!);
    if (!waiting.length) continue;
    const used = groups.filter((x) => x.courseId === c).map((x) => x.letter);
    const n = Math.ceil(waiting.length / GROUP_MAX);
    const size = Math.ceil(waiting.length / n);
    for (let i = 0; i < n; i++) {
      let letter = 'A';
      for (let k = 0; used.includes(letter); k++) letter = String.fromCharCode(65 + k + 1);
      used.push(letter);
      groups.push({ courseId: c, letter, members: waiting.splice(0, size), facilitatorId: null, human: null, ai: null });
    }
  }

  // 2. Times: a class may not share a slot with another class that has a learner in common, with
  // another class of the same facilitator, or with the group's other class. Empty slots first.
  const at = new Map<string, { group: PlanGroup; kind: 'human' | 'ai' }[]>();
  const add = (s: Slot, group: PlanGroup, kind: 'human' | 'ai') => at.set(key(s), [...(at.get(key(s)) ?? []), { group, kind }]);
  for (const g of groups) {
    if (g.human) add(g.human, g, 'human');
    if (g.ai) add(g.ai, g, 'ai');
  }
  const clash = (s: Slot, g: PlanGroup, fac: string | null) =>
    (at.get(key(s)) ?? []).some((x) => x.group === g || x.group.members.some((m) => g.members.includes(m)) || (fac && x.kind === 'human' && x.group.facilitatorId === fac));
  const ordered = () => [...SLOTS].sort((a, b) => (at.get(key(a))?.length ?? 0) - (at.get(key(b))?.length ?? 0));
  const load = new Map<string, number>();
  for (const g of groups) if (g.facilitatorId && g.human) load.set(g.facilitatorId, (load.get(g.facilitatorId) ?? 0) + 1);

  for (const g of groups) {
    if (!g.human) {
      const teachers = [...(o.teachers.get(g.courseId) ?? [])].sort((a, b) => (load.get(a) ?? 0) - (load.get(b) ?? 0));
      let done = false;
      for (const s of ordered()) {
        if (g.ai && g.ai.day === s.day) continue; // the two classes on different days
        const fac = g.facilitatorId ?? teachers.find((t) => !clash(s, g, t)) ?? null;
        if (clash(s, g, fac)) continue;
        g.human = s;
        if (!g.facilitatorId && fac) {
          g.facilitatorId = fac;
          load.set(fac, (load.get(fac) ?? 0) + 1);
        }
        add(s, g, 'human');
        done = true;
        break;
      }
      if (!done) warnings.push(`No free time left for a facilitator class (${g.letter}). Widen the class hours or make groups bigger.`);
    }
    if (!g.ai) {
      const s = ordered().find((x) => !(g.human && g.human.day === x.day) && !clash(x, g, null)) ?? ordered().find((x) => !clash(x, g, null));
      if (s) {
        g.ai = s;
        add(s, g, 'ai');
      } else warnings.push(`No free time left for an AI tutor class (${g.letter}).`);
    }
  }
  return { groups, warnings };
}

/** When a class happens in a given cohort week (1-12): the week starts on the cohort's Monday. */
export function classStart(week: number, s: Slot) {
  const monday = Date.parse(COHORT.startsAt) + (week - 1) * 7 * 86_400_000;
  return new Date(monday + ((s.day + 6) % 7) * 86_400_000 + s.min * 60_000);
}

/** Weekly and whole-cohort numbers, for planning people and the AI tutor budget. */
export function capacity(o: { learners: number; avgProgrammes: number; facilitatorHours: number; programmes: number; groups?: number }) {
  const places = Math.round(o.learners * o.avgProgrammes);
  // Groups are formed per programme, so each programme rounds up on its own (places spread evenly).
  const groups = o.groups ?? Math.max(1, o.programmes) * Math.ceil(places / Math.max(1, o.programmes) / GROUP_MAX);
  const humanClassH = (groups * CLASS_MIN) / 60;
  const aiClassH = (groups * CLASS_MIN) / 60;
  const humanOfficeH = (o.learners * OFFICE_HUMAN_MIN) / 60;
  // AI one-on-one coaching is monthly; AI group classes are weekly in weeks 1-8.
  const aiOfficeMonthH = (o.learners * OFFICE_AI_MIN) / 60;
  const humanWeekH = humanClassH + humanOfficeH;
  const aiSkillsMonthH = aiClassH * CLASS_WEEKS_PER_MONTH + aiOfficeMonthH;
  const aiMissionMonthH = aiOfficeMonthH;
  const aiTotalH = aiClassH * CLASS_WEEKS + aiOfficeMonthH * COHORT_MONTHS;
  return {
    places,
    groups,
    humanClassH,
    humanOfficeH,
    humanWeekH,
    humanTotalH: humanClassH * CLASS_WEEKS + humanOfficeH * COHORT_WEEKS,
    facilitators: Math.max(1, Math.ceil(humanWeekH / Math.max(1, o.facilitatorHours))),
    aiClassH,
    aiOfficeMonthH,
    aiSkillsMonthH,
    aiMissionMonthH,
    aiMonthMinPeak: Math.round(aiSkillsMonthH * 60),
    aiTotalH,
    aiCostSkillsMonth: aiSkillsMonthH * AI_USD_PER_HOUR,
    aiCostMissionMonth: aiMissionMonthH * AI_USD_PER_HOUR,
    aiCostTotal: aiTotalH * AI_USD_PER_HOUR,
    slotsUsed: groups * 2,
    slotsFree: SLOTS.length - groups * 2,
  };
}
