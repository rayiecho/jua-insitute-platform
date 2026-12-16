'use client';

import { useState } from 'react';

export type CohortCostDefaults = {
  costPerHour: number;
  learners: number;
  groups: number;
  programmes: number;
  officeHoursPerWeek: number;
  officeHourMinutes: number;
  oneToOneMinutesMonth: number;
};

const FREE_AGENT_MINUTES = 1000; // LiveKit Build plan, per month (lib/livekitBudget.ts)
const usd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: n < 100 ? 2 : 0 })}`;

/**
 * Estimated voice cost of one cohort for the current settings (brief section 10): group classes,
 * AI office hours and the monthly one-to-one allowance, priced at the measured cost per tutor-hour.
 * Change any number to see the effect before changing the real settings.
 */
export function CohortCost({ d }: { d: CohortCostDefaults }) {
  const [v, setV] = useState({
    costPerHour: Math.round(d.costPerHour * 100) / 100,
    learners: d.learners,
    groups: d.groups,
    classesPerWeek: 1,
    classMinutes: 45,
    weeks: 12,
    programmes: d.programmes,
    officeHoursPerWeek: d.officeHoursPerWeek,
    officeHourMinutes: d.officeHourMinutes,
    oneToOneMinutesMonth: d.oneToOneMinutesMonth,
    oneToOneUse: 50,
  });
  const months = v.weeks / 4.33;
  const classHours = (v.groups * v.classesPerWeek * v.weeks * v.classMinutes) / 60;
  const officeHours = (v.programmes * v.officeHoursPerWeek * v.weeks * v.officeHourMinutes) / 60;
  const oneToOneHours = (v.learners * (v.oneToOneUse / 100) * v.oneToOneMinutesMonth * months) / 60;
  const hours = classHours + officeHours + oneToOneHours;
  const total = hours * v.costPerHour;
  const agentMinutesMonth = (hours * 60) / months;
  const num = (k: keyof typeof v, label: string, step = 1) => (
    <label className="text-sm text-ink/75">
      {label}
      <input type="number" min={0} step={step} value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) || 0 })} className="mt-1 block w-full rounded-lg border border-border bg-white px-2 py-1.5 text-ink" />
    </label>
  );
  return (
    <div className="mt-4 rounded-2xl border border-border bg-white p-5">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {num('learners', 'Learners in the cohort')}
        {num('groups', 'Class groups')}
        {num('classesPerWeek', 'Classes per group a week')}
        {num('classMinutes', 'Class length (min)')}
        {num('weeks', 'Weeks')}
        {num('costPerHour', 'Cost per tutor-hour (US$)', 0.01)}
        {num('programmes', 'Programmes with office hours')}
        {num('officeHoursPerWeek', 'Office hours a week each')}
        {num('officeHourMinutes', 'Office hour length (min)')}
        {num('oneToOneMinutesMonth', '1:1 minutes a month each')}
        {num('oneToOneUse', '% of learners using 1:1')}
      </div>
      <table className="mt-5 w-full text-sm">
        <tbody>
          {[
            ['Group classes', classHours],
            ['AI office hours', officeHours],
            ['One-to-one sessions', oneToOneHours],
          ].map(([label, h]) => (
            <tr key={label as string} className="border-t border-border">
              <td className="py-2 text-ink/75">{label as string}</td>
              <td className="py-2 text-right">{(h as number).toFixed(0)} hours</td>
              <td className="py-2 text-right font-semibold text-ink">{usd((h as number) * v.costPerHour)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-ink/20">
            <td className="py-2 font-semibold text-ink">Whole cohort</td>
            <td className="py-2 text-right">{hours.toFixed(0)} hours</td>
            <td className="py-2 text-right text-lg font-semibold text-ink">{usd(total)}</td>
          </tr>
          <tr>
            <td className="py-1 text-ink/60">Per learner</td>
            <td />
            <td className="py-1 text-right text-ink/75">{v.learners ? usd(total / v.learners) : '–'}</td>
          </tr>
        </tbody>
      </table>
      <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${agentMinutesMonth > FREE_AGENT_MINUTES ? 'bg-amber/10 text-ink' : 'bg-emerald-50 text-emerald-900'}`}>
        About <b>{Math.round(agentMinutesMonth).toLocaleString('en-US')} AI tutor minutes a month</b>.{' '}
        {agentMinutesMonth > FREE_AGENT_MINUTES
          ? `That is more than the ${FREE_AGENT_MINUTES.toLocaleString('en-US')} free minutes on LiveKit's free plan: a paid plan is needed before the cohort starts.`
          : `Within the ${FREE_AGENT_MINUTES.toLocaleString('en-US')} free minutes on LiveKit's free plan.`}{' '}
        If every group&apos;s class were at the same hour, {v.groups} rooms would run at once.
      </p>
      <p className="mt-2 text-xs text-ink/50">An estimate: the cost per tutor-hour is measured from real sessions (above). A class with many learners speaking costs a little more in speech to text. Text chat with the AI tutor and lesson help are not included (they cost cents).</p>
    </div>
  );
}
