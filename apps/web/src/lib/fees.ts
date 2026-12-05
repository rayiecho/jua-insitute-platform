import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Tuition and financial aid (migration 0025). Every course costs the same fee (US$50 unless staff
 * change it at /admin/aid). Week 1 is free; from week 2 the fee must be covered, by paying or by
 * a scholarship. Learners enrolled before fees began keep their courses free.
 *
 * Scholarships: partial (80% of tuition and a data stipend), full (all tuition, transport to the
 * hub and a stipend), or data support on its own. Stipend amounts are set by staff.
 */
type Db = SupabaseClient;

/** Enrolments before this keep their course free (fees began on 6 December 2026, Kenya time). */
export const FEES_FROM = '2026-12-06T00:00:00+03:00';
/** The last week number anyone can study without the fee being covered. */
export const FREE_WEEKS = 1;

export type FeeSettings = { fee_usd: number; usd_to_kes: number; partial_pct: number; data_stipend_kes: number; full_stipend_kes: number; transport_kes: number };
export const FEE_DEFAULTS: FeeSettings = { fee_usd: 50, usd_to_kes: 130, partial_pct: 80, data_stipend_kes: 0, full_stipend_kes: 0, transport_kes: 0 };

export async function feeSettings(admin: Db): Promise<FeeSettings> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'fees').maybeSingle();
  const v = (data?.value ?? {}) as Partial<FeeSettings>;
  const n = (x: unknown, d: number) => (Number.isFinite(Number(x)) && Number(x) >= 0 ? Number(x) : d);
  return {
    fee_usd: n(v.fee_usd, FEE_DEFAULTS.fee_usd),
    usd_to_kes: n(v.usd_to_kes, FEE_DEFAULTS.usd_to_kes) || FEE_DEFAULTS.usd_to_kes,
    partial_pct: Math.min(100, n(v.partial_pct, FEE_DEFAULTS.partial_pct)),
    data_stipend_kes: n(v.data_stipend_kes, 0),
    full_stipend_kes: n(v.full_stipend_kes, 0),
    transport_kes: n(v.transport_kes, 0),
  };
}

export const AID_KINDS = {
  partial: { title: 'Partial scholarship', short: '80% of tuition, plus a data stipend' },
  full: { title: 'Full scholarship', short: 'All tuition, transport to the hub and a stipend' },
  data: { title: 'Data support', short: 'Help with internet bundles' },
} as const;
export type AidKind = keyof typeof AID_KINDS;
export type Award = { kind: AidKind; tuition_pct: number; data_stipend_kes: number; transport_kes: number; stipend_kes: number };

/** What an award gives, from today's settings. */
export function awardFor(kind: AidKind, s: FeeSettings): Award {
  if (kind === 'full') return { kind, tuition_pct: 100, data_stipend_kes: 0, transport_kes: s.transport_kes, stipend_kes: s.full_stipend_kes };
  if (kind === 'partial') return { kind, tuition_pct: s.partial_pct, data_stipend_kes: s.data_stipend_kes, transport_kes: 0, stipend_kes: 0 };
  return { kind, tuition_pct: 0, data_stipend_kes: s.data_stipend_kes, transport_kes: 0, stipend_kes: 0 };
}

export const usd = (n: number) => `US$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const kes = (n: number) => `KSh ${Math.round(n).toLocaleString('en-GB')}`;

export type AidApplication = { id: string; kind: AidKind; status: string; award: Award | null; note: string | null; created_at: string; decided_at: string | null; answers: Record<string, string> };
export type CourseFee = {
  /** False before migration 0025: nothing is charged or locked. */
  ready: boolean;
  exempt: boolean;
  why: 'staff' | 'early' | null;
  plan: 'self' | 'aid' | null;
  feeUsd: number;
  coveredPct: number;
  dueUsd: number;
  paidUsd: number;
  remainingUsd: number;
  covered: boolean;
  application: AidApplication | null;
  settings: FeeSettings;
};

const missing = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/.test(e.message ?? ''));

/** Where a learner stands on one course's fee. */
export async function courseFee(admin: Db, userId: string, courseId: string, opts: { staff?: boolean } = {}): Promise<CourseFee> {
  const settings = await feeSettings(admin);
  const [{ data: enr }, fund, apps, { data: pays }] = await Promise.all([
    admin.from('enrollments').select('enrolled_at').eq('user_id', userId).eq('course_id', courseId).maybeSingle(),
    admin.from('course_funding').select('plan').eq('user_id', userId).eq('course_id', courseId).maybeSingle(),
    admin.from('aid_applications').select('id, kind, status, award, note, created_at, decided_at, answers').eq('user_id', userId).eq('course_id', courseId).neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(1),
    admin.from('payments').select('amount, currency').eq('user_id', userId).eq('course_id', courseId).eq('voided', false),
  ]);
  const ready = !missing(fund.error) && !missing(apps.error);
  const application = (apps.data?.[0] as AidApplication | undefined) ?? null;
  const early = !!enr?.enrolled_at && new Date(enr.enrolled_at).getTime() < new Date(FEES_FROM).getTime();
  const exempt = !ready || !!opts.staff || early;
  const coveredPct = application?.status === 'awarded' && application.award ? application.award.tuition_pct : 0;
  const feeUsd = settings.fee_usd;
  const dueUsd = Math.round(feeUsd * (1 - coveredPct / 100) * 100) / 100;
  const paidUsd = Math.round((pays ?? []).reduce((s, p) => s + (p.currency === 'USD' ? Number(p.amount) : Number(p.amount) / settings.usd_to_kes), 0) * 100) / 100;
  const remainingUsd = Math.max(0, Math.round((dueUsd - paidUsd) * 100) / 100);
  return {
    ready,
    exempt,
    why: opts.staff ? 'staff' : early ? 'early' : null,
    plan: (fund.data?.plan as 'self' | 'aid' | undefined) ?? (application ? 'aid' : null),
    feeUsd,
    coveredPct,
    dueUsd,
    paidUsd,
    remainingUsd,
    covered: exempt || remainingUsd <= 0.01,
    application,
    settings,
  };
}

/** Is this lesson behind the fee? (Week 2 onwards, fee not covered.) */
export async function feeLocked(admin: Db, userId: string, node: { course_id: string; week_id: string | null }, opts: { staff?: boolean } = {}) {
  if (opts.staff || !node.week_id) return false;
  const { data: week } = await admin.from('course_weeks').select('week_number').eq('id', node.week_id).maybeSingle();
  if (!week || week.week_number <= FREE_WEEKS) return false;
  return !(await courseFee(admin, userId, node.course_id, opts)).covered;
}

/** The amount to charge in Paystack's smallest unit (cents), for what is still owed. */
export function chargeFor(remainingUsd: number, currency: 'KES' | 'USD', s: FeeSettings) {
  return currency === 'KES' ? Math.round(remainingUsd * s.usd_to_kes) * 100 : Math.round(remainingUsd * 100);
}
