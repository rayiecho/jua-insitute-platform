'use client';

import { useState } from 'react';
import { PracticeFrame, TaskList, Toast } from '../shared';
import { savePractice } from '../TypingTrainer';
import { PhoneSimPanel } from './PhoneSim';
import { MoneySimPanel } from './MoneySim';
import type { MobileTask } from './shared';

/**
 * The "safe phone, safe money" project: each step opens the practice phone, the practice mobile
 * money menu or a scam check, set up for that step. Progress is saved for the check-up results.
 */

type Step = { id: string; text: string; uses?: string; check: string };

const SCAMS: { from: string; text: string; scam: boolean; why: string }[] = [
  { from: '07XX XXX 640', text: 'Your account will be closed today. Send your PIN to this number to keep it open.', scam: true, why: 'Nobody honest ever asks for your PIN.' },
  { from: 'Official mobile money sender', text: 'Confirmed. You have received 600 from MARY AKINYI. New balance shown.', scam: false, why: 'It comes from the official sender and matches a real payment.' },
  { from: 'Jobs Now', text: 'Shop assistant job, 40,000 a month. Pay 1,500 to book your interview.', scam: true, why: 'Real employers never charge you for a job.' },
  { from: '07XX XXX 212', text: 'Congratulations! You won 30,000. Send 300 to release your prize.', scam: true, why: 'If you have to pay to get a prize, it is a scam.' },
];

const MONEY_START = {
  send: { country_from_profile: true, balance: { KE: 2500, RW: 25000 }, contacts: [{ name: 'Achieng Otieno', number: '07XX XXX 101' }, { name: 'Unknown', number: '07XX XXX 909' }] },
  record: {
    country_from_profile: true,
    opening_balance: 1000,
    mini_statement: [
      { date: '9 Dec', detail: 'Received from customer', amount: 700 },
      { date: '10 Dec', detail: 'Paid for flour', amount: -400 },
      { date: '11 Dec', detail: 'Received from customer', amount: 500 },
    ],
  },
};

function ScamCheck({ onDone }: { onDone: () => void }) {
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {SCAMS.map((x, i) => (
        <div key={i} className="rounded-2xl border border-border bg-white p-3">
          <p className="text-xs font-semibold text-ink/60">From: {x.from}</p>
          <p className="text-sm text-ink">{x.text}</p>
          <div className="mt-2 flex gap-2">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => {
                  const next = { ...marks, [i]: v };
                  setMarks(next);
                  setMsg(v === x.scam ? x.why : 'Look again. ' + x.why);
                  if (SCAMS.every((y, j) => next[j] === y.scam)) onDone();
                }}
                className={`flex-1 rounded-xl border-2 px-2 py-1.5 text-xs font-bold ${marks[i] === v ? (x.scam === v ? 'border-emerald-600 bg-emerald-50' : 'border-red-400 bg-red-50') : 'border-border hover:border-gold'}`}
              >
                {v ? '⚠ Scam' : '✓ Safe'}
              </button>
            ))}
          </div>
        </div>
      ))}
      {msg && <p className="text-sm text-ink/70 sm:col-span-2">{msg}</p>}
    </div>
  );
}

export function MobileProject({ instructions, steps = [], success, nodeId, country = 'KE' }: { instructions?: string; steps?: Step[]; success?: string; nodeId?: string; country?: 'KE' | 'RW' }) {
  const [done, setDone] = useState(0);
  const step = steps[done];
  const finished = done >= steps.length;
  const next = () => {
    const d = done + 1;
    setDone(d);
    savePractice(nodeId, 'project', { done: d, total: steps.length });
  };
  const one = (check: string, text: string): MobileTask[] => [{ id: 'step', text, check }];

  let body: React.ReactNode = null;
  if (step?.uses === 'phone-sim') {
    const start = step.check === 'pins_different' ? { money_pin: '1234' } : step.check === 'data_saver_on' ? { data_usage: [{ app: 'Video app', mb: 820 }, { app: 'WhatsApp', mb: 310 }] } : {};
    const tasks =
      step.check === 'pins_different'
        ? [...one('screen_lock_set', 'Set a screen lock: Settings › Security and privacy › Screen lock.'), ...one('pins_different', 'Make sure it is different from your money PIN (1234). Change the money PIN in the money app if you need to.').map((t) => ({ ...t, id: 'diff' }))]
        : one(step.check, step.text);
    body = <PhoneSimPanel key={step.id} start={start} tasks={tasks} country={country} onAllDone={next} />;
  } else if (step?.uses === 'money-sim') {
    const isSend = /transaction_code|money_sent/.test(step.check);
    const tasks: MobileTask[] = isSend
      ? [
          { id: 'send', text: country === 'RW' ? 'Send RWF 3,000 to Achieng Otieno. Check the name first.' : 'Send KSh 300 to Achieng Otieno. Check the name first.', check: 'money_sent_to:Achieng Otieno' },
          { id: 'code', text: 'Open the confirmation SMS and type the transaction code.', check: 'answer_matches:transaction_code' },
        ]
      : [
          { id: 'open', text: 'Open the mini statement (My account).', check: 'mini_statement_opened' },
          { id: 'rows', text: 'Copy each transaction into the record table.', check: 'record_rows>=3' },
        ];
    body = <MoneySimPanel key={step.id} mode={isSend ? 'send' : 'records'} start={isSend ? MONEY_START.send : MONEY_START.record} tasks={tasks} country={country} onAllDone={next} />;
  } else if (step) {
    body = <ScamCheck key={step.id} onDone={next} />;
  }

  return (
    <PracticeFrame title="Your project" instructions={instructions} done={finished}>
      <TaskList tasks={steps} doneCount={done} />
      <div className="mt-6">{body}</div>
      {finished && <Toast text={success ?? 'Project complete!'} tone="good" />}
    </PracticeFrame>
  );
}
