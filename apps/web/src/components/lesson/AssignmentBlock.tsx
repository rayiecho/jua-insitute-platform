'use client';

import { useEffect, useRef, useState } from 'react';
import type { FileKind, SubmitMode } from '@/lib/learn/blocks';

type Sub = { id: string; text: string | null; link: string | null; file_name: string | null; file_size: number | null; status: 'draft' | 'submitted' | 'reviewed' | 'returned'; submitted_at: string | null; score: number | null; feedback: string | null };
const ACCEPT: Record<FileKind, string> = { any: '', pdf: 'application/pdf,.pdf', image: 'image/*', document: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv' };
const FILES: Record<FileKind, string> = { any: 'any file', pdf: 'a PDF', image: 'a picture', document: 'a document (PDF, Word, Excel or PowerPoint)' };
const words = (t: string) => (t.match(/\S+/g) ?? []).length;
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;

/** An assignment in a lesson: written here (saved as you type), a file, or a link, then marked by a facilitator. */
export function AssignmentBlock(p: { nodeId: string; blockId: string; title: string; instructions: string; submit: SubmitMode[]; files?: FileKind; maxScore?: number; due?: string; minWords?: number; signedIn: boolean }) {
  const [sub, setSub] = useState<Sub | null>(null);
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const local = `jua-assignment:${p.nodeId}:${p.blockId}`;
  const preview = p.nodeId === 'preview' || !p.signedIn;

  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const d = JSON.parse(localStorage.getItem(local) ?? 'null') as { text?: string; link?: string } | null;
        if (d) {
          setText((t) => t || d.text || '');
          setLink((l) => l || d.link || '');
        }
      } catch {
        /* no storage */
      }
    });
    if (preview) return;
    fetch(`/api/lesson-submission?nodeId=${p.nodeId}&block=${encodeURIComponent(p.blockId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.submission) return;
        setSub(d.submission);
        if (d.submission.text) setText(d.submission.text);
        if (d.submission.link) setLink(d.submission.link);
      })
      .catch(() => {});
  }, [local, p.nodeId, p.blockId, preview]);

  const locked = sub?.status === 'submitted' || sub?.status === 'reviewed';
  const post = (body: Record<string, unknown>) =>
    fetch('/api/lesson-submission', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId: p.nodeId, blockId: p.blockId, text, link, ...body }) });

  // Saved on this device at once, and on Jua a moment after the learner stops typing.
  const changed = (t: string, l: string) => {
    try {
      localStorage.setItem(local, JSON.stringify({ text: t, link: l }));
    } catch {
      /* no storage */
    }
    if (preview) return;
    if (timer.current) clearTimeout(timer.current);
    setState('saving');
    timer.current = setTimeout(async () => {
      const r = await fetch('/api/lesson-submission', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId: p.nodeId, blockId: p.blockId, text: t, link: l }) }).catch(() => null);
      setState(r?.ok ? 'saved' : 'offline');
    }, 1500);
  };

  async function upload(f: File) {
    setMsg(null);
    if (f.size > 20 * 1024 * 1024) return setMsg({ ok: false, t: 'That file is bigger than 20 MB. Please make it smaller, or share a link instead.' });
    setBusy('upload');
    const r = await fetch(`/api/lesson-submission/file?nodeId=${p.nodeId}&block=${encodeURIComponent(p.blockId)}&name=${encodeURIComponent(f.name)}`, { method: 'POST', headers: { 'content-type': f.type || 'application/octet-stream' }, body: f }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy('');
    if (!r?.ok) return setMsg({ ok: false, t: d.error ?? 'The upload did not work. Check your connection and try again.' });
    setSub(d.submission);
    setMsg({ ok: true, t: 'File uploaded. Hand in your work when it is ready.' });
  }

  async function handIn() {
    setMsg(null);
    if (p.minWords && p.submit.includes('text') && p.submit.length === 1 && words(text) < p.minWords) return setMsg({ ok: false, t: `Write at least ${p.minWords} words (you have ${words(text)}).` });
    setBusy('submit');
    const r = await post({ action: 'submit' }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : { error: 'You are offline. Your work is saved on this device: hand it in when you are back online.' };
    setBusy('');
    if (!r?.ok) return setMsg({ ok: false, t: d.error ?? 'Not sent. Please try again.' });
    setSub(d.submission);
    setMsg({ ok: true, t: d.message });
  }

  const badge =
    sub?.status === 'submitted'
      ? ['Handed in: waiting to be marked', 'bg-blue-50 text-blue-800']
      : sub?.status === 'reviewed'
        ? ['Marked', 'bg-emerald-50 text-emerald-800']
        : sub?.status === 'returned'
          ? ['Your facilitator asked for another try', 'bg-amber/15 text-amber']
          : null;

  return (
    <section className="not-prose my-10 overflow-hidden rounded-[2rem] border-2 border-ink bg-white">
      <div className="bg-ink px-5 py-4 text-white sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Assignment{p.maxScore ? ` · marked out of ${p.maxScore}` : ''}</p>
        <p className="mt-1 font-serif text-xl font-semibold leading-snug">{p.title || 'Your assignment'}</p>
        {p.due && <p className="mt-1 text-sm text-white/70">Due {p.due}</p>}
      </div>
      <div className="space-y-4 p-5 sm:p-7">
        <p className="whitespace-pre-line leading-relaxed text-ink/85">{p.instructions}</p>
        {badge && <p className={`rounded-2xl px-4 py-2.5 text-sm font-semibold ${badge[1]}`}>{badge[0]}</p>}
        {(sub?.status === 'reviewed' || sub?.status === 'returned') && sub.feedback && (
          <div className="rounded-2xl bg-card p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Feedback from your facilitator{sub.score != null ? ` · ${sub.score}${p.maxScore ? ` / ${p.maxScore}` : ''}` : ''}</p>
            <p className="mt-1 whitespace-pre-line text-ink/85">{sub.feedback}</p>
          </div>
        )}

        {p.submit.includes('text') && (
          <div>
            <textarea
              value={text}
              disabled={locked}
              onChange={(e) => {
                setText(e.target.value);
                changed(e.target.value, link);
              }}
              rows={10}
              placeholder="Write your work here. It is saved as you type."
              className="w-full rounded-2xl border-2 border-border p-4 text-[1.02rem] leading-relaxed text-ink outline-none focus:border-gold disabled:bg-card"
            />
            <p className="mt-1 flex flex-wrap gap-3 text-xs text-ink/55">
              <span>
                {words(text)} words{p.minWords ? ` · at least ${p.minWords}` : ''}
              </span>
              {!locked && <span>{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : state === 'offline' ? 'Saved on this device (offline)' : ''}</span>}
            </p>
          </div>
        )}

        {p.submit.includes('file') && (
          <div className="rounded-2xl border-2 border-dashed border-border p-4">
            <p className="text-sm font-semibold text-ink">Upload {FILES[p.files ?? 'any']} (up to 20 MB)</p>
            {sub?.file_name && (
              <p className="mt-1 text-sm text-ink/70">
                Your file:{' '}
                <a href={`/api/lesson-submission/file?id=${sub.id}`} target="_blank" rel="noreferrer" className="font-semibold text-tan underline">
                  {sub.file_name}
                </a>
                {sub.file_size ? ` · ${mb(sub.file_size)}` : ''}
              </p>
            )}
            {!locked && !preview && (
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-ink ring-1 ring-border hover:ring-gold">
                {busy === 'upload' ? 'Uploading…' : sub?.file_name ? 'Replace the file' : 'Choose a file'}
                <input type="file" accept={ACCEPT[p.files ?? 'any']} className="hidden" disabled={!!busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              </label>
            )}
          </div>
        )}

        {p.submit.includes('link') && (
          <input
            value={link}
            disabled={locked}
            onChange={(e) => {
              setLink(e.target.value);
              changed(text, e.target.value);
            }}
            placeholder="Paste your link (https://…), for example a Google Doc set to “anyone with the link”"
            className="w-full rounded-2xl border-2 border-border px-4 py-3 text-ink outline-none focus:border-gold disabled:bg-card"
          />
        )}

        <div className="flex flex-wrap items-center gap-3">
          {preview ? (
            <span className="text-sm text-ink/55">{p.signedIn ? 'Preview: learners hand in their work here.' : 'Sign in to hand in your work.'}</span>
          ) : locked ? (
            <span className="text-sm text-ink/60">{sub?.status === 'reviewed' ? 'This work is marked.' : 'Handed in. You will be told when it is marked.'}</span>
          ) : (
            <button type="button" disabled={!!busy} onClick={handIn} className="ml-auto rounded-full bg-gold px-6 py-2.5 font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-50">
              {busy === 'submit' ? 'Handing in…' : sub?.status === 'returned' ? 'Hand in again' : 'Hand in my work'}
            </button>
          )}
        </div>
        {msg && <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{msg.t}</p>}
      </div>
    </section>
  );
}
