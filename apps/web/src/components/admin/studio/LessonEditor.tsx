'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { STANDARD, lessonChecks, lessonScore, scoreTone } from '@/lib/quality';
import type { Block, FileKind, QuizQuestion, ResourceKind, SubmitMode } from '@/lib/learn/blocks';
import { MediaPicker, type Asset } from './StudioBits';

type Lesson = { id: string; title: string; goal: string; duration_min: number | null; content_status: string; slug: string; blocks: Block[] ; video_url?: string | null; lesson_type?: string | null };
type Version = { id: string; saved_at: string; saved_by: string | null; title: string | null };

const input = 'w-full rounded-xl border-2 border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-gold';
const area = `${input} font-[inherit] leading-relaxed`;
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);

/** What can be added, in the order shown in the "Add" menu. */
const ADD: { label: string; make: () => Block; group: string }[] = [
  { group: 'Read', label: 'Text', make: () => ({ type: 'text', text: '' }) },
  { group: 'Read', label: 'Tip', make: () => ({ type: 'tip', text: '' }) },
  { group: 'Read', label: 'Warning', make: () => ({ type: 'warning', text: '' }) },
  { group: 'Read', label: 'Picture', make: () => ({ type: 'illustration', src: '', alt: '' }) as Block },
  { group: 'Read', label: 'Code example', make: () => ({ type: 'code', text: '' }) },
  { group: 'Watch & files', label: 'Video (upload)', make: () => ({ type: 'resource', kind: 'video', url: '' }) },
  { group: 'Watch & files', label: 'YouTube video', make: () => ({ type: 'resource', kind: 'youtube', url: '' }) },
  { group: 'Watch & files', label: 'PDF', make: () => ({ type: 'resource', kind: 'pdf', url: '' }) },
  { group: 'Watch & files', label: 'Audio', make: () => ({ type: 'resource', kind: 'audio', url: '' }) },
  { group: 'Watch & files', label: 'Document to download', make: () => ({ type: 'resource', kind: 'document', url: '' }) },
  { group: 'Watch & files', label: 'Link', make: () => ({ type: 'resource', kind: 'link', url: '' }) },
  { group: 'Check & write', label: 'Quiz', make: () => ({ type: 'quiz', questions: [{ q: '', options: ['', ''], answer: '' }] }) },
  { group: 'Check & write', label: 'Essay', make: () => ({ type: 'essay', prompt: '', min_words: 80, max_words: 300 }) },
  { group: 'Check & write', label: 'Assignment (marked by a facilitator)', make: () => ({ type: 'assignment', id: crypto.randomUUID(), title: '', instructions: '', submit: ['text'], files: 'any' }) },
  { group: 'Puzzles', label: 'Word search', make: () => ({ type: 'puzzle', kind: 'wordsearch', words: [] }) },
  { group: 'Puzzles', label: 'Crossword', make: () => ({ type: 'puzzle', kind: 'crossword', entries: [] }) },
  { group: 'Puzzles', label: 'Put in order', make: () => ({ type: 'puzzle', kind: 'order', items: [] }) },
  { group: 'Puzzles', label: 'Match pairs', make: () => ({ type: 'puzzle', kind: 'match', pairs: [] }) },
  { group: 'Puzzles', label: 'Fill the gaps', make: () => ({ type: 'puzzle', kind: 'gaps', text: '' }) },
  { group: 'Practice', label: 'Practice simulator (advanced)', make: () => ({ type: 'try', sim: 'typing-trainer', instructions: '' }) as Block },
];

function title(b: Block) {
  if (b.type === 'resource') return { video: 'Video', youtube: 'YouTube video', pdf: 'PDF', audio: 'Audio', image: 'Picture', document: 'Document', link: 'Link' }[b.kind];
  if (b.type === 'puzzle') return { wordsearch: 'Word search', crossword: 'Crossword', order: 'Put in order', match: 'Match pairs', gaps: 'Fill the gaps' }[b.kind];
  if (b.type === 'try') return `Practice: ${b.sim}`;
  return { text: 'Text', tip: 'Tip', warning: 'Warning', code: 'Code', illustration: 'Picture', quiz: 'Quiz', essay: 'Essay', assignment: 'Assignment', video: 'Lesson video', practice: 'Practice questions', results: 'Results', share: 'Share' }[b.type] ?? b.type;
}

/** Raw settings for blocks without a form (practice simulators, results…). */
function JsonEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const [raw, setRaw] = useState(() => JSON.stringify(block, null, 2));
  const [err, setErr] = useState('');
  return (
    <div>
      <textarea
        value={raw}
        onChange={(e) => {
          setRaw(e.target.value);
          try {
            const v = JSON.parse(e.target.value);
            if (!v || typeof v.type !== 'string') throw new Error('It needs a "type".');
            setErr('');
            onChange(v);
          } catch (x) {
            setErr((x as Error).message);
          }
        }}
        rows={Math.min(24, Math.max(6, raw.split('\n').length))}
        spellCheck={false}
        className={`${area} font-mono text-xs`}
      />
      <p className={`mt-1 text-xs ${err ? 'text-red-700' : 'text-ink/50'}`}>{err || 'Advanced: the block’s settings (see docs/LESSON_CONTENT_SPEC.md).'}</p>
    </div>
  );
}

function QuizEditor({ questions, onChange }: { questions: QuizQuestion[]; onChange: (q: QuizQuestion[]) => void }) {
  const set = (i: number, q: QuizQuestion) => onChange(questions.map((x, k) => (k === i ? q : x)));
  return (
    <div className="space-y-4">
      {questions.map((q, i) => (
        <div key={i} className="rounded-2xl bg-card p-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-tan">Q{i + 1}</span>
            <input value={q.q} onChange={(e) => set(i, { ...q, q: e.target.value })} placeholder="The question" className={input} />
            <button type="button" onClick={() => onChange(questions.filter((_, k) => k !== i))} className="text-sm text-red-700">
              ✕
            </button>
          </div>
          <textarea value={q.options.join('\n')} onChange={(e) => set(i, { ...q, options: e.target.value.split('\n') })} rows={Math.max(2, q.options.length)} placeholder="One answer per line" className={`${area} mt-2`} />
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <select value={q.answer ?? ''} onChange={(e) => set(i, { ...q, answer: e.target.value })} className={input} aria-label="Correct answer">
              <option value="">Correct answer…</option>
              {q.options.filter((o) => o.trim()).map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
              <option value="none">No right answer (a survey question)</option>
            </select>
            <input value={q.why ?? ''} onChange={(e) => set(i, { ...q, why: e.target.value })} placeholder="Why (shown after answering)" className={input} />
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...questions, { q: '', options: ['', ''], answer: '' }])} className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">
        + Add question
      </button>
    </div>
  );
}

function BlockForm({ block, onChange, pick }: { block: Block; onChange: (b: Block) => void; pick: (kinds: string[], done: (a: Asset) => void) => void }) {
  const b = block;
  switch (b.type) {
    case 'text':
    case 'tip':
    case 'warning':
    case 'code':
      return <textarea value={b.text} onChange={(e) => onChange({ ...b, text: e.target.value })} rows={b.type === 'code' ? 8 : 5} placeholder={b.type === 'code' ? 'Code' : 'Write here. **bold**, lists with "- ", and blank lines between paragraphs work.'} className={`${area} ${b.type === 'code' ? 'font-mono text-xs' : ''}`} />;
    case 'illustration':
      return (
        <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
          <button type="button" onClick={() => pick(['image'], (a) => onChange({ ...b, src: a.url, url: a.url, alt: b.alt || a.title } as Block))} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-ink">
            {b.src ? 'Change picture' : 'Choose picture'}
          </button>
          <input value={b.alt} onChange={(e) => onChange({ ...b, alt: e.target.value })} placeholder="Describe the picture (for learners who cannot see it)" className={input} />
          {(b.url || b.src) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.url || b.src} alt="" className="max-h-40 rounded-xl sm:col-span-2" />
          )}
        </div>
      );
    case 'resource': {
      const fileKinds: Record<ResourceKind, string[]> = { video: ['video'], pdf: ['pdf'], audio: ['audio'], image: ['image'], document: ['document', 'other', 'pdf'], youtube: [], link: [] };
      const pasted = b.kind === 'youtube' || b.kind === 'link';
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {pasted ? (
              <input value={b.url} onChange={(e) => onChange({ ...b, url: e.target.value.trim() })} placeholder={b.kind === 'youtube' ? 'YouTube link, e.g. https://youtu.be/…' : 'https://…'} className={input} />
            ) : (
              <>
                <button type="button" onClick={() => pick(fileKinds[b.kind], (a) => onChange({ ...b, url: a.url, title: b.title || a.title }))} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-ink">
                  {b.url ? 'Change file' : 'Choose or upload file'}
                </button>
                {b.url && <span className="self-center truncate text-xs text-ink/55">{b.url.split('/').pop()}</span>}
              </>
            )}
          </div>
          <input value={b.title ?? ''} onChange={(e) => onChange({ ...b, title: e.target.value })} placeholder="Title learners see" className={input} />
          <input value={b.note ?? ''} onChange={(e) => onChange({ ...b, note: e.target.value })} placeholder="A short note under it (optional)" className={input} />
          {!pasted && (
            <label className="flex items-center gap-2 text-sm text-ink/70">
              <input type="checkbox" checked={b.download !== false} onChange={(e) => onChange({ ...b, download: e.target.checked })} className="accent-amber" /> Learners can download it
            </label>
          )}
        </div>
      );
    }
    case 'quiz':
      return <QuizEditor questions={b.questions} onChange={(q) => onChange({ ...b, questions: q })} />;
    case 'essay':
      return (
        <div className="space-y-2">
          <textarea value={b.prompt} onChange={(e) => onChange({ ...b, prompt: e.target.value })} rows={3} placeholder="The question learners answer" className={area} />
          <input value={b.guidance ?? ''} onChange={(e) => onChange({ ...b, guidance: e.target.value })} placeholder="Guidance (optional): what a good answer includes" className={input} />
          <div className="flex gap-2">
            <label className="text-sm text-ink/70">
              Fewest words <input type="number" value={b.min_words ?? 80} onChange={(e) => onChange({ ...b, min_words: Number(e.target.value) })} className={`${input} w-24`} />
            </label>
            <label className="text-sm text-ink/70">
              Most words <input type="number" value={b.max_words ?? 300} onChange={(e) => onChange({ ...b, max_words: Number(e.target.value) })} className={`${input} w-24`} />
            </label>
          </div>
        </div>
      );
    case 'assignment': {
      const modes: [SubmitMode, string][] = [
        ['text', 'Write it in the lesson (saved as they type)'],
        ['file', 'Upload a file'],
        ['link', 'Share a link (Google Doc, website, video…)'],
      ];
      const toggle = (m: SubmitMode) => {
        const next = b.submit.includes(m) ? b.submit.filter((x) => x !== m) : [...b.submit, m];
        if (next.length) onChange({ ...b, submit: next });
      };
      return (
        <div className="space-y-3">
          <input value={b.title} onChange={(e) => onChange({ ...b, title: e.target.value })} placeholder="Assignment title, for example: Plan a budget for your shop" className={input} />
          <textarea value={b.instructions} onChange={(e) => onChange({ ...b, instructions: e.target.value })} rows={6} placeholder="What to do, step by step, and what a good piece of work includes" className={area} />
          <div>
            <p className="text-sm font-semibold text-ink/70">How learners hand it in (choose one or more)</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {modes.map(([m, l]) => (
                <label key={m} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${b.submit.includes(m) ? 'border-gold bg-gold/15 text-ink' : 'border-border bg-white text-ink/70'}`}>
                  <input type="checkbox" checked={b.submit.includes(m)} onChange={() => toggle(m)} className="accent-amber" />
                  {l}
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {b.submit.includes('file') && (
              <label className="text-sm text-ink/70">
                Files allowed{' '}
                <select value={b.files ?? 'any'} onChange={(e) => onChange({ ...b, files: e.target.value as FileKind })} className={`${input} w-auto`}>
                  <option value="any">Any file</option>
                  <option value="pdf">PDF only</option>
                  <option value="image">Pictures only</option>
                  <option value="document">Documents (PDF, Word, Excel, PowerPoint)</option>
                </select>
              </label>
            )}
            {b.submit.includes('text') && (
              <label className="text-sm text-ink/70">
                Fewest words <input type="number" min={0} value={b.min_words ?? ''} onChange={(e) => onChange({ ...b, min_words: e.target.value ? Number(e.target.value) : undefined })} className={`${input} w-24`} />
              </label>
            )}
            <label className="text-sm text-ink/70">
              Marked out of <input type="number" min={0} value={b.max_score ?? ''} onChange={(e) => onChange({ ...b, max_score: e.target.value ? Number(e.target.value) : undefined })} placeholder="no score" className={`${input} w-28`} />
            </label>
            <label className="text-sm text-ink/70">
              Due <input value={b.due ?? ''} onChange={(e) => onChange({ ...b, due: e.target.value || undefined })} placeholder="for example: by the end of week 3" className={`${input} w-64`} />
            </label>
          </div>
        </div>
      );
    }
    case 'puzzle': {
      const common = (
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={b.title ?? ''} onChange={(e) => onChange({ ...b, title: e.target.value })} placeholder="Puzzle title (optional)" className={input} />
          <input value={b.instructions ?? ''} onChange={(e) => onChange({ ...b, instructions: e.target.value })} placeholder="Instructions (optional)" className={input} />
        </div>
      );
      if (b.kind === 'wordsearch')
        return (
          <div className="space-y-2">
            {common}
            <textarea value={b.words.join('\n')} onChange={(e) => onChange({ ...b, words: e.target.value.split('\n') })} rows={5} placeholder="One word per line (up to 14)" className={area} />
          </div>
        );
      if (b.kind === 'crossword')
        return (
          <div className="space-y-2">
            {common}
            <textarea value={b.entries.map((x) => `${x.answer} = ${x.clue}`).join('\n')} onChange={(e) => onChange({ ...b, entries: e.target.value.split('\n').map((l) => ({ answer: l.split('=')[0]?.trim() ?? '', clue: l.split('=').slice(1).join('=').trim() })) })} rows={6} placeholder={'ANSWER = clue, one per line, e.g.\nMOUSE = You click with it'} className={area} />
          </div>
        );
      if (b.kind === 'order')
        return (
          <div className="space-y-2">
            {common}
            <textarea value={b.items.join('\n')} onChange={(e) => onChange({ ...b, items: e.target.value.split('\n') })} rows={5} placeholder="The steps in the RIGHT order, one per line (learners see them mixed up)" className={area} />
          </div>
        );
      if (b.kind === 'match')
        return (
          <div className="space-y-2">
            {common}
            <textarea value={b.pairs.map((x) => `${x[0]} = ${x[1]}`).join('\n')} onChange={(e) => onChange({ ...b, pairs: e.target.value.split('\n').map((l) => [l.split('=')[0]?.trim() ?? '', l.split('=').slice(1).join('=').trim()] as [string, string]) })} rows={5} placeholder={'left = right, one pair per line, e.g.\nMonitor = shows pictures'} className={area} />
          </div>
        );
      return (
        <div className="space-y-2">
          {common}
          <textarea value={b.text} onChange={(e) => onChange({ ...b, text: e.target.value })} rows={5} placeholder={'Put each missing word in [brackets]. Several right answers: [shop|duka]'} className={area} />
        </div>
      );
    }
    case 'video':
      return <p className="text-sm text-ink/60">The lesson&apos;s own video (made by the video pipeline). To add another video, use “Video (upload)” or “YouTube video”.</p>;
    default:
      return <JsonEditor block={b} onChange={onChange} />;
  }
}

/** Clean lists typed one per line before saving. */
function tidy(blocks: Block[]): Block[] {
  return blocks.map((b) => {
    if (b.type === 'quiz') return { ...b, questions: b.questions.map((q) => ({ ...q, options: lines(q.options.join('\n')) })) };
    if (b.type !== 'puzzle') return b;
    if (b.kind === 'wordsearch') return { ...b, words: lines(b.words.join('\n')) };
    if (b.kind === 'order') return { ...b, items: lines(b.items.join('\n')) };
    if (b.kind === 'crossword') return { ...b, entries: b.entries.filter((x) => x.answer && x.clue) };
    if (b.kind === 'match') return { ...b, pairs: b.pairs.filter((x) => x[0] && x[1]) };
    return b;
  });
}

export function LessonEditor({ lesson, versions }: { lesson: Lesson; versions: Version[] }) {
  const router = useRouter();
  const [meta, setMeta] = useState({ title: lesson.title, goal: lesson.goal ?? '', duration_min: lesson.duration_min ?? '', content_status: lesson.content_status });
  const [blocks, setBlocks] = useState<Block[]>(lesson.blocks ?? []);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [picker, setPicker] = useState<{ kinds: string[]; done: (a: Asset) => void } | null>(null);
  const groups = useMemo(() => [...new Set(ADD.map((a) => a.group))], []);

  const change = (next: Block[]) => {
    setBlocks(next);
    setDirty(true);
  };
  const setAt = (i: number, b: Block) => change(blocks.map((x, k) => (k === i ? b : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    const n = [...blocks];
    [n[i], n[j]] = [n[j], n[i]];
    change(n);
  };
  const save = async (status?: string) => {
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save_lesson', id: lesson.id, ...meta, content_status: status ?? meta.content_status, blocks: tidy(blocks) }) }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : { error: 'Check your internet.' };
    setBusy(false);
    setMsg({ t: d.message ?? d.error ?? 'Saved.', ok: !!res?.ok });
    if (res?.ok) {
      if (status) setMeta((m) => ({ ...m, content_status: status }));
      setDirty(false);
      router.refresh();
    }
  };

  const addMenu = (at: number) =>
    adding === at ? (
      <div className="rounded-2xl border-2 border-gold bg-white p-3 shadow-lg">
        {groups.map((g) => (
          <div key={g} className="mb-2">
            <p className="text-xs font-bold uppercase tracking-wide text-tan">{g}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {ADD.filter((a) => a.group === g).map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => {
                    const n = [...blocks];
                    n.splice(at, 0, a.make());
                    change(n);
                    setAdding(null);
                  }}
                  className="rounded-full bg-card px-3 py-1 text-sm font-semibold text-ink ring-1 ring-border hover:ring-gold"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setAdding(null)} className="text-sm text-ink/55">
          Cancel
        </button>
      </div>
    ) : (
      <button type="button" onClick={() => setAdding(at)} className="mx-auto block rounded-full border border-dashed border-ink/25 px-4 py-1 text-sm font-semibold text-ink/55 hover:border-gold hover:text-ink">
        + Add block here
      </button>
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        <div className="space-y-3 rounded-3xl border border-border bg-white p-5">
          <input value={meta.title} onChange={(e) => (setMeta({ ...meta, title: e.target.value }), setDirty(true))} placeholder="Lesson title" className={`${input} font-serif text-xl font-semibold`} />
          <input value={meta.goal} onChange={(e) => (setMeta({ ...meta, goal: e.target.value }), setDirty(true))} placeholder="Today's goal: what learners will be able to do" className={input} />
          <label className="flex items-center gap-2 text-sm text-ink/70">
            Minutes
            <input type="number" value={meta.duration_min} onChange={(e) => (setMeta({ ...meta, duration_min: e.target.value }), setDirty(true))} className={`${input} w-24`} />
          </label>
        </div>
        {addMenu(0)}
        {blocks.map((b, i) => (
          <div key={i} className="space-y-3">
            <div className="rounded-3xl border border-border bg-white">
              <div className="flex items-center gap-2 border-b border-border px-4 py-2">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-tan">
                  {i + 1}. {title(b)}
                </span>
                <span className="ml-auto flex gap-1 text-sm">
                  <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="rounded px-2 hover:bg-card">
                    ↑
                  </button>
                  <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="rounded px-2 hover:bg-card">
                    ↓
                  </button>
                  <button type="button" onClick={() => change([...blocks.slice(0, i + 1), structuredClone(b), ...blocks.slice(i + 1)])} className="rounded px-2 hover:bg-card">
                    Duplicate
                  </button>
                  <button type="button" onClick={() => confirm('Delete this block?') && change(blocks.filter((_, k) => k !== i))} className="rounded px-2 text-red-700 hover:bg-red-50">
                    Delete
                  </button>
                </span>
              </div>
              <div className="p-4">
                <BlockForm block={b} onChange={(nb) => setAt(i, nb)} pick={(kinds, done) => setPicker({ kinds, done })} />
              </div>
            </div>
            {addMenu(i + 1)}
          </div>
        ))}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="space-y-2 rounded-3xl border border-border bg-white p-4">
          <p className="text-sm">
            Status: <b className={meta.content_status === 'draft' ? 'text-amber' : 'text-emerald-700'}>{meta.content_status === 'draft' ? 'Draft (staff only)' : 'Published'}</b>
          </p>
          <button type="button" disabled={busy} onClick={() => save()} className="w-full rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? 'Saving…' : dirty ? 'Save' : 'Saved ✓'}
          </button>
          {meta.content_status === 'draft' ? (
            <button type="button" disabled={busy} onClick={() => save('live')} className="w-full rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">
              Save and publish
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => save('draft')} className="w-full rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
              Unpublish (back to draft)
            </button>
          )}
          <a href={`/learn/${lesson.slug}`} target="_blank" className="block text-center text-sm font-semibold text-tan">
            Preview as a learner ↗
          </a>
          {msg && <p className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{msg.t}</p>}
        </div>
        {(() => {
          // The quality standard, checked live as the lesson is edited.
          const checks = lessonChecks({ title: meta.title, goal: meta.goal, duration_min: Number(meta.duration_min) || null, video_url: lesson.video_url, lesson_type: lesson.lesson_type, blocks });
          const score = lessonScore(checks);
          return (
            <div className="rounded-3xl border border-border bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Quality standard</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${scoreTone(score)}`}>{score}/100</span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs">
                {checks.map((c) => (
                  <li key={c.key} className={c.ok ? 'text-emerald-800' : 'text-ink/75'}>
                    {c.ok ? '✓' : '○'} <b>{c.label}</b>
                    {!c.ok && <span className="block pl-3.5 text-ink/55">{c.fix}</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[0.7rem] text-ink/45">{score >= STANDARD ? 'Meets the Jua standard.' : `Publish at ${STANDARD} or more.`}</p>
            </div>
          );
        })()}
        <div className="rounded-3xl border border-border bg-white p-4">
          <p className="text-sm font-semibold text-ink">History</p>
          <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto text-xs">
            {versions.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2">
                <span className="text-ink/65">
                  {new Date(v.saved_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {v.saved_by?.split('@')[0] ?? '—'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('Go back to this version? The current one is kept in the history.')) return;
                    await fetch('/api/admin/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'restore_version', version_id: v.id }) });
                    window.location.reload();
                  }}
                  className="font-semibold text-tan"
                >
                  Restore
                </button>
              </li>
            ))}
            {!versions.length && <li className="text-ink/50">Earlier versions appear here after each save.</li>}
          </ul>
        </div>
      </aside>
      {picker && (
        <MediaPicker
          kinds={picker.kinds.length ? picker.kinds : undefined}
          onClose={() => setPicker(null)}
          onPick={(a) => {
            picker.done(a);
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
