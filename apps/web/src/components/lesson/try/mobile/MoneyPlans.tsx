'use client';

import { useEffect, useState } from 'react';
import { TaskList, Toast } from '../shared';
import { MONEY, fmt, type MobileTask } from './shared';

/**
 * Money planning for Phones, Money and Safety week 5: a monthly budget (needs, wants, saving first,
 * a saving goal) and comparing loan offers (total to repay, the cheapest safe offer, and whether
 * borrowing makes sense). Example amounts; Rwanda learners see them ×10 in RWF, like the other
 * money practice.
 */

type Expense = { name: string; kind: 'need' | 'want'; amount: number };
type Offer = { name: string; fee_percent: number; late_penalty?: string; licensed?: boolean };
export type PlanStart = { income?: number; expenses?: Expense[]; amount?: number; days?: number; offers?: Offer[]; goal?: number };

const num = (s: string) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
const scaleText = (t: string, k: number) => (k === 1 ? t : t.replace(/\d{1,3}(?:,\d{3})+|\d{3,}/g, (x) => fmt(Number(x.replace(/,/g, '')) * k)));
/** How many tasks are done, in order. */
const doneCount = (tasks: MobileTask[], ok: (check: string) => boolean) => {
  let n = 0;
  while (n < tasks.length && ok(tasks[n].check)) n++;
  return n;
};

export function BudgetPlan({ start = {}, tasks, country = 'KE', onAllDone }: { start?: PlanStart; tasks: MobileTask[]; country?: 'KE' | 'RW'; onAllDone?: () => void }) {
  const k = MONEY[country].scale;
  const cur = MONEY[country].currency;
  const income = (start.income ?? 6000) * k;
  const list = (start.expenses ?? []).map((e) => ({ ...e, amount: e.amount * k }));
  const goalFromTask = num(tasks.find((t) => t.check === 'goal_months_calculated')?.text.match(/(\d{1,3}(?:,\d{3})+|\d{4,})/)?.[1] ?? '');
  const goal = (start.goal ?? (goalFromTask || 12000)) * k;
  const minSave = (c: string) => Number(c.slice('savings>='.length)) * k;

  const [kinds, setKinds] = useState<Record<string, 'need' | 'want'>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>(Object.fromEntries(list.map((e) => [e.name, String(e.amount)])));
  const [savings, setSavings] = useState('');
  const [months, setMonths] = useState('');
  const [msg, setMsg] = useState<{ t: string; tone: 'good' | 'bad' } | null>(null);

  const sorted = list.every((e) => kinds[e.name] === e.kind);
  const save = num(savings);
  // Needs keep their amount; only wants can be cut.
  const spend = list.reduce((s, e) => s + (e.kind === 'need' ? e.amount : num(amounts[e.name] ?? '0')), 0);
  const left = income - spend - save;
  const rightMonths = save > 0 ? Math.ceil(goal / save) : 0;
  const ok = (c: string) => {
    if (c === 'expenses_sorted_correctly') return sorted;
    if (c.startsWith('savings>=')) return sorted && save >= minSave(c);
    if (c === 'budget_balanced') return sorted && save > 0 && left >= 0;
    if (c === 'goal_months_calculated') return sorted && save > 0 && left >= 0 && num(months) === rightMonths;
    return false;
  };
  const done = doneCount(tasks, ok);
  const complete = done >= tasks.length && tasks.length > 0;
  useEffect(() => {
    if (complete) onAllDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);
  const shownTasks = tasks.map((t) => ({ ...t, text: scaleText(t.text, k) }));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-white">
          <span className="text-white/70">Money coming in this month</span>
          <b className="font-serif text-2xl text-gold">
            {cur} {fmt(income)}
          </b>
        </div>
        <div className="overflow-hidden rounded-2xl border border-border">
          {list.map((e) => {
            const mark = kinds[e.name];
            const editable = sorted && e.kind === 'want';
            return (
              <div key={e.name} className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-0">
                <span className="min-w-[9rem] flex-1 font-semibold text-ink">{e.name}</span>
                <span className="flex gap-1.5">
                  {(['need', 'want'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setKinds({ ...kinds, [e.name]: v });
                        setMsg(v === e.kind ? null : { t: e.kind === 'need' ? `${e.name} is a need: life or work stops without it.` : `${e.name} is a want: nice to have, but it can wait.`, tone: 'bad' });
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${mark === v ? (v === e.kind ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white') : 'bg-white text-ink/70 ring-1 ring-border'}`}
                    >
                      {v}
                    </button>
                  ))}
                </span>
                {editable ? (
                  <label className="flex items-center gap-1 text-sm text-ink/70">
                    {cur}
                    <input value={amounts[e.name]} onChange={(x) => setAmounts({ ...amounts, [e.name]: x.target.value })} inputMode="numeric" aria-label={`Amount for ${e.name}`} className="w-24 rounded-lg border-2 border-border px-2 py-1 text-right text-ink outline-none focus:border-gold" />
                  </label>
                ) : (
                  <span className="w-28 text-right text-ink/80">
                    {cur} {fmt(e.amount)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {sorted && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
              Savings, put aside first
              <span className="mt-1 flex items-center gap-1 font-normal">
                {cur}
                <input value={savings} onChange={(x) => setSavings(x.target.value)} inputMode="numeric" aria-label="Savings" className="w-28 rounded-lg border-2 border-emerald-200 px-2 py-1 text-right text-ink outline-none focus:border-emerald-500" />
              </span>
            </label>
            <div className={`rounded-2xl p-4 text-sm ${left < 0 ? 'bg-red-50 text-red-900' : 'bg-card text-ink'}`}>
              <p className="font-semibold">Left at the end of the month</p>
              <p className="mt-1 font-serif text-2xl">
                {cur} {fmt(left)}
              </p>
              {left < 0 && <p className="mt-1">You are spending more than comes in. Cut a want.</p>}
            </div>
          </div>
        )}
        {sorted && save > 0 && left >= 0 && (
          <label className="block rounded-2xl border border-border p-4 text-sm font-semibold text-ink">
            Saving goal: {cur} {fmt(goal)}. Saving {cur} {fmt(save)} a month, how many months?
            <input
              value={months}
              onChange={(x) => {
                setMonths(x.target.value);
                const m = num(x.target.value);
                if (m && m !== rightMonths) setMsg({ t: `Divide the goal by what you save each month: ${fmt(goal)} ÷ ${fmt(save)}, then round up to a whole month.`, tone: 'bad' });
                else if (m === rightMonths) setMsg({ t: `Right: ${rightMonths} months. Save a little more each month and you get there sooner.`, tone: 'good' });
              }}
              inputMode="numeric"
              aria-label="Months to the goal"
              className="mt-2 block w-28 rounded-lg border-2 border-border px-2 py-1 font-normal outline-none focus:border-gold"
            />
          </label>
        )}
      </div>
      <div>
        <TaskList tasks={shownTasks} doneCount={done} />
        {msg && <Toast text={msg.t} tone={msg.tone} />}
        {done >= tasks.length && tasks.length > 0 && <Toast text="A balanced plan, with savings first. Well done!" tone="good" />}
      </div>
    </div>
  );
}

export function LoanCompare({ start = {}, tasks, country = 'KE', onAllDone }: { start?: PlanStart; tasks: MobileTask[]; country?: 'KE' | 'RW'; onAllDone?: () => void }) {
  const k = MONEY[country].scale;
  const cur = MONEY[country].currency;
  const amount = (start.amount ?? 3000) * k;
  const offers = start.offers ?? [];
  const total = (o: Offer) => Math.round(amount * (1 + o.fee_percent / 100));
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState('');
  const [purpose, setPurpose] = useState('');
  const [msg, setMsg] = useState<{ t: string; tone: 'good' | 'bad' } | null>(null);
  const totalsOk = offers.every((o) => num(typed[o.name] ?? '') === total(o));
  const ok = (c: string) => {
    if (c === 'loan_totals_correct') return totalsOk;
    if (c.startsWith('chose_offer:')) return totalsOk && chosen === c.slice(12);
    if (c.startsWith('chose_purpose:')) return purpose === c.slice(14);
    return false;
  };
  const done = doneCount(tasks, ok);
  const complete = done >= tasks.length && tasks.length > 0;
  useEffect(() => {
    if (complete) onAllDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);
  const best = tasks.find((t) => t.check.startsWith('chose_offer:'))?.check.slice(12);
  const wantPurpose = tasks.find((t) => t.check.startsWith('chose_purpose:'))?.check.slice(14);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-4">
        <p className="rounded-2xl bg-ink px-5 py-4 text-white">
          Borrowing <b className="text-gold">
            {cur} {fmt(amount)}
          </b>{' '}
          for {start.days ?? 30} days. Total to repay = amount + fee.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {offers.map((o) => {
            const v = typed[o.name] ?? '';
            const right = num(v) === total(o);
            return (
              <div key={o.name} className={`rounded-2xl border-2 p-4 ${chosen === o.name ? 'border-gold bg-gold/10' : 'border-border bg-white'}`}>
                <p className="font-serif text-lg font-semibold text-ink">{o.name}</p>
                <p className="text-sm text-ink/70">Fee: {o.fee_percent}% of the loan</p>
                <p className="text-sm text-ink/70">If late: {o.late_penalty ?? '—'}</p>
                <p className={`mt-1 text-xs font-bold ${o.licensed ? 'text-emerald-700' : 'text-red-700'}`}>{o.licensed ? '✓ Licensed' : '⚠ Not licensed'}</p>
                <label className="mt-3 block text-xs font-semibold text-ink/70">
                  Total to repay ({cur})
                  <input value={v} onChange={(x) => setTyped({ ...typed, [o.name]: x.target.value })} inputMode="numeric" aria-label={`Total to repay for ${o.name}`} className={`mt-1 block w-full rounded-lg border-2 px-2 py-1 text-ink outline-none ${v ? (right ? 'border-emerald-400' : 'border-red-300') : 'border-border'} focus:border-gold`} />
                </label>
                {v && !right && <p className="mt-1 text-xs text-red-700">Work it out: {fmt(amount)} + {o.fee_percent}% of {fmt(amount)}.</p>}
                {totalsOk && (
                  <button
                    type="button"
                    onClick={() => {
                      setChosen(o.name);
                      setMsg(o.name === best ? { t: 'Good choice: the lowest total, and a lender you can trust.', tone: 'good' } : { t: !o.licensed ? 'Careful: this lender is not licensed, and threatens to shame you if you are late.' : 'This one is safe, but another safe offer costs less in total.', tone: 'bad' });
                    }}
                    className="mt-3 w-full rounded-full bg-ink px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    Choose {o.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {wantPurpose && (
          <div className="rounded-2xl border border-border p-4">
            <p className="font-semibold text-ink">What is the loan for?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ['stock', 'Stock I will sell in 2 weeks'],
                ['celebration', 'A celebration'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setPurpose(v);
                    setMsg(v === wantPurpose ? { t: 'Right: the stock earns money to repay the loan. A celebration does not, so you would repay from money you need.', tone: 'good' } : { t: 'Think again: a celebration does not earn the money to repay the loan and its fee.', tone: 'bad' });
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${purpose === v ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-border'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div>
        <TaskList tasks={tasks.map((t) => ({ ...t, text: scaleText(t.text, k) }))} doneCount={done} />
        {msg && <Toast text={msg.t} tone={msg.tone} />}
        {done >= tasks.length && tasks.length > 0 && <Toast text="You compared the real cost and borrowed for a reason that pays it back. Well done!" tone="good" />}
      </div>
    </div>
  );
}
