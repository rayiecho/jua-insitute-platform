'use client';

import { useEffect, useState } from 'react';
import { TaskList, Toast } from '../shared';

/**
 * Shared by the practice phone (phone-sim) and the practice mobile money menu (money-sim):
 * task ticking from "facts" the simulator records, and the answer box for answer_matches /
 * answer_given steps. See content/courses/phones-money-safety/NEW_CHECKS.md.
 */

export type MobileTask = { id: string; text: string; check: string };
export type Msg = { text: string; tone: 'good' | 'bad' | 'info' } | null;

/** "Mary 500, Halima 1000" and "halima 1,000 mary 500" are the same answer. */
export function normalise(v: string) {
  return v
    .toLowerCase()
    .replace(/\b(ksh|kes|rwf|frw|shillings?|francs?)\b/g, '')
    .replace(/[,\s.]/g, '')
    .trim();
}
function pairs(v: string) {
  return (v.toLowerCase().match(/[a-z]+\s*[\d,]+/g) ?? []).map((p) => p.replace(/[\s,]/g, '')).sort().join('|');
}
export function answerOk(given: string, expected: string) {
  if (normalise(given) === normalise(expected)) return true;
  const a = pairs(given);
  return a.length > 0 && a === pairs(expected);
}

/** A tick-list driven by facts. Answer steps pass when the answer box records "answered:<id>". */
export function useTaskRunner(tasks: MobileTask[], facts: Set<string>, counts: Record<string, number>, onAllDone?: () => void) {
  const [done, setDone] = useState(0);
  const [msg, setMsg] = useState<Msg>(null);
  const task = tasks[done];
  const passes = (t: MobileTask) => {
    const c = t.check;
    if (/^answer_(matches|given)(:|$)/.test(c)) return facts.has(`answered:${t.id}`);
    // Optional steps (e.g. optional_upload: "upload a photo of your sketch (optional)") never block.
    if (c.startsWith('optional_')) return true;
    // A check that reported itself (e.g. labels_match_inputs>=2) passes; otherwise name>=N reads a count.
    if (facts.has(c)) return true;
    const m = /^([\w:]+?)>=(\d+)$/.exec(c);
    if (m) return (counts[m[1]] ?? 0) >= Number(m[2]);
    return facts.has(c);
  };
  // Ticked during render (React's "adjust state when something changed" pattern).
  if (task && passes(task)) {
    const d = done + 1;
    setDone(d);
    setMsg({ text: d >= tasks.length ? 'All done! Well done.' : 'Done! Next step.', tone: 'good' });
  }
  useEffect(() => {
    if (tasks.length && done >= tasks.length) onAllDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  return { task, done, finished: done >= tasks.length, msg, say: (text: string, tone: 'good' | 'bad' | 'info' = 'info') => setMsg({ text, tone }), clear: () => setMsg(null) };
}

/** Choices for answer steps whose expected value is a word, not a number. */
const WORD_CHOICES: Record<string, [string, string][]> = {
  yes: [
    ['yes', 'Yes, they match'],
    ['no', 'No, they do not match'],
  ],
  avoid: [
    ['avoid', 'Avoid it: a loan to repay another loan makes the debt grow'],
    ['take', 'Take the loan, it is quick and easy'],
    ['more', 'Borrow from two apps to be safe'],
  ],
  strong: [
    ['strong', 'The answer to the strong prompt (task, context and format)'],
    ['weak', 'The answer to the one-word prompt'],
  ],
  explain: [
    ['explain', 'Asking the AI to explain, then doing the work myself'],
    ['copy', "Handing in the AI's answer as my own work"],
  ],
  no: [
    ['yes', 'Yes, it fits'],
    ['no', 'No, it does not fit'],
  ],
  refuse: [
    ['refuse', 'Refuse: never share a code, even with a friend. Call them to check.'],
    ['send', 'Send the code, it is a friend'],
  ],
};

export function AnswerBox({
  task,
  expected,
  choices,
  onRight,
  onWrong,
  hint,
}: {
  task: MobileTask;
  expected: string;
  choices?: string[];
  onRight: () => void;
  onWrong: (text: string) => void;
  /** Where to look for the answer, under the question. */
  hint?: string;
}) {
  const [value, setValue] = useState('');
  const given = task.check.startsWith('answer_given');
  const word = WORD_CHOICES[normalise(expected)];
  const list: [string, string][] | null = choices?.length ? choices.map((c) => [c, c]) : word ?? null;
  const submit = (v: string) => {
    // answer_given with no value: any real answer counts.
    if (given && !expected) return v.trim().length >= 2 ? onRight() : onWrong('Type your answer first.');
    if (given ? normalise(v) === normalise(expected) : answerOk(v, expected)) onRight();
    else onWrong(list ? 'Not quite. Think again, and look at the screen.' : 'Not quite. Check your working on the screen, then try again.');
  };
  return (
    <div className="mt-4 rounded-2xl border-2 border-gold/60 bg-gold/10 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Answer this</p>
      {/* The question sits with its answer box, so learners never see a box without knowing what to type. */}
      <p className="mt-1 text-[1.02rem] font-semibold leading-snug text-ink">{task.text}</p>
      {hint && <p className="mt-1 text-sm text-ink/60">{hint}</p>}
      {list ? (
        <div className="mt-2 grid gap-2">
          {list.map(([v, label]) => (
            <button key={v} type="button" onClick={() => submit(v)} className="rounded-xl border-2 border-border bg-white px-3 py-2 text-left text-sm font-semibold text-ink hover:border-gold">
              {label}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(value);
          }}
          className="mt-2 flex gap-2"
        >
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={given && !expected ? 'Type your answer' : 'Type the answer here, for example a word or a code'} aria-label={task.text} className="min-w-0 flex-1 rounded-xl border-2 border-border bg-white px-3 py-2 text-ink outline-none focus:border-gold" />
          <button type="submit" className="shrink-0 rounded-xl bg-gold px-4 font-semibold text-ink">
            Check
          </button>
        </form>
      )}
    </div>
  );
}

/** Task list, answer box and message, beside the simulator. */
export function SidePanel({
  tasks,
  done,
  finished,
  msg,
  hint,
  answer,
  extra,
}: {
  tasks: MobileTask[];
  done: number;
  finished: boolean;
  msg: Msg;
  hint: string;
  answer?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  return (
    <div>
      <TaskList tasks={tasks} doneCount={done} />
      {!finished && extra}
      {!finished && answer}
      {!finished && <p className="mt-3 text-sm text-ink/60">{hint}</p>}
      {finished ? <Toast text="All done! Well done." tone="good" /> : msg && <Toast text={msg.text} tone={msg.tone} />}
    </div>
  );
}

/** A practice PIN that is easy to guess: 1234, 0000, repeated or in a row, or a year 1950 to 2015. */
export function weakPin(p: string) {
  if (/^(\d)\1+$/.test(p)) return true;
  if ('0123456789'.includes(p) || '9876543210'.includes(p)) return true;
  const y = Number(p);
  if (p.length === 4 && y >= 1950 && y <= 2015) return true;
  return ['1234', '0000', '1212', '2580', '1122'].includes(p);
}

export const MONEY: Record<'KE' | 'RW', { service: string; currency: string; network: string; care: string; scale: number }> = {
  KE: { service: 'M-PESA', currency: 'KSh', network: 'Safaricom', care: '100', scale: 1 },
  RW: { service: 'MoMo', currency: 'RWF', network: 'MTN', care: '100', scale: 10 },
};
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
