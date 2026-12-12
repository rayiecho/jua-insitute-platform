import type { SupabaseClient } from '@supabase/supabase-js';
import { computeAccess, type Access, type RuleSettings, type Tier } from './rules';
import { oldProgramIds } from '@/lib/courses/old';
import { COHORT, cleanProgrammeSettings } from '@/content/programme';

/**
 * A learner's access to a course, from the database (see rules.ts for the rules themselves and
 * docs/access-and-scholarships-plan.md for the design). Settings live in app_integrations
 * (key "access") and are edited at /admin/access/settings; the defaults below apply until then.
 */
type Db = SupabaseClient;

export type AccessSettings = RuleSettings & {
  founding_price_enabled: boolean;
  founding_price_usd: number;
  founding_price_limit: number;
  scholarship_fund_share: number;
  marketer_commission_share: number;
  usd_to_kes: number;
  usd_to_rwf: number;
  offer_accept_days: number;
  scholar_week_deadline_weeks: number;
  scholar_inactive_weeks: number;
  tutor_turns_per_day: number;
  leaderboard: boolean;
  mpesa_paybill: string;
  mpesa_account: string;
  mpesa_till: string;
  mpesa_name: string;
  momo_number: string;
  momo_name: string;
  /** Per course slug: the last week of each paid block, e.g. { "web-basics": [4, 6] }. */
  instalment_blocks: Record<string, number[]>;
  /** One-time welcome: learners who joined before transition_from have every week (that has opened) until transition_until. */
  transition_from: string;
  transition_until: string;
};

export const ACCESS_DEFAULTS: AccessSettings = {
  free_weeks: 2,
  course_price_usd: 50,
  max_instalments: 3,
  grace_days: 5,
  hub_learners_free: true,
  review_extension_days: 7,
  founding_price_enabled: false,
  founding_price_usd: 25,
  founding_price_limit: 100,
  scholarship_fund_share: 0.2,
  marketer_commission_share: 0.2,
  usd_to_kes: 130,
  usd_to_rwf: 1450,
  offer_accept_days: 3,
  scholar_week_deadline_weeks: 2,
  scholar_inactive_weeks: 3,
  tutor_turns_per_day: 20,
  leaderboard: false,
  mpesa_paybill: '',
  mpesa_account: '',
  mpesa_till: '',
  mpesa_name: '',
  momo_number: '',
  momo_name: '',
  instalment_blocks: {},
  transition_from: '',
  transition_until: '',
};

const num = (x: unknown, d: number, min = 0, max = Infinity) => (Number.isFinite(Number(x)) && x !== '' && x !== null ? Math.min(max, Math.max(min, Number(x))) : d);
const bool = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d);
const str = (x: unknown) => (typeof x === 'string' ? x.trim().slice(0, 80) : '');

/** Clean any stored or submitted value into valid settings. */
export function cleanSettings(v: Record<string, unknown>): AccessSettings {
  const d = ACCESS_DEFAULTS;
  const blocks: Record<string, number[]> = {};
  if (v.instalment_blocks && typeof v.instalment_blocks === 'object') {
    for (const [slug, ends] of Object.entries(v.instalment_blocks as Record<string, unknown>)) {
      if (Array.isArray(ends)) blocks[slug.slice(0, 60)] = ends.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 2);
    }
  }
  return {
    free_weeks: num(v.free_weeks, d.free_weeks, 0, 20),
    course_price_usd: num(v.course_price_usd, d.course_price_usd, 0, 10_000),
    max_instalments: Math.round(num(v.max_instalments, d.max_instalments, 1, 3)),
    grace_days: num(v.grace_days, d.grace_days, 0, 60),
    hub_learners_free: bool(v.hub_learners_free, d.hub_learners_free),
    review_extension_days: num(v.review_extension_days, d.review_extension_days, 0, 60),
    founding_price_enabled: bool(v.founding_price_enabled, d.founding_price_enabled),
    founding_price_usd: num(v.founding_price_usd, d.founding_price_usd, 0, 10_000),
    founding_price_limit: Math.round(num(v.founding_price_limit, d.founding_price_limit, 0, 100_000)),
    scholarship_fund_share: num(v.scholarship_fund_share, d.scholarship_fund_share, 0, 1),
    marketer_commission_share: num(v.marketer_commission_share, d.marketer_commission_share, 0, 1),
    usd_to_kes: num(v.usd_to_kes, d.usd_to_kes, 1, 100_000),
    usd_to_rwf: num(v.usd_to_rwf, d.usd_to_rwf, 1, 100_000),
    offer_accept_days: num(v.offer_accept_days, d.offer_accept_days, 1, 30),
    scholar_week_deadline_weeks: num(v.scholar_week_deadline_weeks, d.scholar_week_deadline_weeks, 1, 10),
    scholar_inactive_weeks: num(v.scholar_inactive_weeks, d.scholar_inactive_weeks, 1, 20),
    tutor_turns_per_day: Math.round(num(v.tutor_turns_per_day, d.tutor_turns_per_day, 0, 200)),
    leaderboard: bool(v.leaderboard, d.leaderboard),
    mpesa_paybill: str(v.mpesa_paybill),
    mpesa_account: str(v.mpesa_account),
    mpesa_till: str(v.mpesa_till),
    mpesa_name: str(v.mpesa_name),
    momo_number: str(v.momo_number),
    momo_name: str(v.momo_name),
    instalment_blocks: blocks,
    transition_from: Date.parse(String(v.transition_from ?? '')) ? String(v.transition_from) : '',
    transition_until: Date.parse(String(v.transition_until ?? '')) ? String(v.transition_until) : '',
  };
}

export async function accessSettings(admin: Db): Promise<AccessSettings> {
  const { data } = await admin.from('app_integrations').select('key, value').in('key', ['access', 'fees']);
  const access = (data?.find((r) => r.key === 'access')?.value ?? {}) as Record<string, unknown>;
  const fees = (data?.find((r) => r.key === 'fees')?.value ?? {}) as Record<string, unknown>;
  // Before the access settings are first saved, carry over the price and rate set on the old fees page.
  return cleanSettings({ course_price_usd: fees.fee_usd, usd_to_kes: fees.usd_to_kes, ...access });
}

/** US$ to local money. */
export const usd = (n: number) => `US$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const kes = (n: number) => `KES ${Math.round(n).toLocaleString('en-GB')}`;
export const rwf = (n: number) => `RWF ${Math.round(n).toLocaleString('en-GB')}`;
export const localPrices = (u: number, s: AccessSettings) => `${usd(u)} · ${kes(u * s.usd_to_kes)} · ${rwf(u * s.usd_to_rwf)}`;
export function toUsd(amount: number, currency: string, s: AccessSettings) {
  if (currency === 'USD') return amount;
  if (currency === 'RWF') return amount / s.usd_to_rwf;
  return amount / s.usd_to_kes;
}

export type Application = {
  id: string;
  status: string;
  tier_requested: Tier | null;
  tier_awarded: Tier | null;
  offer_expires_at: string | null;
  accepted_at: string | null;
  submitted_at: string | null;
  decided_at: string | null;
  reviewer_note: string | null;
  answers: Record<string, unknown>;
  round_id: string | null;
  created_at: string;
};

export type CourseAccess = Access & {
  /** False before migration 0026 has been run. */
  ready: boolean;
  enrolled: boolean;
  startedAt: number;
  totalWeeks: number;
  hub: boolean;
  application: Application | null;
  pendingManual: number;
  funding: { price_usd: number | null; founding: boolean; instalments: number } | null;
  settings: AccessSettings;
  course: { id: string; slug: string; title: string };
};

const missing = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || e.code === '42703' || e.code === 'PGRST205' || e.code === 'PGRST204' || /does not exist|schema cache/.test(e.message ?? ''));
const LIVE = ['draft', 'submitted', 'under_review', 'awarded', 'accepted', 'paused', 'waitlisted'];

/** An award offer not accepted in time goes back to the pool. */
export async function expireOffers(admin: Db, filter: { userId?: string } = {}) {
  let q = admin.from('scholarship_applications').update({ status: 'expired', updated_at: new Date().toISOString() }).eq('status', 'awarded').lt('offer_expires_at', new Date().toISOString());
  if (filter.userId) q = q.eq('user_id', filter.userId);
  await q;
}

/**
 * Where one learner stands in one course. The Jua fee is ONE fee for every course: payments,
 * the fixed price and the scholarship belong to the learner, not to a course. Weeks still open
 * per course, from the day the learner joined that course.
 */
export async function loadAccess(admin: Db, userId: string, courseId: string, opts: { staff?: boolean; now?: number } = {}): Promise<CourseAccess> {
  const now = opts.now ?? Date.now();
  await expireOffers(admin, { userId }).catch(() => undefined);
  const [settings, { data: course }, { data: weeks }, { data: enr }, me, fundAll, apps, { data: pays }, manual] = await Promise.all([
    accessSettings(admin),
    admin.from('courses').select('id, slug, title').eq('id', courseId).maybeSingle(),
    admin.from('course_weeks').select('week_number').eq('course_id', courseId).order('week_number', { ascending: false }).limit(1),
    admin.from('enrollments').select('enrolled_at').eq('user_id', userId).eq('course_id', courseId).maybeSingle(),
    admin.from('platform_users').select('hub_learner').eq('id', userId).maybeSingle(),
    admin.from('course_funding').select('course_id, price_usd, founding, instalments, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }),
    admin.from('scholarship_applications').select('id, status, tier_requested, tier_awarded, offer_expires_at, accepted_at, submitted_at, decided_at, reviewer_note, answers, round_id, created_at, course_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(10),
    admin.from('payments').select('amount, currency').eq('user_id', userId).not('course_id', 'is', null).eq('voided', false),
    admin.from('manual_payments').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'pending'),
  ]);
  // A Jua Programme learner (admitted): their chosen programmes open week by week from the cohort start.
  const [{ data: prog }, { data: progCfg }] = await Promise.all([
    admin.from('programme_applications').select('id, award, pay_plan, programmes').eq('user_id', userId).eq('status', 'admitted').order('created_at', { ascending: false }).limit(1).maybeSingle(),
    admin.from('app_integrations').select('value').eq('key', 'programme').maybeSingle(),
  ]);
  const fund = { error: fundAll.error, data: ((fundAll.data ?? []) as { price_usd: number | null; founding: boolean; instalments: number }[]).find((f) => f.price_usd != null) ?? fundAll.data?.[0] ?? null };
  const ready = !missing(apps.error) && !missing(me.error) && !missing(fund.error);
  const list = (apps.data ?? []) as Application[];
  const application = list.find((a) => LIVE.includes(a.status)) ?? list[0] ?? null;
  const counts = application && ['awarded', 'accepted'].includes(application.status) && application.tier_awarded ? application.tier_awarded : null;
  const funding = fund.error ? null : ((fund.data as CourseAccess['funding']) ?? null);
  const startedAt = enr?.enrolled_at ? new Date(enr.enrolled_at).getTime() : now;
  const totalWeeks = weeks?.[0]?.week_number ?? 1;
  const hub = !!(me.data as { hub_learner?: boolean } | null)?.hub_learner;
  const paidUsd = (pays ?? []).reduce((s, p) => s + toUsd(Number(p.amount), p.currency, settings), 0);
  const slug = course?.slug ?? '';
  const p = prog as { id: string; award: string | null; pay_plan: string | null; programmes: string[] | null } | null;
  const cohort = !!p && (p.programmes ?? []).includes(slug);
  // Programme payments are counted as staff confirmed them (in US$, see lib/programme.ts confirmPayment).
  const progPaid = cohort ? ((await admin.from('programme_payments').select('amount_usd').eq('application_id', p!.id).eq('status', 'confirmed')).data ?? []).reduce((t, x) => t + Number(x.amount_usd), 0) : 0;
  const access = cohort
    ? computeAccess({
        now,
        // Weeks open on the cohort's schedule; the fee is the programme fee (US$50), paid at once or
        // in 2 instalments (the second covers weeks 6–8), less any Jua Foundation Scholarship.
        startedAt: Date.parse(COHORT.startsAt),
        totalWeeks,
        settings: { ...settings, free_weeks: 0, course_price_usd: 50, max_instalments: p!.award === 'self' && p!.pay_plan === 'two' ? 2 : 1, grace_days: cleanProgrammeSettings(progCfg?.value as Record<string, unknown> | null).grace_days, hub_learners_free: false },
        staff: opts.staff,
        hub: false,
        priceUsd: 50,
        paidUsd: progPaid,
        scholarshipTier: p!.award === 'full' || p!.award === 'p80' || p!.award === 'p50' ? p!.award : null,
        reviewWaiting: false,
        blockEnds: [5],
        openUntil: null,
      })
    : computeAccess({
        now,
        startedAt,
        totalWeeks,
        settings,
        staff: opts.staff,
        hub,
        priceUsd: funding?.price_usd ?? null,
        paidUsd,
        scholarshipTier: counts,
        reviewWaiting: !!application && ['submitted', 'under_review'].includes(application.status),
        blockEnds: settings.instalment_blocks[slug] ?? null,
        openUntil: settings.transition_from && settings.transition_until && startedAt < Date.parse(settings.transition_from) ? Date.parse(settings.transition_until) : null,
      });
  return {
    ...access,
    ready,
    enrolled: !!enr,
    startedAt: cohort ? Date.parse(COHORT.startsAt) : startedAt,
    totalWeeks,
    hub: cohort ? false : hub,
    application,
    pendingManual: manual.count ?? 0,
    funding,
    settings,
    course: { id: courseId, slug, title: course?.title ?? 'this course' },
  };
}

/** Is this lesson's week open for this learner? (Order inside the week is checked by isUnlocked.) */
export async function lessonWeekAccess(admin: Db, userId: string, node: { course_id: string; week_id: string | null }, opts: { staff?: boolean } = {}) {
  if (!node.week_id) return { open: true as const, access: null, weekNumber: null };
  const [{ data: week }, access] = await Promise.all([admin.from('course_weeks').select('week_number').eq('id', node.week_id).maybeSingle(), loadAccess(admin, userId, node.course_id, opts)]);
  const n = week?.week_number ?? 1;
  const state = access.week(n);
  return { open: state.open, state, access, weekNumber: n };
}

/** What to pay next: everything left, or the next part (rounded up to the cent). */
export function nextAmountUsd(a: { remainingUsd: number; owedUsd: number; paidUsd: number; blocks: unknown[] }, plan: 'full' | 'parts') {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  if (a.remainingUsd <= 0.01) return 0;
  if (plan === 'full' || a.blocks.length < 2) return r2(a.remainingUsd);
  const per = a.owedUsd / a.blocks.length;
  const partsPaid = Math.floor((a.paidUsd + 0.01) / per);
  return Math.min(r2(a.remainingUsd), Math.ceil((per * (partsPaid + 1) - a.paidUsd) * 100 - 1e-6) / 100);
}

/** Paid in full, a scholarship with nothing left to pay, a hub learner or staff: every course is open. */
export const feeCovered = (a: Pick<CourseAccess, 'status' | 'remainingUsd'>) => a.status === 'staff' || a.status === 'hub' || (a.status !== 'free_only' && a.remainingUsd <= 0.01);
/** Has an access status at all (some payment, or an accepted or offered scholarship): admission letter time. */
export const hasAccessStatus = (a: Pick<CourseAccess, 'status'>) => a.status !== 'free_only';

/** The learner's standing across Jua, read through their first course. Null if they have no course yet. */
export async function learnerAccess(admin: Db, userId: string, opts: { staff?: boolean } = {}) {
  const [{ data: enr }, old] = await Promise.all([admin.from('enrollments').select('course_id, enrolled_at').eq('user_id', userId).order('enrolled_at'), oldProgramIds(admin)]);
  const first = (enr ?? []).find((e) => !old.has(e.course_id));
  return first ? loadAccess(admin, userId, first.course_id, opts) : null;
}

/** Before the Jua fee is covered, a learner studies one course; after it, every course. */
export async function canJoin(admin: Db, userId: string, courseId: string, opts: { staff?: boolean } = {}): Promise<{ ok: true } | { ok: false; message: string }> {
  if (opts.staff) return { ok: true };
  const [{ data: enr }, old] = await Promise.all([admin.from('enrollments').select('course_id').eq('user_id', userId), oldProgramIds(admin)]);
  const mine = (enr ?? []).filter((e) => !old.has(e.course_id));
  if (!mine.length || mine.some((e) => e.course_id === courseId)) return { ok: true };
  const a = await loadAccess(admin, userId, mine[0].course_id, opts);
  if (!a.ready || feeCovered(a)) return { ok: true };
  return { ok: false, message: 'Before you pay the Jua fee, you can study one course. Pay the fee once, or get a Jua Foundation Scholarship, and every course opens.' };
}
