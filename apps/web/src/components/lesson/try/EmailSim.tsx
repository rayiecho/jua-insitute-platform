'use client';

import { useState } from 'react';
import { PracticeFrame, TaskList, Toast } from './shared';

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

/* ---------------------------------------------------------------- job adverts: real or scam, then apply with your CV */
type Advert = { from: string; subject: string; body: string; answer?: 'real' | 'scam' };
type JobTask = { id: string; text: string; check: string };

const addressOf = (from: string) => (from.match(/<([^>]+@[^>]+)>/)?.[1] ?? (from.includes('@') ? from : '')).trim().toLowerCase();

/** Is the application email well written? Greeting, 2+ sentences, a sign-off with a name, plus a phone or attachment line when the step asks. */
export function applicationProblems(body: string, need: { phone?: boolean; attachLine?: boolean }) {
  const ls = lines(body);
  const out: string[] = [];
  if (!GREETING.test(ls[0] ?? '')) out.push('Start with a greeting, like: Dear Sir or Madam,');
  const middle = ls.slice(1, -2).join(' ');
  if ((middle.match(/[.!?](\s|$)/g) ?? []).length < 2 || middle.split(/\s+/).filter(Boolean).length < 15) out.push('Write 2 to 4 sentences: the job you are applying for, and a little about you.');
  // A sign-off in the last few lines, then a name after it (a phone number may follow the name).
  const signAt = ls.map((l, i) => (SIGNOFF.test(l) ? i : -1)).filter((i) => i >= ls.length - 4 && i > 0).at(-1) ?? -1;
  const named = signAt >= 0 && (/[a-z]{2,}/i.test(ls[signAt].replace(SIGNOFF, '').replace(/[,.\s]/g, '')) || ls.slice(signAt + 1).some((l) => /[a-z]{2,}/i.test(l)));
  if (!named) out.push('Close with a sign-off and your name, like: Kind regards, Achieng Otieno');
  if (need.phone && body.replace(/\D/g, '').length < 9) out.push('Add your phone number near your name, so the employer can call you.');
  if (need.attachLine && !/attach/i.test(body)) out.push('Add a line about your CV, like: Please find my CV attached.');
  return out;
}

function JobInbox({ inbox, attachments, tasks, onDone }: { inbox: Advert[]; attachments: string[]; tasks: JobTask[]; onDone: () => void }) {
  const sorting = tasks.some((t) => t.check === 'adverts_sorted_correctly');
  const real = inbox.find((a) => a.answer !== 'scam') ?? inbox[0];
  const [marks, setMarks] = useState<Record<number, 'real' | 'scam'>>({});
  const [openAd, setOpenAd] = useState<number | null>(sorting ? null : inbox.indexOf(real));
  const [composing, setComposing] = useState(false);
  const [mail, setMail] = useState({ to: '', subject: '', body: '' });
  const [attached, setAttached] = useState<string[]>([]);
  const [picker, setPicker] = useState(false);
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState<{ t: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const need = { phone: tasks.some((t) => /phone/i.test(t.text)), attachLine: tasks.some((t) => /attachment line/i.test(t.text)) };
  const sortedOk = inbox.every((a, i) => marks[i] === (a.answer ?? 'real'));
  const subjectWord = (c: string) => c.slice('subject_contains:'.length).toLowerCase();
  const check = (c: string) => {
    if (c === 'adverts_sorted_correctly') return sortedOk;
    if (c.startsWith('subject_contains:')) return sent && mail.subject.toLowerCase().includes(subjectWord(c));
    if (c === 'email_checked') return sent;
    if (c.startsWith('sent_with_attachment:')) return sent && attached.includes(c.slice(21));
    return sent;
  };
  let doneCount = 0;
  while (doneCount < tasks.length && check(tasks[doneCount].check)) doneCount++;

  function send() {
    const problems: string[] = [];
    if (addressOf(mail.to) !== addressOf(real.from)) problems.push(`Send it to the employer's address in the advert: ${addressOf(real.from)}`);
    for (const t of tasks) if (t.check.startsWith('subject_contains:') && !mail.subject.toLowerCase().includes(subjectWord(t.check))) problems.push(`Put "${t.check.slice(17)}" in the subject, with the job and your name. For example: Application for shop assistant – Achieng Otieno`);
    if (mail.subject.trim().split(/\s+/).length < 3) problems.push('Make the subject clearer: the job title and your name.');
    problems.push(...applicationProblems(mail.body, need));
    for (const t of tasks) if (t.check.startsWith('sent_with_attachment:') && !attached.includes(t.check.slice(21))) problems.push(`Attach ${t.check.slice(21)} with the 📎 button before you send.`);
    if (problems.length) return setMsg({ t: problems.join(' '), tone: 'bad' });
    setSent(true);
    setComposing(false);
    setMsg({ t: 'Sent! Your application is on its way, with your CV attached.', tone: 'good' });
    onDone();
  }

  return (
    <div>
      <TaskList tasks={tasks} doneCount={doneCount} />
      <div className="mt-4 overflow-hidden rounded-2xl border-2 border-ink/80 bg-white shadow-lg">
        <div className="flex items-center justify-between bg-ink px-4 py-2 text-sm text-white">
          <span>Inbox</span>
          {(!sorting || sortedOk) && !sent && (
            <button type="button" onClick={() => setComposing(true)} className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">
              ✎ Compose
            </button>
          )}
        </div>
        <ul className="divide-y divide-border">
          {inbox.map((a, i) => (
            <li key={i} className="p-4">
              <button type="button" onClick={() => setOpenAd(openAd === i ? null : i)} className="block w-full text-left">
                <span className="block text-xs text-ink/55">{a.from}</span>
                <span className="block font-semibold text-ink">{a.subject}</span>
              </button>
              {openAd === i && <p className="mt-2 rounded-xl bg-card p-3 text-ink/85">{a.body}</p>}
              {sorting && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {(['real', 'scam'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setMarks({ ...marks, [i]: v });
                        const right = v === (a.answer ?? 'real');
                        setMsg(right ? { t: v === 'scam' ? 'Right: a real employer never asks you to pay to get a job.' : 'Right: a real business, a real address and a clear way to apply.', tone: 'good' } : { t: v === 'scam' ? 'Look again: this advert names a real shop, a place, a closing date and a business email.' : 'Careful! Asking for a fee, "no experience", huge pay and an unknown number are signs of a scam.', tone: 'bad' });
                      }}
                      className={`rounded-full px-4 py-1.5 text-sm font-semibold ${marks[i] === v ? (v === (a.answer ?? 'real') ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white') : 'bg-white text-ink ring-1 ring-border'}`}
                    >
                      {v === 'real' ? '✓ Real' : '⚠ Scam'}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      {sorting && !sortedOk && Object.keys(marks).length === inbox.length && <Toast text="Not all of them are right yet. Read each advert again." tone="bad" />}
      {composing && (
        <div className="mt-4 overflow-hidden rounded-2xl border-2 border-ink/80 bg-white shadow-lg">
          <div className="flex items-center justify-between bg-ink px-4 py-2 text-sm text-white">
            <span>New message</span>
            <button type="button" aria-label="Close" onClick={() => setComposing(false)}>
              ✕
            </button>
          </div>
          <div className="space-y-2 p-4">
            <label className="flex items-center gap-3 text-sm">
              <span className="w-16 shrink-0 font-semibold text-ink/70">To</span>
              <input value={mail.to} onChange={(e) => setMail({ ...mail, to: e.target.value })} className={field} placeholder="name@example.com" autoCapitalize="off" spellCheck={false} />
            </label>
            <label className="flex items-center gap-3 text-sm">
              <span className="w-16 shrink-0 font-semibold text-ink/70">Subject</span>
              <input value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} className={field} placeholder="Application for … – your name" />
            </label>
            <textarea value={mail.body} onChange={(e) => setMail({ ...mail, body: e.target.value })} rows={9} className={`${field} font-[inherit]`} placeholder={'Dear Sir or Madam,\n\n…\n\nKind regards,\nYour name\nYour phone'} />
            {attached.length > 0 && (
              <p className="flex flex-wrap gap-2 text-sm">
                {attached.map((f) => (
                  <span key={f} className="rounded-lg bg-card px-3 py-1 ring-1 ring-border">
                    📄 {f}{' '}
                    <button type="button" aria-label={`Remove ${f}`} onClick={() => setAttached(attached.filter((x) => x !== f))} className="ml-1 text-ink/50">
                      ✕
                    </button>
                  </span>
                ))}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => setPicker(!picker)} className="rounded-lg px-2 py-1 text-sm font-semibold text-ink/70 hover:bg-card">
                📎 Attach
              </button>
              <button type="button" onClick={send} className="rounded-full bg-gold px-6 py-2 font-semibold text-ink">
                Send
              </button>
            </div>
            {picker && (
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="text-xs font-semibold text-ink/60">Documents</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...attachments, 'Holiday_photo.jpg', 'Shopping_list.txt'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        if (!attachments.includes(f)) return setMsg({ t: `${f} is not your CV. Choose your CV file.`, tone: 'bad' });
                        if (!attached.includes(f)) setAttached([...attached, f]);
                        setPicker(false);
                      }}
                      className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-border hover:ring-gold"
                    >
                      📄 {f}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {msg && <Toast text={msg.t} tone={msg.tone} />}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function EmailSim(props: any) {
  const [done, setDone] = useState(false);
  if (Array.isArray(props.inbox) && Array.isArray(props.tasks))
    return (
      <PracticeFrame title="Apply for a job by email" instructions={props.instructions} done={done}>
        <JobInbox inbox={props.inbox} attachments={props.attachments_available ?? ['My_CV.pdf']} tasks={props.tasks} onDone={() => setDone(true)} />
      </PracticeFrame>
    );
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
