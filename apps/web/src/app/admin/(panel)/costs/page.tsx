import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { PageHeader } from '@/components/admin/ui';
import { EntryActions, FinanceSettingsForm, RecordMoney } from '@/components/admin/FinanceControls';
import { AI_CATEGORY, EXPENSE_CATEGORIES, INCOME_CATEGORIES, kes, loadFinance, periodFor, toKes } from '@/lib/finance';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Finance · Jua admin' };

const PERIODS = [
  ['month', 'This month'],
  ['last-month', 'Last month'],
  ['3-months', 'Last 3 months'],
  ['year', 'This year'],
  ['all', 'All time'],
] as const;

const GOLD = '#E8A93C';
const INK = '#17140F';

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{label}</p>
      <p className={`mt-2 font-serif text-[1.7rem] font-semibold leading-none ${tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-700' : 'text-ink'}`}>{value}</p>
      {sub && <p className="mt-2 text-xs text-ink/55">{sub}</p>}
    </div>
  );
}

/** Money in (gold) and money out (charcoal) per month; hover a month for its numbers. */
function MonthsChart({ months }: { months: { label: string; year: number; income: number; costs: number }[] }) {
  const W = 720, H = 220, top = 12, bottom = 26, left = 8;
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.costs]));
  const slot = (W - left) / months.length;
  const bw = Math.min(16, slot / 3);
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  return (
    <figure>
      <div className="mb-3 flex gap-5 text-xs text-ink/70">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: GOLD }} /> Money in</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: INK }} /> Money out</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Money in and money out for the last 12 months">
        {[0.5, 1].map((f) => (
          <line key={f} x1={left} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="#eadcc3" strokeDasharray="3 4" />
        ))}
        <line x1={left} x2={W} y1={H - bottom} y2={H - bottom} stroke="#d9cbb0" />
        {months.map((m, i) => {
          const cx = left + slot * i + slot / 2;
          const net = m.income - m.costs;
          return (
            <g key={`${m.label}-${m.year}`}>
              <title>{`${m.label} ${m.year}: in ${kes(m.income)}, out ${kes(m.costs)}, ${net >= 0 ? 'profit' : 'loss'} ${kes(Math.abs(net))}`}</title>
              <rect x={cx - slot / 2} y={top} width={slot} height={H - top - bottom} fill="transparent" />
              <rect x={cx - bw - 1} y={y(m.income)} width={bw} height={Math.max(0, H - bottom - y(m.income))} rx="3" fill={GOLD} />
              <rect x={cx + 1} y={y(m.costs)} width={bw} height={Math.max(0, H - bottom - y(m.costs))} rx="3" fill={INK} />
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill="#7a705f">
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function Breakdown({ title, rows, total, color }: { title: string; rows: { category: string; amount: number }[]; total: number; color: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <p className="font-serif text-lg font-semibold text-ink">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink/50">Nothing recorded in this period.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.category}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-ink">{r.category}</span>
                <span className="shrink-0 font-semibold text-ink">{kes(r.amount)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-card">
                <div className="h-full rounded-full" style={{ width: `${Math.max(2, (r.amount / (total || 1)) * 100)}%`, background: color }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await assertAdminPage('finance');
  const period = periodFor((await searchParams).p);
  const f = await loadFinance(createAdminClient(), period);
  const { totals, learners, breakEven: be } = f;
  const usd = (n: number) => `$${(n / f.settings.usdToKes).toFixed(2)}`;

  return (
    <div className="w-full max-w-6xl text-ink">
      <PageHeader title="Finance" description="Money in, money out and profit. AI tutor and live-class costs are added automatically; everything else is what you record here." />

      {!f.ready && (
        <div className="mb-6 rounded-2xl border border-amber/40 bg-amber/10 p-4 text-sm">
          Recording money needs the finance table: run migration <b>0019_finance_and_practice.sql</b> in Supabase. AI costs below already work.
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {PERIODS.map(([key, label]) => (
          <Link key={key} href={`/admin/costs?p=${key}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${period.key === key ? 'bg-ink text-white' : 'border border-border bg-white text-ink/70 hover:border-gold'}`}>
            {label}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Money in" value={kes(totals.income)} sub={usd(totals.income)} />
        <Kpi label="Money out" value={kes(totals.costs)} sub={`AI & classes ${kes(totals.ai)} · other ${kes(totals.recorded)}`} />
        <Kpi label={totals.profit >= 0 ? 'Profit' : 'Loss'} value={kes(Math.abs(totals.profit))} tone={totals.profit >= 0 ? 'good' : 'bad'} sub={totals.margin != null ? `${Math.round(totals.margin * 100)}% of money in` : 'No money in yet'} />
        <Kpi
          label="Learners active"
          value={String(learners.active)}
          sub={learners.costPerActive != null ? `Cost ${kes(learners.costPerActive)} · in ${kes(learners.incomePerActive ?? 0)} per learner` : `${learners.totalEnrolled} enrolled in total`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-serif text-lg font-semibold">Break-even, per month</p>
              <p className="text-xs text-ink/50">From your monthly costs, the fee, and the last 30 days of AI use</p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-ink/55">Fixed costs a month</p>
                <p className="text-lg font-semibold">{kes(be.fixedMonthly)}</p>
                {be.supportMonthly > 0 && <p className="text-xs text-emerald-700">minus {kes(be.supportMonthly)} monthly support</p>}
              </div>
              <div>
                <p className="text-xs text-ink/55">Each learner brings in</p>
                <p className="text-lg font-semibold">{kes(be.perLearnerMargin)}</p>
                <p className="text-xs text-ink/55">
                  fee {kes(be.fee)} − AI {kes(be.aiPerLearner)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink/55">Learners needed</p>
                <p className="text-lg font-semibold">{be.learnersNeeded == null ? '—' : be.learnersNeeded}</p>
                <p className="text-xs text-ink/55">{be.active30} active in the last 30 days</p>
              </div>
            </div>
            {be.fixedMonthly === 0 ? (
              <p className="mt-4 rounded-xl bg-card p-3 text-sm text-ink/75">Record your regular costs (hub rent, internet, facilitators) with “Repeats every month” to see how many learners you need to break even.</p>
            ) : be.learnersNeeded == null ? (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-900">Each learner costs more in AI than the fee brings in. Raise the fee, find a sponsor per learner, or lower AI use.</p>
            ) : be.learnersNeeded === 0 ? (
              <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Monthly support already covers the fixed costs. Every learner adds profit.</p>
            ) : (
              <div className="mt-4">
                <div className="h-3 overflow-hidden rounded-full bg-card">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, (be.active30 / be.learnersNeeded) * 100)}%` }} />
                </div>
                <p className="mt-2 text-sm text-ink/70">
                  {be.active30 >= be.learnersNeeded ? 'Above break-even. ' : `${be.learnersNeeded - be.active30} more paying learners to break even. `}
                  Set the fee in the settings on the right.
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5">
            <p className="mb-4 font-serif text-lg font-semibold">The last 12 months</p>
            <MonthsChart months={f.months} />
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <Breakdown title="Where money comes from" rows={f.incomeByCategory} total={totals.income} color={GOLD} />
            <Breakdown title="Where money goes" rows={f.costsByCategory} total={totals.costs} color={INK} />
          </div>

          <section className="rounded-2xl border border-border bg-white">
            <p className="border-b border-border px-5 py-4 font-serif text-lg font-semibold">Recorded money</p>
            {f.entries.length === 0 ? (
              <p className="px-5 py-6 text-sm text-ink/50">Nothing recorded yet. Use “Record money” to add fees, sponsorships, rent and other costs.</p>
            ) : (
              <div className="divide-y divide-border">
                {f.entries.map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${e.kind === 'income' ? 'bg-gold' : 'bg-ink'}`} />
                    <span className="w-24 shrink-0 text-ink/55">{e.occurred_on}</span>
                    <span className="min-w-0 flex-1">
                      <b className="font-semibold">{e.category}</b>
                      {e.repeats === 'monthly' && <span className="ml-2 rounded-full bg-card px-2 py-0.5 text-xs text-ink/65">{e.ends_on ? `monthly until ${e.ends_on}` : 'every month'}</span>}
                      {e.note && <span className="block truncate text-ink/55">{e.note}</span>}
                    </span>
                    <span className={`shrink-0 font-semibold ${e.kind === 'income' ? 'text-emerald-700' : 'text-ink'}`}>
                      {e.kind === 'income' ? '+' : '−'} {e.currency} {Number(e.amount).toLocaleString('en-KE')}
                      {e.currency !== 'KES' && <span className="block text-right text-xs font-normal text-ink/50">{kes(toKes(Number(e.amount), e.currency, f.settings))}</span>}
                    </span>
                    <EntryActions id={e.id} monthly={e.repeats === 'monthly'} ended={Boolean(e.ends_on)} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5">
            <p className="mb-4 font-serif text-lg font-semibold">Record money</p>
            <RecordMoney incomeCategories={INCOME_CATEGORIES} expenseCategories={EXPENSE_CATEGORIES} />
          </section>
          <section className="rounded-2xl border border-border bg-white p-5">
            <p className="font-serif text-lg font-semibold">{AI_CATEGORY}</p>
            <p className="mt-1 text-xs text-ink/55">Logged automatically after every live session, from the providers&apos; list prices (estimates, not invoices).</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink/60">Sessions</dt><dd className="font-semibold">{f.live.sessions}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">Teaching hours</dt><dd className="font-semibold">{f.live.hours.toFixed(1)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-ink/60">Cost per learner-hour</dt>
                <dd className="font-semibold">{f.live.usdPerLearnerHour == null ? '—' : `$${f.live.usdPerLearnerHour.toFixed(2)}`}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-ink/50">
              Counts only sessions of 1 minute or longer ({f.live.measuredSessions} of {f.live.sessions}); very short test sessions made the hourly cost look huge.
            </p>
          </section>
          <section className="rounded-2xl border border-border bg-white p-5">
            <p className="mb-4 font-serif text-lg font-semibold">Settings</p>
            <FinanceSettingsForm {...f.settings} />
          </section>
        </aside>
      </div>
    </div>
  );
}
