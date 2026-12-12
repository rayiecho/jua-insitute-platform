'use client';

import { useEffect, useRef, useState } from 'react';
import { PracticeFrame, Toast } from './shared';

type Level = { name: string; text: string };
type SaveTask = { folder: string; file_name: string };

/** Type the line shown; letters turn green or red as you go. Scores words per minute and accuracy. */
/** Sends a practice result to be kept (signed-in learners only; failures are ignored). */
export function savePractice(nodeId: string | undefined, sim: string, data: Record<string, number>) {
  if (!nodeId || nodeId === 'preview') return;
  fetch('/api/practice-result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId, sim, data }) }).catch(() => {});
}

export function TypingTrainer({ instructions, levels, then, nodeId }: { instructions?: string; levels: Level[]; then?: { save_task?: SaveTask }; nodeId?: string }) {
  const [li, setLi] = useState(0);
  const [typed, setTyped] = useState('');
  const [errors, setErrors] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [scores, setScores] = useState<{ name: string; wpm: number; accuracy: number }[]>([]);
  const input = useRef<HTMLTextAreaElement>(null);
  const level = levels[li];
  const typingDone = li >= levels.length;
  const saveTask = then?.save_task;
  const [saved, setSaved] = useState(false);
  const allDone = typingDone && (!saveTask || saved);

  useEffect(() => {
    if (!typingDone) input.current?.focus({ preventScroll: true });
  }, [li, typingDone]);

  function onChange(v: string) {
    if (!level) return;
    if (!start) setStart(Date.now());
    if (v.length > typed.length) {
      const k = v.length - 1;
      if (v[k] !== level.text[k]) setErrors((e) => e + 1);
    }
    setTyped(v.slice(0, level.text.length));
    if (v === level.text) {
      const minutes = Math.max((Date.now() - (start ?? Date.now())) / 60000, 1 / 60);
      const words = level.text.length / 5;
      const accuracy = Math.max(0, Math.round(((level.text.length - errors) / level.text.length) * 100));
      const score = { name: level.name, wpm: Math.round(words / minutes), accuracy };
      setScores((s) => [...s, score]);
      // The last level is the real measure (full sentences): kept for the week 4 check-up results.
      if (li === levels.length - 1) savePractice(nodeId, 'typing-trainer', { wpm: score.wpm, accuracy: score.accuracy });
      setTimeout(() => {
        setLi((i) => i + 1);
        setTyped('');
        setErrors(0);
        setStart(null);
      }, 700);
    }
  }

  return (
    <PracticeFrame title="Typing trainer" instructions={instructions} done={allDone}>
      {!typingDone && level && (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            {levels.map((l, k) => (
              <span key={l.name} className={`rounded-full px-3 py-1 text-xs font-bold ${k === li ? 'bg-ink text-white' : k < li ? 'bg-emerald-600 text-white' : 'bg-border text-ink/60'}`}>
                {k + 1}. {l.name}
              </span>
            ))}
          </div>
          <div onClick={() => input.current?.focus()} className="cursor-text rounded-3xl bg-ink p-6 font-mono text-2xl leading-relaxed tracking-wide sm:text-3xl">
            {level.text.split('').map((ch, i) => {
              const t = typed[i];
              const cls = t == null ? (i === typed.length ? 'border-b-4 border-gold text-white' : 'text-white/45') : t === ch ? 'text-emerald-300' : 'bg-red-500/40 text-red-200';
              return (
                <span key={i} className={cls}>
                  {ch === ' ' ? ' ' : ch}
                </span>
              );
            })}
          </div>
          <textarea
            ref={input}
            value={typed}
            onChange={(e) => onChange(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label={`Type: ${level.text}`}
            className="mt-3 h-16 w-full resize-none rounded-2xl border-2 border-border p-3 font-mono text-lg text-ink outline-none focus:border-gold"
            placeholder="Click here and start typing…"
          />
          <p className="mt-1 text-sm text-ink/55">Use Shift for capital letters and Backspace to fix mistakes. {errors ? `${errors} mistake${errors > 1 ? 's' : ''} so far.` : ''}</p>
        </>
      )}

      {typingDone && saveTask && !saved && <SaveAs task={saveTask} note={levels.at(-1)?.text ?? ''} onSaved={() => setSaved(true)} />}

      {allDone && (
        <div className="text-center">
          <p className="font-serif text-2xl font-semibold text-ink">Well typed!</p>
          <div className="mx-auto mt-4 max-w-md divide-y divide-border rounded-2xl border border-border text-left">
            {scores.map((s) => (
              <div key={s.name} className="flex justify-between px-4 py-2.5">
                <span className="font-medium text-ink">{s.name}</span>
                <span className="text-ink/65">
                  {s.wpm} words a minute · {s.accuracy}% correct
                </span>
              </div>
            ))}
            {saveTask && (
              <div className="flex justify-between px-4 py-2.5">
                <span className="font-medium text-ink">Saved your note</span>
                <span className="text-emerald-700">✓ {saveTask.folder} / {saveTask.file_name}</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setLi(0);
              setScores([]);
              setSaved(false);
            }}
            className="mt-4 rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink hover:border-gold"
          >
            Practise again
          </button>
        </div>
      )}
    </PracticeFrame>
  );
}

/** A pretend Notepad "Save As" window: choose the folder, type the name, press Save. */
function SaveAs({ task, note, onSaved }: { task: SaveTask; note: string; onSaved: () => void }) {
  const folders = ['Desktop', 'Documents', 'Pictures', 'Downloads'];
  const [folder, setFolder] = useState('Desktop');
  const [name, setName] = useState('Untitled');
  const [msg, setMsg] = useState<string | null>(null);
  function save() {
    if (folder !== task.folder) return setMsg(`Save it in the ${task.folder} folder. Click ${task.folder} on the left first.`);
    if (name.trim().replace(/\.txt$/i, '').toLowerCase() !== task.file_name.toLowerCase()) return setMsg(`Type the file name: ${task.file_name}`);
    onSaved();
  }
  return (
    <div>
      <p className="font-semibold text-ink">
        Now save your note: in <b>{task.folder}</b>, with the name <b>{task.file_name}</b>.
      </p>
      <div className="mt-3 overflow-hidden rounded-2xl border-2 border-ink/80 bg-white shadow-lg">
        <div className="flex items-center justify-between bg-ink px-4 py-2 text-sm text-white">
          <span>Save As</span>
          <span aria-hidden>✕</span>
        </div>
        <div className="grid sm:grid-cols-[10rem_1fr]">
          <div className="border-b border-border bg-card p-2 sm:border-b-0 sm:border-r">
            {folders.map((f) => (
              <button key={f} type="button" onClick={() => setFolder(f)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${folder === f ? 'bg-gold/30 font-semibold text-ink' : 'text-ink/75 hover:bg-white'}`}>
                <span aria-hidden>📁</span> {f}
              </button>
            ))}
          </div>
          <div className="p-4">
            <p className="text-sm text-ink/60">Saving in: <b className="text-ink">{folder}</b></p>
            <div className="mt-2 rounded-lg border border-border bg-[#fdfbf7] p-3 font-mono text-sm text-ink/70">{note}</div>
            <label className="mt-4 block text-sm font-semibold text-ink">
              File name
              <input value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 font-normal outline-none focus:border-gold" />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={save} className="rounded-lg bg-gold px-6 py-2 font-semibold text-ink">
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
      <Toast text={msg} tone="bad" />
    </div>
  );
}

type PassageTask = { id: string; text: string; check: string };
type PassageScore = { wpm: number; accuracy: number; digitErrors: number };

/** Did the typing results meet one check? accuracy>=N (every passage), wpm>=N (average), numbers_exact:K (passage K, numbers typed right first time). */
export function passageCheck(check: string, scores: PassageScore[], total: number) {
  if (scores.length < total) return false;
  let m = check.match(/^accuracy>=(\d+)$/);
  if (m) return scores.every((s) => s.accuracy >= Number(m![1]));
  m = check.match(/^wpm>=(\d+)$/);
  if (m) return Math.round(scores.reduce((a, s) => a + s.wpm, 0) / scores.length) >= Number(m[1]);
  m = check.match(/^numbers_exact:(\d+)$/);
  if (m) return (scores[Number(m[1]) - 1]?.digitErrors ?? 1) === 0;
  return true;
}

/** Typing for work: whole passages, then speed, accuracy and number checks (IT Fundamentals week 7). */
export function TypingPassages({ instructions, passages, tasks, nodeId }: { instructions?: string; passages: string[]; tasks: PassageTask[]; nodeId?: string }) {
  const [pi, setPi] = useState(0);
  const [typed, setTyped] = useState('');
  const [errors, setErrors] = useState(0);
  const [digitErrors, setDigitErrors] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [scores, setScores] = useState<PassageScore[]>([]);
  const input = useRef<HTMLTextAreaElement>(null);
  const text = passages[pi];
  const finished = pi >= passages.length;
  const results = tasks.map((t) => passageCheck(t.check, scores, passages.length));
  const allDone = finished && results.every(Boolean);

  useEffect(() => {
    if (!finished) input.current?.focus({ preventScroll: true });
  }, [pi, finished]);

  function onChange(v: string) {
    if (!text) return;
    if (!start) setStart(Date.now());
    if (v.length > typed.length) {
      const k = v.length - 1;
      if (v[k] !== text[k]) {
        setErrors((e) => e + 1);
        if (/\d/.test(text[k] ?? '') || /\d/.test(v[k])) setDigitErrors((e) => e + 1);
      }
    }
    setTyped(v.slice(0, text.length));
    if (v === text) {
      const minutes = Math.max((Date.now() - (start ?? Date.now())) / 60000, 1 / 60);
      const score = { wpm: Math.round(text.length / 5 / minutes), accuracy: Math.max(0, Math.round(((text.length - errors) / text.length) * 100)), digitErrors };
      const next = [...scores, score];
      setScores(next);
      if (next.length === passages.length) {
        const avg = (k: 'wpm' | 'accuracy') => Math.round(next.reduce((a, s) => a + s[k], 0) / next.length);
        savePractice(nodeId, 'typing-trainer', { wpm: avg('wpm'), accuracy: avg('accuracy') });
      }
      setTimeout(() => {
        setPi((i) => i + 1);
        setTyped('');
        setErrors(0);
        setDigitErrors(0);
        setStart(null);
      }, 700);
    }
  }

  const again = () => {
    setPi(0);
    setScores([]);
    setTyped('');
    setErrors(0);
    setDigitErrors(0);
    setStart(null);
  };

  return (
    <PracticeFrame title="Typing for work" instructions={instructions} done={allDone}>
      <div className="mb-4 flex flex-wrap gap-2">
        {passages.map((_, k) => (
          <span key={k} className={`rounded-full px-3 py-1 text-xs font-bold ${k === pi ? 'bg-ink text-white' : k < pi ? 'bg-emerald-600 text-white' : 'bg-border text-ink/60'}`}>
            Passage {k + 1}
          </span>
        ))}
      </div>
      {!finished && text && (
        <>
          <div onClick={() => input.current?.focus()} className="cursor-text rounded-3xl bg-ink p-6 font-mono text-xl leading-relaxed tracking-wide sm:text-2xl">
            {text.split('').map((ch, i) => {
              const t = typed[i];
              const cls = t == null ? (i === typed.length ? 'border-b-4 border-gold text-white' : 'text-white/45') : t === ch ? 'text-emerald-300' : 'bg-red-500/40 text-red-200';
              return (
                <span key={i} className={cls}>
                  {ch}
                </span>
              );
            })}
          </div>
          <textarea
            ref={input}
            value={typed}
            onChange={(e) => onChange(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label={`Type: ${text}`}
            className="mt-3 h-20 w-full resize-none rounded-2xl border-2 border-border p-3 font-mono text-lg text-ink outline-none focus:border-gold"
            placeholder="Click here and start typing…"
          />
          <p className="mt-1 text-sm text-ink/55">Fix mistakes with Backspace: a passage is finished when it is typed exactly. {errors ? `${errors} mistake${errors > 1 ? 's' : ''} so far.` : ''}</p>
        </>
      )}
      {finished && (
        <div>
          <div className="divide-y divide-border rounded-2xl border border-border">
            {scores.map((s, k) => (
              <div key={k} className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                <span className="font-medium text-ink">Passage {k + 1}</span>
                <span className="text-ink/65">
                  {s.wpm} words a minute · {s.accuracy}% correct{/\d/.test(passages[k]) ? ` · numbers ${s.digitErrors ? `${s.digitErrors} mistake${s.digitErrors > 1 ? 's' : ''}` : 'all right'}` : ''}
                </span>
              </div>
            ))}
          </div>
          <ul className="mt-4 space-y-2">
            {tasks.map((t, k) => (
              <li key={t.id} className={`flex gap-3 rounded-2xl px-3 py-2 ${results[k] ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>
                <span aria-hidden>{results[k] ? '✓' : '✗'}</span>
                {t.text}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-center font-serif text-xl font-semibold text-ink">{allDone ? 'Well typed: ready for work!' : 'Nearly there. Type the passages again to meet every goal.'}</p>
          <div className="mt-3 text-center">
            <button type="button" onClick={again} className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink hover:border-gold">
              Type them again
            </button>
          </div>
        </div>
      )}
    </PracticeFrame>
  );
}
