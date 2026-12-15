'use client';

import { useState } from 'react';
import { PracticeFrame, Toast } from '../shared';

/**
 * The survey-building practice (sim "form-sim", mode "build") for Data Collection: a form with a
 * description, questions of different types, required questions and skip logic ("go to question
 * based on answer"), with a respondent preview that follows the skip rules.
 */
type QType = 'short' | 'paragraph' | 'choice' | 'checkboxes' | 'dropdown' | 'scale' | 'date';
type Q = { id: string; text: string; type: QType; options: string[]; required: boolean; goTo: Record<string, string> | null };
type Task = { id: string; text: string; check: string };

const TYPES: [QType, string][] = [
  ['short', 'Short answer'],
  ['paragraph', 'Paragraph'],
  ['choice', 'Multiple choice'],
  ['checkboxes', 'Checkboxes'],
  ['dropdown', 'Dropdown'],
  ['scale', 'Linear scale (1 to 5)'],
  ['date', 'Date'],
];
const hasOptions = (t: QType) => t === 'choice' || t === 'checkboxes' || t === 'dropdown';
const canBranch = (t: QType) => t === 'choice' || t === 'dropdown';
let n = 0;
const qid = () => `q${Date.now().toString(36)}${n++}`;

type Form = { title: string; description: string; questions: Q[] };

function checkForm(f: Form, raw: string): boolean {
  return raw.split(';').every((part) => {
    const m = /^([a-z_]+)(?::(.*?))?(?:(>=)(\d+))?$/.exec(part.trim());
    if (!m) return false;
    const [, name, arg = '', , num] = m;
    const qs = f.questions.filter((q) => q.text.trim());
    switch (name) {
      case 'description_contains':
        return f.description.toLowerCase().includes(arg.toLowerCase());
      case 'question_count':
        return qs.length >= Number(num ?? arg);
      case 'question_types':
        return new Set(qs.map((q) => q.type)).size >= Number(num ?? arg);
      case 'required_count':
        return qs.filter((q) => q.required).length >= Number(num ?? arg);
      case 'branching_added':
        return qs.some((q, i) => q.goTo && Object.values(q.goTo).some((to) => to !== '' && to !== 'next' && to !== qs[i + 1]?.id));
      case 'form_title':
        return f.title.trim().length > 0;
      default:
        return false;
    }
  });
}

export function FormBuildSim({ tasks, instructions, success }: { tasks: Task[]; instructions?: string; success?: string }) {
  const [form, setForm] = useState<Form>({ title: 'Untitled form', description: '', questions: [{ id: qid(), text: '', type: 'choice', options: ['Option 1'], required: false, goTo: null }] });
  const [done, setDone] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const [preview, setPreview] = useState(false);
  const current = tasks.find((t) => !done.includes(t.id));
  // Ticked during render (React's "adjust state when something changed" pattern).
  if (current && checkForm(form, current.check)) {
    setDone([...done, current.id]);
    setMsg({ text: done.length + 1 >= tasks.length ? 'All done! Well done.' : 'Done! Next step.', tone: 'good' });
  }
  const finished = tasks.length > 0 && done.length === tasks.length;
  const setQ = (id: string, patch: Partial<Q>) => setForm((f) => ({ ...f, questions: f.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));
  const move = (i: number, d: number) =>
    setForm((f) => {
      const qs = [...f.questions];
      const j = i + d;
      if (j < 0 || j >= qs.length) return f;
      [qs[i], qs[j]] = [qs[j], qs[i]];
      return { ...f, questions: qs };
    });
  const field = 'rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm';

  return (
    <PracticeFrame title="Build the survey" instructions={instructions} done={finished}>
      <div className="space-y-5">
        <div className="rounded-2xl border border-border bg-card/40 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your tasks</p>
          <ol className="mt-2 space-y-1.5">
            {tasks.map((t, i) => {
              const isDone = done.includes(t.id);
              const isCur = current?.id === t.id;
              return (
                <li key={t.id} className={`flex items-start gap-2.5 rounded-xl px-2 py-1.5 text-[0.95rem] ${isCur ? 'bg-gold/15 font-semibold text-ink' : isDone ? 'text-ink/50' : 'text-ink/55'}`}>
                  <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isDone ? 'bg-emerald-600 text-white' : isCur ? 'bg-gold text-ink' : 'bg-border text-ink/60'}`}>{isDone ? '✓' : i + 1}</span>
                  {t.text}
                </li>
              );
            })}
          </ol>
          {finished && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">{success ?? 'Well done: your survey is ready.'}</p>}
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => setPreview(false)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${!preview ? 'bg-[#673ab7] text-white' : 'text-ink/60'}`}>Questions</button>
          <button type="button" onClick={() => setPreview(true)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${preview ? 'bg-[#673ab7] text-white' : 'text-ink/60'}`}>Preview as a respondent</button>
        </div>

        {preview ? (
          <Preview form={form} />
        ) : (
          <div className="space-y-3 rounded-2xl bg-[#f0ebf8] p-3 sm:p-4">
            <div className="rounded-2xl border-t-8 border-[#673ab7] bg-white p-4">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Form title" className="w-full border-b border-border pb-1 font-serif text-2xl text-ink outline-none focus:border-[#673ab7]" />
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} aria-label="Form description" placeholder="Form description: what the survey is for, that it is voluntary, how answers are kept private, and how long it takes." className="mt-3 w-full rounded-lg border border-border p-2 text-sm outline-none focus:border-[#673ab7]" />
            </div>
            {form.questions.map((q, i) => (
              <div key={q.id} className="space-y-2.5 rounded-2xl border-l-4 border-[#673ab7]/60 bg-white p-4">
                <div className="flex flex-wrap gap-2">
                  <span className="pt-1.5 text-sm font-bold text-ink/50">{i + 1}.</span>
                  <input value={q.text} onChange={(e) => setQ(q.id, { text: e.target.value })} placeholder="Question" aria-label={`Question ${i + 1}`} className={`${field} min-w-0 flex-1`} />
                  <select
                    value={q.type}
                    aria-label={`Question ${i + 1} type`}
                    onChange={(e) => {
                      const type = e.target.value as QType;
                      setQ(q.id, { type, options: hasOptions(type) ? (q.options.length ? q.options : ['Option 1']) : [], goTo: canBranch(type) ? q.goTo : null });
                    }}
                    className={field}
                  >
                    {TYPES.map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                {hasOptions(q.type) && (
                  <ul className="space-y-1.5 pl-6">
                    {q.options.map((o, k) => (
                      <li key={k} className="flex flex-wrap items-center gap-2">
                        <span className="text-ink/40">{q.type === 'checkboxes' ? '☐' : q.type === 'dropdown' ? `${k + 1}.` : '○'}</span>
                        <input value={o} onChange={(e) => setQ(q.id, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} aria-label={`Option ${k + 1}`} className={`${field} min-w-[8rem] flex-1`} />
                        {q.goTo && (
                          <select value={q.goTo[o] ?? 'next'} onChange={(e) => setQ(q.id, { goTo: { ...q.goTo, [o]: e.target.value } })} aria-label={`After "${o}" go to`} className={field}>
                            <option value="next">Continue to next question</option>
                            {form.questions.slice(i + 2).map((x) => (
                              <option key={x.id} value={x.id}>Go to question {form.questions.indexOf(x) + 1}{x.text ? `: ${x.text.slice(0, 30)}` : ''}</option>
                            ))}
                            <option value="submit">Submit form</option>
                          </select>
                        )}
                        {q.options.length > 1 && (
                          <button type="button" onClick={() => setQ(q.id, { options: q.options.filter((_, j) => j !== k) })} aria-label="Remove option" className="px-1 text-ink/40 hover:text-red-700">✕</button>
                        )}
                      </li>
                    ))}
                    <li>
                      <button type="button" onClick={() => setQ(q.id, { options: [...q.options, `Option ${q.options.length + 1}`] })} className="text-sm font-semibold text-[#673ab7]">+ Add option</button>
                    </li>
                  </ul>
                )}
                {q.type === 'scale' && <p className="pl-6 text-sm text-ink/55">1 ○ 2 ○ 3 ○ 4 ○ 5</p>}
                {q.type === 'date' && <p className="pl-6 text-sm text-ink/55">Day / month / year</p>}
                {(q.type === 'short' || q.type === 'paragraph') && <p className="pl-6 text-sm text-ink/40">{q.type === 'short' ? 'Short answer text' : 'Long answer text'}</p>}
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-2 text-sm">
                  {canBranch(q.type) && (
                    <label className="flex items-center gap-1.5 text-ink/70">
                      <input type="checkbox" checked={Boolean(q.goTo)} onChange={(e) => setQ(q.id, { goTo: e.target.checked ? {} : null })} /> Go to question based on answer
                    </label>
                  )}
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="text-ink/50 disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === form.questions.length - 1} aria-label="Move down" className="text-ink/50 disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, questions: [...f.questions.slice(0, i + 1), { ...q, id: qid(), goTo: q.goTo ? {} : null }, ...f.questions.slice(i + 1)] }))} className="font-semibold text-ink/60">Duplicate</button>
                  <button type="button" disabled={form.questions.length < 2} onClick={() => setForm((f) => ({ ...f, questions: f.questions.filter((x) => x.id !== q.id) }))} className="font-semibold text-ink/60 hover:text-red-700 disabled:opacity-30">Delete</button>
                  <label className="flex items-center gap-1.5 font-semibold text-ink/70">
                    Required <input type="checkbox" checked={q.required} onChange={(e) => setQ(q.id, { required: e.target.checked })} />
                  </label>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setForm((f) => ({ ...f, questions: [...f.questions, { id: qid(), text: '', type: 'short', options: [], required: false, goTo: null }] }))} className="w-full rounded-2xl border-2 border-dashed border-[#673ab7]/40 bg-white py-3 text-sm font-semibold text-[#673ab7]">
              + Add question
            </button>
          </div>
        )}
        <Toast text={msg?.text ?? null} tone={msg?.tone} />
      </div>
    </PracticeFrame>
  );
}

/** Fill in the form as a respondent: required questions must be answered, skip rules are followed. */
function Preview({ form }: { form: Form }) {
  const qs = form.questions.filter((q) => q.text.trim());
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [path, setPath] = useState<number[]>([]);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  if (!qs.length) return <p className="rounded-2xl bg-card p-4 text-sm text-ink/60">Write at least one question first.</p>;
  if (sent)
    return (
      <div className="rounded-2xl border-t-8 border-[#673ab7] bg-white p-5">
        <p className="font-serif text-xl text-ink">{form.title}</p>
        <p className="mt-2 text-sm text-ink/70">Your response has been recorded. Questions shown: {path.map((i) => i + 1).join(', ')}.</p>
        <button type="button" onClick={() => { setSent(false); setAt(0); setPath([]); setAnswers({}); }} className="mt-3 text-sm font-semibold text-[#673ab7]">Try again with other answers</button>
      </div>
    );
  const q = qs[at];
  const next = () => {
    const a = answers[q.id] ?? '';
    if (q.required && !a.trim()) return setErr('This is a required question.');
    setErr('');
    const to = q.goTo?.[a];
    const nextPath = [...path, at];
    setPath(nextPath);
    if (to === 'submit') return setSent(true);
    const j = to && to !== 'next' ? qs.findIndex((x) => x.id === to) : at + 1;
    if (j < 0 || j >= qs.length) return setSent(true);
    setAt(j);
  };
  const set = (v: string) => setAnswers({ ...answers, [q.id]: v });
  return (
    <div className="space-y-3 rounded-2xl bg-[#f0ebf8] p-3 sm:p-4">
      {at === 0 && (
        <div className="rounded-2xl border-t-8 border-[#673ab7] bg-white p-4">
          <p className="font-serif text-2xl text-ink">{form.title}</p>
          {form.description && <p className="mt-2 whitespace-pre-line text-sm text-ink/75">{form.description}</p>}
        </div>
      )}
      <div className="rounded-2xl bg-white p-4">
        <p className="font-semibold text-ink">
          {q.text} {q.required && <span className="text-red-600">*</span>}
        </p>
        <div className="mt-3 text-sm">
          {(q.type === 'choice' || q.type === 'dropdown') &&
            (q.type === 'dropdown' ? (
              <select value={answers[q.id] ?? ''} onChange={(e) => set(e.target.value)} className="rounded-lg border border-border px-2 py-1.5">
                <option value="">Choose</option>
                {q.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              q.options.map((o) => (
                <label key={o} className="flex items-center gap-2 py-1">
                  <input type="radio" name={q.id} checked={answers[q.id] === o} onChange={() => set(o)} /> {o}
                </label>
              ))
            ))}
          {q.type === 'checkboxes' &&
            q.options.map((o) => {
              const cur = (answers[q.id] ?? '').split('|').filter(Boolean);
              return (
                <label key={o} className="flex items-center gap-2 py-1">
                  <input type="checkbox" checked={cur.includes(o)} onChange={(e) => set((e.target.checked ? [...cur, o] : cur.filter((x) => x !== o)).join('|'))} /> {o}
                </label>
              );
            })}
          {q.type === 'scale' && (
            <div className="flex gap-4">
              {[1, 2, 3, 4, 5].map((k) => (
                <label key={k} className="flex flex-col items-center gap-1">
                  {k}
                  <input type="radio" name={q.id} checked={answers[q.id] === String(k)} onChange={() => set(String(k))} />
                </label>
              ))}
            </div>
          )}
          {(q.type === 'short' || q.type === 'date') && <input type={q.type === 'date' ? 'date' : 'text'} value={answers[q.id] ?? ''} onChange={(e) => set(e.target.value)} className="w-full max-w-sm border-b border-border py-1 outline-none" />}
          {q.type === 'paragraph' && <textarea value={answers[q.id] ?? ''} onChange={(e) => set(e.target.value)} rows={3} className="w-full rounded-lg border border-border p-2" />}
        </div>
        {err && <p className="mt-2 text-sm font-semibold text-red-700">{err}</p>}
      </div>
      <button type="button" onClick={next} className="rounded-lg bg-[#673ab7] px-5 py-2 text-sm font-semibold text-white">
        Next
      </button>
    </div>
  );
}
