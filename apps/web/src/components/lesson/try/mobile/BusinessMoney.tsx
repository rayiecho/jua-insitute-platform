'use client';

import { useEffect, useState } from 'react';
import { TaskList, Toast } from '../shared';
import { AnswerBox, MONEY, fmt, type MobileTask } from './shared';

/**
 * Business money practice (Entrepreneurship and Digital Marketing): break-even and pricing, sorting
 * fixed and variable costs, a week of simple records, and separating business from personal money.
 * Example amounts; Rwanda learners see money ×10 in RWF, like the other money practice (units never scale).
 */
type Scenario = { name: string; ad_cost?: number; sales?: number; fixed_costs_month?: number; price?: number; unit_cost?: number };
type Cost = { name: string; kind?: 'fixed' | 'variable' | 'business' | 'personal'; amount: number };
export type BusinessStart = {
  price?: number;
  unit_cost?: number;
  fixed_costs_month?: number;
  price_options?: number[];
  scenarios?: Scenario[];
  income?: number;
  expenses?: Cost[];
  sales?: number[];
  cost_sorting?: boolean;
  record_mode?: boolean;
  separate_mode?: boolean;
};

const num = (s: string) => Number(String(s).replace(/[^\d.-]/g, '')) || 0;
const scaleText = (t: string, k: number) => (k === 1 ? t : t.replace(/\d{1,3}(?:,\d{3})+|\d{3,}/g, (x) => fmt(Number(x.replace(/,/g, '')) * k)));
const doneCount = (tasks: MobileTask[], ok: (t: MobileTask) => boolean) => {
  let n = 0;
  while (n < tasks.length && ok(tasks[n])) n++;
  return n;
};
/** value_equals:<name>=<n>: money scales for Rwanda, counts of things (units) do not. */
const expectedValue = (check: string, k: number) => {
  const m = /^value_equals:([\w]+)=([\d.]+)$/.exec(check);
  if (!m) return null;
  return String(/units/.test(m[1]) ? Number(m[2]) : Number(m[2]) * k);
};

function useDone(tasks: MobileTask[], ok: (t: MobileTask) => boolean, onAllDone?: () => void) {
  const done = doneCount(tasks, ok);
  const complete = tasks.length > 0 && done >= tasks.length;
  useEffect(() => {
    if (complete) onAllDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);
  return { done, complete };
}

/** A small calculator for working out the numbers on the phone. */
function Calculator() {
  const [calc, setCalc] = useState('');
  const e = calc.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  let out = '';
  if (/^[\d+\-*/.() ]+$/.test(e)) {
    try {
      const v = Function(`"use strict";return (${e})`)() as number;
      out = Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '';
    } catch {
      out = '';
    }
  }
  return (
    <div className="rounded-2xl border border-border bg-white p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-tan">Calculator</p>
      <input value={calc} onChange={(x) => setCalc(x.target.value.replace(/[^\d+\-*/×÷−.() ]/g, ''))} inputMode="decimal" placeholder="e.g. (500 - 350) × 5 - 600" aria-label="Calculator" className="mt-2 w-full rounded-lg border-2 border-border px-2 py-1.5 text-sm outline-none focus:border-gold" />
      <p className="mt-1 text-sm font-semibold text-ink">= {out}</p>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-3 border-b border-border px-4 py-2.5 text-sm last:border-0">
    <span className="text-ink/70">{k}</span>
    <b className="text-ink">{v}</b>
  </div>
);

/** Break-even and pricing: the numbers, a calculator, then each question in turn. */
export function BreakEven({ start = {}, tasks, country = 'KE', onAllDone }: { start?: BusinessStart; tasks: MobileTask[]; country?: 'KE' | 'RW'; onAllDone?: () => void }) {
  const k = MONEY[country].scale;
  const cur = MONEY[country].currency;
  const m = (n: number) => `${cur} ${fmt(n * k)}`;
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ t: string; tone: 'good' | 'bad' } | null>(null);
  const scenarios = start.scenarios ?? [];
  const adScenarios = scenarios.filter((s) => s.ad_cost != null && s.sales != null);
  const perUnit = (start.price ?? 0) - (start.unit_cost ?? 0);
  const adResult = (s: Scenario) => (perUnit * (s.sales ?? 0) - (s.ad_cost ?? 0)) * k;
  const resultsRight = adScenarios.length > 0 && adScenarios.every((s) => results[s.name] !== undefined && num(results[s.name]) === adResult(s));
  const ok = (t: MobileTask) => (t.check === 'scenario_results_correct' ? resultsRight : answered.has(t.id));
  const { done, complete } = useDone(tasks, ok, onAllDone);
  const task = tasks[done];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-border bg-white">
          {start.price != null && <Row k="Selling price (each)" v={m(start.price)} />}
          {start.unit_cost != null && <Row k="Cost to make or buy (each)" v={m(start.unit_cost)} />}
          {start.fixed_costs_month != null && <Row k="Fixed costs (each month)" v={m(start.fixed_costs_month)} />}
          {start.price_options?.length ? <Row k="Prices to test" v={start.price_options.map((p) => m(p)).join(' · ')} /> : null}
        </div>
        {scenarios.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-card text-xs uppercase tracking-wide text-ink/55">
                <tr>
                  <th className="px-3 py-2">Option</th>
                  {adScenarios.length ? (
                    <>
                      <th className="px-3 py-2">Ad cost</th>
                      <th className="px-3 py-2">Sold</th>
                      <th className="px-3 py-2">Profit after the ad</th>
                    </>
                  ) : (
                    <>
                      <th className="px-3 py-2">Fixed costs a month</th>
                      <th className="px-3 py-2">Price</th>
                      <th className="px-3 py-2">Cost each</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {scenarios.map((s) => (
                  <tr key={s.name} className="border-t border-border">
                    <td className="px-3 py-2 font-semibold text-ink">{s.name}</td>
                    {s.ad_cost != null ? (
                      <>
                        <td className="px-3 py-2">{m(s.ad_cost)}</td>
                        <td className="px-3 py-2">{s.sales}</td>
                        <td className="px-3 py-2">
                          {task?.check === 'scenario_results_correct' || results[s.name] !== undefined ? (
                            <input
                              value={results[s.name] ?? ''}
                              onChange={(x) => {
                                const next = { ...results, [s.name]: x.target.value };
                                setResults(next);
                                const all = adScenarios.every((z) => next[z.name] !== undefined && num(next[z.name]) === adResult(z));
                                if (all) setMsg({ t: 'All right. Profit after the ad = profit per item × items sold − ad cost.', tone: 'good' });
                              }}
                              inputMode="numeric"
                              aria-label={`Profit after the ad for ${s.name}`}
                              className={`w-28 rounded-lg border-2 px-2 py-1 text-right outline-none ${results[s.name] && num(results[s.name]) === adResult(s) ? 'border-emerald-500' : 'border-border focus:border-gold'}`}
                            />
                          ) : (
                            <span className="text-ink/40">…</span>
                          )}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2">{s.fixed_costs_month != null ? m(s.fixed_costs_month) : '—'}</td>
                        <td className="px-3 py-2">{s.price != null ? m(s.price) : '—'}</td>
                        <td className="px-3 py-2">{s.unit_cost != null ? m(s.unit_cost) : '—'}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {task?.check === 'scenario_results_correct' && <p className="border-t border-border px-3 py-2 text-xs text-ink/60">Profit after the ad = (price − cost) × pairs sold − ad cost. A loss is a minus number, like -300.</p>}
          </div>
        )}
        <p className="rounded-2xl bg-card px-4 py-3 text-sm text-ink/75">
          <b className="text-ink">Profit per item</b> = price − cost to make it. <b className="text-ink">Break-even</b> = costs to cover ÷ profit per item (round up to a whole item).
        </p>
        <Calculator />
        {task && task.check !== 'scenario_results_correct' && (
          <AnswerBox
            key={task.id}
            task={{ ...task, text: scaleText(task.text, k) }}
            expected={expectedValue(task.check, k) ?? ''}
            onRight={() => {
              setAnswered(new Set([...answered, task.id]));
              setMsg({ t: 'Right!', tone: 'good' });
            }}
            onWrong={(t) => setMsg({ t, tone: 'bad' })}
          />
        )}
      </div>
      <div>
        <TaskList tasks={tasks.map((t) => ({ ...t, text: scaleText(t.text, k) }))} doneCount={done} />
        {msg && <Toast text={msg.t} tone={msg.tone} />}
        {complete && <Toast text="You can work out whether a business makes money. Well done!" tone="good" />}
      </div>
    </div>
  );
}

/** Budget variants for a business: sort fixed and variable costs, keep a week's records, or separate business and personal money. */
export function BusinessBudget({ start = {}, tasks, country = 'KE', onAllDone }: { start?: BusinessStart; tasks: MobileTask[]; country?: 'KE' | 'RW'; onAllDone?: () => void }) {
  const k = MONEY[country].scale;
  const cur = MONEY[country].currency;
  const m = (n: number) => `${cur} ${fmt(n)}`;
  const list = (start.expenses ?? []).map((e) => ({ ...e, amount: e.amount * k }));
  const kinds = start.separate_mode ? (['business', 'personal'] as const) : (['fixed', 'variable'] as const);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [own, setOwn] = useState<{ name: string; kind: string }[]>([]);
  const [ownName, setOwnName] = useState('');
  const [salary, setSalary] = useState('');
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<{ t: string; tone: 'good' | 'bad' } | null>(null);

  const sorted = list.every((e) => !e.kind || marks[e.name] === e.kind);
  const income = (start.income ?? 0) * k;
  const business = list.filter((e) => e.kind === 'business').reduce((s, e) => s + e.amount, 0);
  const pay = num(salary);
  // A salary the business can afford: after business costs and the salary, the stock can still be bought again.
  const salaryOk = sorted && pay > 0 && income - business - pay >= 0;
  const ok = (t: MobileTask) => {
    if (t.check === 'expenses_sorted_correctly') return sorted;
    const own_ = /^own_costs_added>=(\d+)$/.exec(t.check);
    if (own_) return own.length >= Number(own_[1]) && own.every((o) => o.kind);
    if (t.check === 'salary_set_and_restock_ok') return salaryOk;
    return answered.has(t.id);
  };
  const { done, complete } = useDone(tasks, ok, onAllDone);
  const task = tasks[done];
  const answerTask = task && (task.check.startsWith('value_equals:') || task.check.startsWith('answer_given')) ? task : null;
  const sales = (start.sales ?? []).map((s) => s * k);
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-4">
        {start.separate_mode && (
          <div className="flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-white">
            <span className="text-white/70">Money from sales this week</span>
            <b className="font-serif text-2xl text-gold">{m(income)}</b>
          </div>
        )}
        {start.record_mode && sales.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <p className="bg-emerald-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-emerald-900">Money in: sales book</p>
            {sales.map((s, i) => (
              <Row key={i} k={DAYS[i] ?? `Day ${i + 1}`} v={m(s)} />
            ))}
          </div>
        )}
        <div className="overflow-hidden rounded-2xl border border-border bg-white">
          {start.record_mode && <p className="bg-red-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-red-900">Money out: expenses</p>}
          {list.map((e) => (
            <div key={e.name} className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-0">
              <span className="min-w-[9rem] flex-1 font-semibold text-ink">{e.name}</span>
              {e.kind && (
                <span className="flex gap-1.5">
                  {kinds.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setMarks({ ...marks, [e.name]: v });
                        setMsg(
                          v === e.kind
                            ? null
                            : {
                                t:
                                  e.kind === 'fixed'
                                    ? `${e.name} is fixed: you pay it whether you sell a lot or nothing.`
                                    : e.kind === 'variable'
                                      ? `${e.name} is variable: it goes up and down with how much you sell.`
                                      : e.kind === 'business'
                                        ? `${e.name} is for the business: it helps the business earn.`
                                        : `${e.name} is personal: it comes out of your own salary, not the business.`,
                                tone: 'bad',
                              },
                        );
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${marks[e.name] === v ? (v === e.kind ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white') : 'bg-white text-ink/70 ring-1 ring-border'}`}
                    >
                      {v}
                    </button>
                  ))}
                </span>
              )}
              <span className="w-28 text-right text-ink/80">{m(e.amount)}</span>
            </div>
          ))}
        </div>

        {start.cost_sorting && sorted && (
          <div className="rounded-2xl border-2 border-gold/60 bg-gold/10 p-4">
            <p className="text-sm font-semibold text-ink">Your own business idea: add its costs and sort each one.</p>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (ownName.trim().length < 3) return setMsg({ t: 'Write the name of a cost, like "Rent for the stall".', tone: 'bad' });
                if (own.some((o) => o.name.toLowerCase() === ownName.trim().toLowerCase())) return setMsg({ t: 'You added that one already.', tone: 'bad' });
                setOwn([...own, { name: ownName.trim(), kind: '' }]);
                setOwnName('');
              }}
            >
              <input value={ownName} onChange={(x) => setOwnName(x.target.value)} placeholder="A cost, e.g. Transport to the market" aria-label="Your cost" className="min-w-0 flex-1 rounded-lg border-2 border-border bg-white px-3 py-2 text-sm outline-none focus:border-gold" />
              <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                Add
              </button>
            </form>
            {own.length > 0 && (
              <ul className="mt-3 space-y-2">
                {own.map((o, i) => (
                  <li key={o.name} className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm">
                    <span className="flex-1 text-ink">{o.name}</span>
                    {(['fixed', 'variable'] as const).map((v) => (
                      <button key={v} type="button" onClick={() => setOwn(own.map((x, j) => (j === i ? { ...x, kind: v } : x)))} className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${o.kind === v ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
                        {v}
                      </button>
                    ))}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-ink/60">Fixed: the same each month, whatever you sell. Variable: more sales, more of this cost.</p>
          </div>
        )}

        {start.separate_mode && sorted && (
          <div className="rounded-2xl border-2 border-gold/60 bg-gold/10 p-4 text-sm">
            <p className="font-semibold text-ink">Business costs this week: {m(business)}. Set a fixed weekly salary for the owner.</p>
            <label className="mt-2 flex items-center gap-2 text-ink/75">
              Salary {cur}
              <input value={salary} onChange={(x) => setSalary(x.target.value)} inputMode="numeric" aria-label="Weekly salary" className="w-28 rounded-lg border-2 border-border bg-white px-2 py-1 text-right text-ink outline-none focus:border-gold" />
            </label>
            {pay > 0 && (
              <p className={`mt-2 ${salaryOk ? 'text-emerald-800' : 'text-red-800'}`}>
                Left in the business after costs and salary: <b>{m(income - business - pay)}</b>
                {salaryOk ? '. The stock can be bought again next week.' : '. Too much: the business could not restock. Lower the salary.'}
              </p>
            )}
            <p className="mt-1 text-xs text-ink/60">Personal spending, like lunch and fares, comes out of the salary, never from the business money.</p>
          </div>
        )}

        {(start.record_mode || answerTask) && <Calculator />}
        {answerTask && (
          <AnswerBox
            key={answerTask.id}
            task={{ ...answerTask, text: scaleText(answerTask.text, k) }}
            expected={expectedValue(answerTask.check, k) ?? ''}
            onRight={() => {
              setAnswered(new Set([...answered, answerTask.id]));
              setMsg({ t: 'Right!', tone: 'good' });
            }}
            onWrong={(t) => setMsg({ t, tone: 'bad' })}
          />
        )}
      </div>
      <div>
        <TaskList tasks={tasks.map((t) => ({ ...t, text: scaleText(t.text, k) }))} doneCount={done} />
        {msg && <Toast text={msg.t} tone={msg.tone} />}
        {complete && <Toast text="Clear business money. Well done!" tone="good" />}
      </div>
    </div>
  );
}
