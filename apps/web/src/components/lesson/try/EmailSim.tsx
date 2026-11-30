'use client';

import { useState } from 'react';
import { PracticeFrame, Toast } from './shared';

type Check = { id: string; rule?: string; feedback_fail?: string };
type Result = { id: string; ok: boolean; text: string };

const field = 'w-full rounded-lg border-2 border-border bg-white px-3 py-2 text-[0.98rem] text-ink outline-none focus:border-gold';
const GREETING = /^(dear|hello|hi|good (morning|afternoon|evening)|greetings|habari|jambo|hujambo)\b/i;
const SIGNOFF = /\b(regards|kind regards|best regards|best wishes|thank you|thanks|yours (sincerely|faithfully)|sincerely|asante|cheers)\b/i;
const WEEKDAY = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today)\b/i;
const NOT_SERIOUS = /(sexy|sweet|baby|babe|boss|money|rich|cash|love|hot|king|queen|girl|boy|cute|killer|bad|crazy|player|swag|dollar|millionaire|bigman)/i;

const lines = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);

/** Checks a written email against the lesson's rules (by id), in plain words a learner understands. */
export function checkEmail(mail: { to: string; subject: string; body: string }, checks: Check[], expectedTo: string): Result[] {
  const ls = lines(mail.body);
  return checks.map((c) => {
    let ok = false;
    switch (c.id) {
      case 'to':
        ok = mail.to.trim().toLowerCase() === expectedTo.toLowerCase();
        break;
      case 'subject': {
        const word = c.rule?.match(/mentions ([a-z]+)/i)?.[1]?.replace(/s$/i, '');
        ok = mail.subject.trim().length >= 3 && (!word || mail.subject.toLowerCase().includes(word.toLowerCase()));
        break;
      }
      case 'greeting':
        ok = GREETING.test(ls[0] ?? '');
        break;
      case 'message': {
        const text = mail.body.toLowerCase();
        const words = text.split(/\s+/).filter(Boolean).length;
        const needs = c.rule ?? '';
        ok = words >= 12;
        if (/quantity/.test(needs)) ok &&= /\b\d+\b/.test(text);
        if (/price/.test(needs)) ok &&= /(ksh|kes|shilling|\/=|bob|each)/.test(text);
        if (/day/.test(needs)) ok &&= WEEKDAY.test(text);
        break;
      }
      case 'sign-off': {
        const tail = ls.slice(-3).join(' ');
        ok = SIGNOFF.test(tail) && ls.length >= 3 && /[a-z]{2,}/i.test(ls.at(-1) ?? '');
        break;
      }
      default:
        ok = true;
    }
    return { id: c.id, ok, text: ok ? '' : c.feedback_fail ?? 'Check this part again.' };
  });
}

const LABEL: Record<string, string> = { to: 'To address', subject: 'Subject', greeting: 'Greeting', message: 'Message', 'sign-off': 'Sign-off' };

function ResultList({ results }: { results: Result[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {results.map((r) => (
        <li key={r.id} className={`flex gap-3 rounded-xl px-3 py-2 text-sm ${r.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>
          <span className="font-bold">{r.ok ? '✓' : '✗'}</span>
          <span>
            <b>{LABEL[r.id] ?? r.id}</b>
            {r.ok ? '' : `: ${r.text}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A pretend "New email" window. */
export function Compose({
  to: initialTo = '',
  subject: initialSubject = '',
  lockTo = false,
  checks,
  expectedTo,
  onSent,
  sendLabel = 'Send',
}: {
  to?: string;
  subject?: string;
  lockTo?: boolean;
  checks: Check[];
  expectedTo: string;
  onSent: (mail: { to: string; subject: string; body: string }) => void;
  sendLabel?: string;
}) {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  function send() {
    const r = checkEmail({ to, subject, body }, checks, expectedTo);
    setResults(r);
    if (r.every((x) => x.ok)) onSent({ to, subject, body });
  }
  return (
    <div>
      <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white shadow-lg">
        <div className="flex items-center justify-between bg-ink px-4 py-2 text-sm text-white">
          <span>New message</span>
          <span aria-hidden>✕</span>
        </div>
        <div className="space-y-2 p-4">
          <label className="flex items-center gap-3 text-sm">
            <span className="w-16 shrink-0 font-semibold text-ink/70">To</span>
            <input value={to} onChange={(e) => setTo(e.target.value)} readOnly={lockTo} className={field} placeholder="name@example.com" autoCapitalize="off" spellCheck={false} />
          </label>
          <label className="flex items-center gap-3 text-sm">
            <span className="w-16 shrink-0 font-semibold text-ink/70">Subject</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className={field} placeholder="What is this email about?" />
          </label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} className={`${field} font-[inherit]`} placeholder={'Dear …,\n\n…\n\nKind regards,\nYour name'} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-ink/50" title="Attach a file">📎 Attach</span>
            <button type="button" onClick={send} className="rounded-full bg-gold px-6 py-2 font-semibold text-ink">
              {sendLabel}
            </button>
          </div>
        </div>
      </div>
      {results && !results.every((r) => r.ok) && <ResultList results={results} />}
    </div>
  );
}

/* ---------------------------------------------------------------- create an account */
function CreateAccount({ fields, checks, success, onDone }: { fields: string[]; checks: Check[]; success?: string; onDone: (address: string) => void }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Result[] | null>(null);
  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }));
  const local = (v['Email address'] ?? '').trim().toLowerCase().replace(/@.*$/, '');

  function submit() {
    const first = (v['First name'] ?? '').trim().toLowerCase();
    const last = (v['Last name'] ?? '').trim().toLowerCase();
    const pw = v['Password'] ?? '';
    const phoneDigits = (v['Phone number'] ?? '').replace(/\D/g, '');
    const dobDigits = (v['Date of birth'] ?? '').replace(/\D/g, '');
    const r = checks.map((c) => {
      let ok = true;
      if (c.id === 'good-address') {
        const hasName = [first, last].some((n) => n.length >= 3 && local.includes(n.slice(0, Math.min(n.length, 5))));
        ok = /^[a-z0-9.]{4,30}$/.test(local) && !NOT_SERIOUS.test(local) && hasName;
      } else if (c.id === 'strong-password') {
        const low = pw.toLowerCase();
        const guessable = [first, last].some((n) => n.length >= 3 && low.includes(n)) || (phoneDigits.length >= 4 && pw.includes(phoneDigits.slice(-4))) || (dobDigits.length >= 4 && pw.includes(dobDigits.slice(-4)));
        ok = pw.length >= 12 && !guessable;
      } else if (c.id === 'phone-added') {
        ok = phoneDigits.length >= 9;
      }
      return { id: c.id, ok, text: c.feedback_fail ?? '' };
    });
    setResults(r);
    if (r.every((x) => x.ok)) onDone(`${local}@gmail.com`);
  }

  const LABELS: Record<string, string> = { 'good-address': 'A serious address with your name', 'strong-password': 'A strong password', 'phone-added': 'A phone number to recover your account' };
  return (
    <div>
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-white p-6 shadow-lg">
        <p className="text-center font-serif text-2xl font-semibold text-ink">Create your account</p>
        <p className="text-center text-sm text-ink/55">Practice only: nothing is really created.</p>
        <div className="mt-5 space-y-3">
          {fields.map((f) => (
            <label key={f} className="block text-sm font-semibold text-ink">
              {f}
              {f === 'Email address' ? (
                <span className="mt-1 flex items-center rounded-lg border-2 border-border bg-white focus-within:border-gold">
                  <input value={v[f] ?? ''} onChange={(e) => set(f, e.target.value.replace(/\s/g, ''))} className="min-w-0 flex-1 rounded-lg px-3 py-2 font-normal outline-none" placeholder="firstname.lastname" autoCapitalize="off" spellCheck={false} />
                  <span className="pr-3 font-normal text-ink/50">@gmail.com</span>
                </span>
              ) : (
                <input
                  value={v[f] ?? ''}
                  onChange={(e) => set(f, e.target.value)}
                  type={f === 'Password' ? 'password' : f === 'Date of birth' ? 'date' : f === 'Phone number' ? 'tel' : 'text'}
                  className={`${field} mt-1 font-normal`}
                  placeholder={f === 'Phone number' ? '07XX XXX XXX' : ''}
                />
              )}
            </label>
          ))}
          <button type="button" onClick={submit} className="w-full rounded-lg bg-gold py-2.5 font-semibold text-ink">
            Create account
          </button>
        </div>
      </div>
      {results && (
        <ul className="mx-auto mt-4 max-w-md space-y-2">
          {results.map((r) => (
            <li key={r.id} className={`rounded-xl px-3 py-2 text-sm ${r.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>
              <b>{r.ok ? '✓' : '✗'} {LABELS[r.id] ?? r.id}</b>
              {!r.ok && <span className="block">{r.text}</span>}
            </li>
          ))}
        </ul>
      )}
      {results?.every((r) => r.ok) && <Toast text={success ?? 'Your practice account is ready.'} tone="good" />}
    </div>
  );
}

/* ---------------------------------------------------------------- write, send, read the reply, answer */
type ReplyTask = { incoming: { from: string; subject: string; text: string }; instructions: string };

function WriteAndReply({ task, checks, replyTask, success, onDone }: { task: { to: string; context?: string }; checks: Check[]; replyTask?: ReplyTask; success?: string; onDone: () => void }) {
  const [stage, setStage] = useState<'write' | 'inbox' | 'reply' | 'done'>('write');
  const [sent, setSent] = useState<{ subject: string } | null>(null);
  return (
    <div>
      {task.context && stage === 'write' && <p className="mb-3 rounded-xl bg-card px-4 py-2 text-sm text-ink/80">Your offer: {task.context}</p>}
      {stage === 'write' && (
        <Compose
          checks={checks}
          expectedTo={task.to}
          onSent={(m) => {
            setSent({ subject: m.subject });
            if (replyTask) setStage('inbox');
            else {
              setStage('done');
              onDone();
            }
          }}
        />
      )}
      {stage === 'inbox' && replyTask && (
        <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white shadow-lg">
          <div className="bg-ink px-4 py-2 text-sm text-white">Inbox</div>
          <div className="p-4">
            <Toast text="Sent! A few minutes later, a reply arrives…" tone="good" />
            <div className="mt-3 rounded-xl border border-gold bg-gold/10 p-4">
              <p className="text-xs text-ink/60">From: {replyTask.incoming.from}</p>
              <p className="font-semibold text-ink">{replyTask.incoming.subject}</p>
              <p className="mt-2 text-ink/85">{replyTask.incoming.text}</p>
              <button type="button" onClick={() => setStage('reply')} className="mt-4 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
                ↩ Reply
              </button>
            </div>
            <p className="mt-3 text-sm text-ink/60">{replyTask.instructions}</p>
          </div>
        </div>
      )}
      {stage === 'reply' && replyTask && (
        <Compose
          to={replyTask.incoming.from}
          lockTo
          subject={replyTask.incoming.subject.startsWith('Re:') ? replyTask.incoming.subject : `Re: ${sent?.subject ?? ''}`}
          checks={[
            { id: 'greeting', feedback_fail: 'Start your reply with a greeting, like: Dear Mr. Ouma,' },
            { id: 'sign-off', feedback_fail: 'End with a sign-off and your name, like: Kind regards, Achieng' },
          ]}
          expectedTo={replyTask.incoming.from}
          sendLabel="Send reply"
          onSent={() => {
            setStage('done');
            onDone();
          }}
        />
      )}
      {stage === 'done' && <Toast text={success ?? 'Your email is sent!'} tone="good" />}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function EmailSim(props: any) {
  const [done, setDone] = useState(false);
  const mode = props.mode === 'create-account' ? 'create-account' : 'compose';
  return (
    <PracticeFrame title={mode === 'create-account' ? 'Create your practice email' : 'Write and send an email'} instructions={props.instructions} done={done}>
      {mode === 'create-account' ? (
        <CreateAccount fields={props.form?.fields ?? ['First name', 'Last name', 'Email address', 'Password', 'Phone number']} checks={props.checks ?? []} success={props.success} onDone={() => setDone(true)} />
      ) : (
        <WriteAndReply task={props.task ?? { to: '' }} checks={props.must_include ?? []} replyTask={props.then?.reply_task} success={props.success} onDone={() => setDone(true)} />
      )}
    </PracticeFrame>
  );
}
