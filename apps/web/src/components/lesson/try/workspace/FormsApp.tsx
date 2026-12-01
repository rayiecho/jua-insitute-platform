'use client';

import { useState } from 'react';
import type { Question } from './state';
import { grid2, uid } from './state';
import { AppBar, Modal, ensureItem, ghost, input, primary, renameItem, type AppProps } from './ui';

const TYPE_LABEL: Record<Question['type'], string> = { short_answer: 'Short answer', multiple_choice: 'Multiple choice', checkboxes: 'Checkboxes' };

/** Google Forms look-alike: questions, preview, send link, responses, link to Sheets. */
export function FormsApp({ ws, update, open, say }: AppProps) {
  const f = ws.form;
  const [tab, setTab] = useState<'questions' | 'responses'>('questions');
  const [dialog, setDialog] = useState<null | 'preview' | 'send'>(null);
  const [short, setShort] = useState(false);

  if (!f.title && !f.questions.length) {
    return (
      <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 bg-[#f0ebf8] p-6 text-center">
        <p className="text-ink/70">Start a new form.</p>
        <button
          type="button"
          onClick={() => update((w) => {
            Object.assign(w.form, { title: 'Untitled form', questions: [{ id: uid('q'), text: '', type: 'short_answer', options: [], required: false }] });
            ensureItem(w, 'Untitled form', 'form');
          })}
          className="flex h-32 w-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-[#dadce0] bg-white text-sm font-semibold text-ink hover:border-[#7248b9]"
        >
          <span className="text-4xl text-[#7248b9]">＋</span>
          Blank form
        </button>
      </div>
    );
  }

  const setQ = (i: number, patch: Partial<Question>) => update((w) => Object.assign(w.form.questions[i], patch));
  const counts = (qi: number) => {
    const m = new Map<string, number>();
    for (const r of f.responses) m.set(r[qi], (m.get(r[qi]) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };

  return (
    <div className="relative bg-[#f0ebf8]">
      <AppBar app="forms" title={f.title} placeholder="Untitled form" onTitle={(t) => update((w) => (renameItem(w, w.form.title, t, 'form'), void (w.form.title = t)))}>
        <button type="button" className={ghost} aria-label="Preview" onClick={() => (update((w) => void (w.form.previewed = true)), setDialog('preview'))}>
          👁 Preview
        </button>
        <button type="button" className={`${primary} bg-[#7248b9] hover:bg-[#5e35a6]`} onClick={() => setDialog('send')}>
          Send
        </button>
      </AppBar>
      <div className="flex justify-center gap-6 border-b border-[#e3ddd0] bg-white text-sm font-semibold">
        {(['questions', 'responses'] as const).map((t) => (
          <button key={t} type="button" onClick={() => (setTab(t), t === 'responses' && update((w) => void (w.form.responsesViewed = true)))} className={`border-b-2 px-2 py-2 ${tab === t ? 'border-[#7248b9] text-[#7248b9]' : 'border-transparent text-ink/60'}`}>
            {t === 'questions' ? 'Questions' : `Responses (${f.responses.length})`}
          </button>
        ))}
      </div>

      {tab === 'questions' ? (
        <div className="mx-auto max-w-2xl space-y-3 p-4">
          <div className="rounded-xl border-t-8 border-[#7248b9] bg-white p-4">
            <p className="text-2xl text-ink">{f.title || 'Untitled form'}</p>
            <p className="text-sm text-ink/50">Form description</p>
          </div>
          {f.questions.map((q, i) => (
            <div key={q.id} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex flex-wrap gap-2">
                <input value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} placeholder="Question" className={`${input} min-w-0 flex-1 bg-[#f8f9fa]`} aria-label={`Question ${i + 1}`} />
                <select value={q.type} onChange={(e) => setQ(i, { type: e.target.value as Question['type'], options: e.target.value === 'short_answer' ? [] : q.options.length ? q.options : ['Option 1'] })} className="rounded-lg border border-[#d4cbb8] bg-white px-2 text-sm" aria-label="Question type">
                  {Object.entries(TYPE_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              {q.type === 'short_answer' ? (
                <p className="mt-3 w-1/2 border-b border-dotted border-ink/30 pb-1 text-sm text-ink/40">Short answer text</p>
              ) : (
                <div className="mt-3 space-y-1">
                  {q.options.map((o, k) => (
                    <div key={k} className="flex items-center gap-2">
                      <span className="text-ink/40">{q.type === 'multiple_choice' ? '○' : '☐'}</span>
                      <input value={o} onChange={(e) => setQ(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} className="flex-1 border-b border-transparent py-1 text-sm outline-none hover:border-[#d4cbb8] focus:border-[#7248b9]" aria-label={`Option ${k + 1}`} />
                      <button type="button" className="text-ink/40" onClick={() => setQ(i, { options: q.options.filter((_, j) => j !== k) })} aria-label="Remove option">
                        ×
                      </button>
                    </div>
                  ))}
                  <button type="button" className="text-sm text-[#7248b9]" onClick={() => setQ(i, { options: [...q.options, `Option ${q.options.length + 1}`] })}>
                    ＋ Add option
                  </button>
                </div>
              )}
              <div className="mt-3 flex items-center justify-end gap-3 border-t border-[#eee] pt-2 text-sm">
                <button type="button" className="text-ink/50" onClick={() => update((w) => void w.form.questions.splice(i, 1))}>
                  🗑 Delete
                </button>
                <label className="flex items-center gap-2">
                  Required
                  <input type="checkbox" checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })} className="h-4 w-4 accent-[#7248b9]" />
                </label>
              </div>
            </div>
          ))}
          <button type="button" className={`${primary} bg-[#7248b9] hover:bg-[#5e35a6]`} onClick={() => update((w) => void w.form.questions.push({ id: uid('q'), text: '', type: 'short_answer', options: [], required: false }))}>
            ＋ Add question
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-4">
            <p className="text-lg font-semibold">{f.responses.length} responses</p>
            <button
              type="button"
              className={`${primary} bg-[#0f9d58] hover:bg-[#0b8043]`}
              onClick={() => {
                const title = `${f.title} (Responses)`;
                update((w) => {
                  w.form.linked = true;
                  w.sheet.title = title;
                  w.sheet.grid = grid2([['Timestamp', ...w.form.questions.map((q) => q.text)], ...w.form.responses.map((r, i) => [`0${i + 1}/12/2026 1${i}:0${i}`, ...r])]);
                  w.sheet.sortedBy = '';
                  ensureItem(w, title, 'sheet');
                });
                say('Linked to a new spreadsheet. Every new answer will appear there too.', 'good');
                open('sheets');
              }}
            >
              ▦ Link to Sheets
            </button>
          </div>
          {f.questions.map((q, qi) => (
            <div key={q.id} className="rounded-xl bg-white p-4">
              <p className="font-semibold">{q.text}</p>
              <p className="text-xs text-ink/50">{f.responses.length} responses</p>
              {q.type === 'short_answer' ? (
                <p className="mt-2 text-sm text-ink/70">{f.responses.map((r) => r[qi]).join(', ')}</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {counts(qi).map(([v, n]) => (
                    <li key={v} className="flex items-center gap-2 text-sm">
                      <span className="w-28 truncate">{v}</span>
                      <span className="h-3 rounded bg-[#7248b9]" style={{ width: `${(n / Math.max(1, f.responses.length)) * 60}%` }} />
                      <span className="text-ink/60">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {dialog === 'preview' && (
        <Modal title="Preview: what people will see" onClose={() => setDialog(null)}>
          <div className="max-h-[24rem] space-y-3 overflow-y-auto">
            <p className="text-xl font-semibold">{f.title}</p>
            {f.questions.map((q) => (
              <div key={q.id} className="rounded-lg border border-[#e3ddd0] p-3 text-sm">
                <p className="font-semibold">
                  {q.text || 'Question'} {q.required && <span className="text-red-600">*</span>}
                </p>
                {q.type === 'short_answer' ? <p className="mt-2 border-b border-dotted border-ink/30 text-ink/40">Your answer</p> : q.options.map((o) => <p key={o} className="mt-1">○ {o}</p>)}
              </div>
            ))}
          </div>
        </Modal>
      )}
      {dialog === 'send' && (
        <Modal title="Send form" onClose={() => setDialog(null)}>
          <p className="text-sm font-semibold">🔗 Link</p>
          <p className="mt-2 rounded-lg bg-[#f1f3f4] px-3 py-2 font-mono text-sm">{short ? 'https://forms.gle/Jua27xYz' : 'https://docs.google.com/forms/d/e/1FAIpQLSd-youth-group-survey-2027/viewform'}</p>
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={short} onChange={(e) => setShort(e.target.checked)} /> Shorten URL
          </label>
          <div className="mt-4 flex justify-end">
            <button type="button" className={`${primary} bg-[#7248b9]`} onClick={() => (update((w) => void (w.form.linkCopied = true)), setDialog(null), say('Link copied. Paste it in WhatsApp or an email for the group.', 'good'))}>
              Copy
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
