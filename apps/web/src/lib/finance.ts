import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * The finance page's numbers, worked out in one place. Everything is shown in Kenyan
 * shillings (the hub's currency); dollar costs (AI, live classes) are converted at the
 * rate staff set on the page.
 *
 * Money in / out = entries staff record (finance_entries; monthly items count once in every
 * month they run) + AI and live-class costs logged automatically (session_usage_log).
 */

export const INCOME_CATEGORIES = ['Learner fees', 'Sponsorship', 'Grant', 'Donation', 'Partnership', 'Other income'];
export const EXPENSE_CATEGORIES = ['Hub rent', 'Internet', 'Electricity', 'Staff & facilitators', 'Equipment', 'Software & domain', 'Marketing', 'Transport', 'Other cost'];
export const AI_CATEGORY = 'AI tutor & live classes';

export type FinanceSettings = { usdToKes: number; rwfToKes: number; feePerLearnerMonth: number };
export const DEFAULT_SETTINGS: FinanceSettings = { usdToKes: 129, rwfToKes: 0.09, feePerLearnerMonth: 260 };

export type Entry = {
  id: string;
  kind: 'income' | 'expense';
  category: string;
  amount: number;
  currency: 'KES' | 'USD' | 'RWF';
  occurred_on: string;
  repeats: 'none' | 'monthly';
  ends_on: string | null;
  note: string | null;
};

export type Period = { key: string; label: string; from: Date; to: Date };

const monthStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
const addMonths = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
const endOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59));

export function periodFor(key: string | undefined, now = new Date()): Period {
  const m0 = monthStart(now);
  switch (key) {
    case 'last-month':
      return { key, label: 'Last month', from: addMonths(m0, -1), to: new Date(m0.getTime() - 1) };
    case '3-months':
      return { key, label: 'Last 3 months', from: addMonths(m0, -2), to: endOfDay(now) };
    case 'year':
      return { key, label: 'This year', from: new Date(Date.UTC(now.getUTCFullYear(), 0, 1)), to: endOfDay(now) };
    case 'all':
      return { key, label: 'All time', from: new Date(Date.UTC(2025, 0, 1)), to: endOfDay(now) };
    default:
      return { key: 'month', label: 'This month', from: m0, to: endOfDay(now) };
  }
}

export function toKes(amount: number, currency: string, s: FinanceSettings) {
  if (currency === 'USD') return amount * s.usdToKes;
  if (currency === 'RWF') return amount * s.rwfToKes;
  return amount;
}

/** How much of an entry falls between from and to (monthly items: once per month they run, never in the future). */
export function entryAmountIn(e: Entry, from: Date, to: Date, s: FinanceSettings, now = new Date()) {
  const value = toKes(Number(e.amount), e.currency, s);
  const start = new Date(`${e.occurred_on}T00:00:00Z`);
  if (e.repeats !== 'monthly') return start >= from && start <= to ? value : 0;
  const last = e.ends_on ? new Date(`${e.ends_on}T23:59:59Z`) : now;
  let total = 0;
  for (let m = monthStart(start); m <= to && m <= last && m <= now; m = addMonths(m, 1)) {
    if (addMonths(m, 1) > from) total += value;
  }
  return total;
}

export type UsageRow = { session_id: string; usage_type: string; estimated_cost_usd: number; audio_duration_ms: number; created_at: string };

export async function loadFinance(admin: SupabaseClient, period: Period) {
  const [{ data: settingsRow }, entriesRes, { data: usage }, { data: completions }, { data: enrollments }] = await Promise.all([
    admin.from('app_integrations').select('value').eq('key', 'finance').maybeSingle(),
    admin.from('finance_entries').select('*').order('occurred_on', { ascending: false }),
    admin.from('session_usage_log').select('session_id, usage_type, estimated_cost_usd, audio_duration_ms, created_at').order('created_at', { ascending: false }),
    admin.from('lesson_completions').select('user_id, completed_at'),
    admin.from('enrollments').select('user_id, enrolled_at'),
  ]);
  const settings: FinanceSettings = { ...DEFAULT_SETTINGS, ...((settingsRow?.value as Partial<FinanceSettings>) ?? {}) };
  const ready = !entriesRes.error; // false until migration 0019 has been run
  const entries = (entriesRes.data ?? []) as Entry[];
  const usageRows = (usage ?? []) as UsageRow[];
  const now = new Date();

  const aiIn = (from: Date, to: Date) =>
    usageRows.filter((u) => new Date(u.created_at) >= from && new Date(u.created_at) <= to).reduce((n, u) => n + Number(u.estimated_cost_usd) * settings.usdToKes, 0);
  const sumIn = (kind: 'income' | 'expense', from: Date, to: Date) => entries.filter((e) => e.kind === kind).reduce((n, e) => n + entryAmountIn(e, from, to, settings, now), 0);
  const activeIn = (from: Date, to: Date) => {
    const ids = new Set<string>();
    for (const c of completions ?? []) if (new Date(c.completed_at) >= from && new Date(c.completed_at) <= to) ids.add(c.user_id);
    for (const e of enrollments ?? []) if (e.enrolled_at && new Date(e.enrolled_at) >= from && new Date(e.enrolled_at) <= to) ids.add(e.user_id);
    return ids.size;
  };

  // The chosen period.
  const income = sumIn('income', period.from, period.to);
  const recorded = sumIn('expense', period.from, period.to);
  const ai = aiIn(period.from, period.to);
  const costs = recorded + ai;
  const active = activeIn(period.from, period.to);

  // Where money comes from and goes, in the period.
  const byCategory = (kind: 'income' | 'expense') => {
    const map = new Map<string, number>();
    for (const e of entries.filter((x) => x.kind === kind)) {
      const v = entryAmountIn(e, period.from, period.to, settings, now);
      if (v > 0) map.set(e.category, (map.get(e.category) ?? 0) + v);
    }
    if (kind === 'expense' && ai > 0) map.set(AI_CATEGORY, ai);
    return [...map.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  };

  // Last 12 months, for the chart.
  const months = Array.from({ length: 12 }, (_, i) => {
    const from = addMonths(monthStart(now), i - 11);
    const to = new Date(addMonths(from, 1).getTime() - 1);
    const out = sumIn('expense', from, to) + aiIn(from, to);
    const inc = sumIn('income', from, to);
    return { label: from.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }), year: from.getUTCFullYear(), income: inc, costs: out };
  });

  // Break-even, per month: fixed costs vs what each learner brings in after their own AI cost.
  const last30 = new Date(now.getTime() - 30 * 86400_000);
  const threeMonthsAgo = addMonths(monthStart(now), -3);
  const monthlyRecurring = (kind: 'income' | 'expense', cats?: (c: string) => boolean) =>
    entries
      .filter((e) => e.kind === kind && e.repeats === 'monthly' && (!e.ends_on || new Date(e.ends_on) >= now) && new Date(e.occurred_on) <= now && (!cats || cats(e.category)))
      .reduce((n, e) => n + toKes(Number(e.amount), e.currency, settings), 0);
  const oneOffExpensesPerMonth =
    entries.filter((e) => e.kind === 'expense' && e.repeats === 'none' && new Date(e.occurred_on) >= threeMonthsAgo).reduce((n, e) => n + toKes(Number(e.amount), e.currency, settings), 0) / 3;
  const fixedMonthly = monthlyRecurring('expense') + oneOffExpensesPerMonth;
  const supportMonthly = monthlyRecurring('income', (c) => c !== 'Learner fees');
  const active30 = activeIn(last30, now);
  const aiPerLearner = active30 > 0 ? aiIn(last30, now) / active30 : 0;
  const perLearnerMargin = settings.feePerLearnerMonth - aiPerLearner;
  const gap = Math.max(0, fixedMonthly - supportMonthly);
  const learnersNeeded = perLearnerMargin > 0 ? Math.ceil(gap / perLearnerMargin) : null;

  // Live classes: cost per learner-hour, only for sessions long enough to mean something.
  const sessions = new Map<string, { cost: number; ms: number; at: string }>();
  for (const u of usageRows) {
    const s = sessions.get(u.session_id) ?? { cost: 0, ms: 0, at: u.created_at };
    s.cost += Number(u.estimated_cost_usd);
    if (u.usage_type === 'agent_session') s.ms = u.audio_duration_ms;
    sessions.set(u.session_id, s);
  }
  const real = [...sessions.values()].filter((s) => s.ms >= 60_000);
  const realHours = real.reduce((n, s) => n + s.ms / 3_600_000, 0);
  const usdPerLearnerHour = realHours > 0 ? real.reduce((n, s) => n + s.cost, 0) / realHours : null;

  return {
    ready,
    settings,
    entries,
    period,
    totals: { income, costs, recorded, ai, profit: income - costs, margin: income > 0 ? (income - costs) / income : null },
    learners: {
      active,
      totalEnrolled: new Set((enrollments ?? []).map((e) => e.user_id)).size,
      costPerActive: active ? costs / active : null,
      incomePerActive: active ? income / active : null,
    },
    breakEven: { fixedMonthly, supportMonthly, aiPerLearner, fee: settings.feePerLearnerMonth, perLearnerMargin, learnersNeeded, active30 },
    incomeByCategory: byCategory('income'),
    costsByCategory: byCategory('expense'),
    months,
    live: { sessions: sessions.size, measuredSessions: real.length, hours: realHours, usdPerLearnerHour },
  };
}

export const kes = (n: number) => `KSh ${Math.round(n).toLocaleString('en-KE')}`;
