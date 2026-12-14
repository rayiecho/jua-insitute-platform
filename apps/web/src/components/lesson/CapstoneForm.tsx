'use client';

import { useEffect, useRef, useState } from 'react';
import type { AssignmentField } from '@/lib/learn/blocks';

type Sub = { id: string; text: string | null; status: 'draft' | 'submitted' | 'reviewed' | 'returned'; score: number | null; feedback: string | null };
type FileRow = { id: string; field: string; name: string; size: number };
const MAX = 20 * 1024 * 1024;
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
const takesFiles = (f: AssignmentField) => ['upload', 'link_or_upload', 'long_text_or_upload'].includes(f.kind);

/** The written answers come back from Jua as "### label" sections (lib/submissions.ts composeFields). */
function parse(fields: AssignmentField[], text: string | null) {
  const out: Record<string, string> = {};
  for (const part of (text ?? '').split(/^### /m).filter(Boolean)) {
    const nl = part.indexOf('\n');
    const f = fields.find((x) => x.label === (nl < 0 ? part : part.slice(0, nl)).trim());
    if (f) out[f.id] = (nl < 0 ? '' : part.slice(nl + 1)).trim();
  }
  return out;
}

/**
 * A capstone hand-in: one labelled part per field (short or long answer, a choice, files, or a link),
 * saved as the learner types, then handed in for a facilitator to mark.
 */
export function CapstoneForm(p: { nodeId: string; blockId: string; title: string; instructions: string; fields: AssignmentField[]; maxScore?: number; signedIn: boolean }) {
  const [sub, setSub] = useState<Sub | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<FileRow[]>([]);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const local = `jua-capstone:${p.nodeId}:${p.blockId}`;
  const preview = p.nodeId === 'preview' || !p.signedIn;

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(local) ?? 'null') as Record<string, string> | null;
      if (d) void Promise.resolve().then(() => setValues((v) => ({ ...d, ...v })));
    } catch {
      /* no storage */
    }
    if (preview) return;
    fetch(`/api/lesson-submission?nodeId=${p.nodeId}&block=${encodeURIComponent(p.blockId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { submission: Sub | null; files: FileRow[] } | null) => {
        if (!d) return;
        setSub(d.submission);
        setFiles(d.files ?? []);
        if (d.submission?.text) setValues((v) => ({ ...v, ...parse(p.fields, d.submission!.text) }));
      })
      .catch(() => {});
  }, [local, p.nodeId, p.blockId, p.fields, preview]);

  const locked = sub?.status === 'submitted' || sub?.status === 'reviewed';
  const save = (next: Record<string, string>) => {
    try {
      localStorage.setItem(local, JSON.stringify(next));
    } catch {
      /* no storage */
    }
    if (preview) return;
    if (timer.current) clearTimeout(timer.current);
    setState('saving');
    timer.current = setTimeout(async () => {
      const r = await fetch('/api/lesson-submission', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId: p.nodeId, blockId: p.blockId, values: next }) }).catch(() => null);
      setState(r?.ok ? 'saved' : 'offline');
    }, 1200);
  };
  const set = (id: string, v: string) => {
    const next = { ...values, [id]: v };
    setValues(next);
    save(next);
  };

  async function upload(f: AssignmentField, file: File) {
    setMsg(null);
    if (file.size > MAX) return setMsg({ ok: false, t: `"${file.name}" is bigger than 20 MB. Make it smaller, or put it on Google Drive or YouTube and paste the link instead.` });
    setBusy(`upload:${f.id}`);
    const r = await fetch(`/api/lesson-submission/file?nodeId=${p.nodeId}&block=${encodeURIComponent(p.blockId)}&field=${encodeURIComponent(f.id)}&name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream' }, body: file }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy('');
    if (!r?.ok) return setMsg({ ok: false, t: d.error ?? 'The upload did not work. Check your connection and try again.' });
    const list = await fetch(`/api/lesson-submission?nodeId=${p.nodeId}&block=${encodeURIComponent(p.blockId)}`).then((x) => x.json()).catch(() => null);
    if (list?.files) setFiles(list.files);
  }

  async function remove(id: string) {
    setBusy(`remove:${id}`);
    const r = await fetch(`/api/lesson-submission/file?id=${id}`, { method: 'DELETE' }).catch(() => null);
    setBusy('');
    if (r?.ok) setFiles(files.filter((f) => f.id !== id));
  }

  async function handIn() {
    setMsg(null);
    const missing = p.fields.filter((f) => f.required && !(values[f.id] ?? '').trim() && !(takesFiles(f) && files.some((x) => x.field === f.id)));
    if (missing.length) return setMsg({ ok: false, t: `Still needed: ${missing.map((f) => f.label).join('; ')}.` });
    setBusy('submit');
    const r = await fetch('/api/lesson-submission', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId: p.nodeId, blockId: p.blockId, values, action: 'submit' }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : { error: 'You are offline. Your work is saved on this device: hand it in when you are back online.' };
    setBusy('');
    if (!r?.ok) return setMsg({ ok: false, t: d.error ?? 'Not sent. Please try again.' });
    setSub(d.submission);
    setMsg({ ok: true, t: d.message });
  }

  const input = 'w-full rounded-2xl border-2 border-border px-4 py-3 text-[1.02rem] text-ink outline-none focus:border-gold disabled:bg-card';
  const badge = sub?.status === 'submitted' ? ['Handed in: waiting for your facilitator', 'bg-blue-50 text-blue-800'] : sub?.status === 'reviewed' ? ['Reviewed', 'bg-emerald-50 text-emerald-800'] : sub?.status === 'returned' ? ['Your facilitator asked for another try', 'bg-amber/15 text-amber'] : null;

  return (
    <section className="not-prose my-10 overflow-hidden rounded-[2rem] border-2 border-ink bg-white">
      <div className="bg-ink px-5 py-4 text-white sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Capstone · reviewed by your facilitator{p.maxScore ? ` · out of ${p.maxScore}` : ''}</p>
        <p className="mt-1 font-serif text-xl font-semibold leading-snug">{p.title}</p>
      </div>
      <div className="space-y-5 p-5 sm:p-7">
        <p className="leading-relaxed text-ink/85">{p.instructions}</p>
        {badge && <p className={`rounded-2xl px-4 py-2.5 text-sm font-semibold ${badge[1]}`}>{badge[0]}</p>}
        {(sub?.status === 'reviewed' || sub?.status === 'returned') && sub.feedback && (
          <div className="rounded-2xl bg-card p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Feedback from your facilitator{sub.score != null ? ` · ${sub.score}${p.maxScore ? ` / ${p.maxScore}` : ''}` : ''}</p>
            <p className="mt-1 whitespace-pre-line text-ink/85">{sub.feedback}</p>
          </div>
        )}

        <ol className="space-y-5">
          {p.fields.map((f, i) => {
            const mine = files.filter((x) => x.field === f.id);
            const canAddFile = !locked && !preview && takesFiles(f) && (f.multiple || mine.length === 0);
            return (
              <li key={f.id} className="rounded-2xl border border-border p-4">
                <p className="font-semibold text-ink">
                  {i + 1}. {f.label} {f.required ? <span className="text-red-700">*</span> : <span className="text-sm font-normal text-ink/50">(optional)</span>}
                </p>
                <div className="mt-2 space-y-2">
                  {f.kind === 'text' && <input value={values[f.id] ?? ''} disabled={locked} onChange={(e) => set(f.id, e.target.value)} className={input} />}
                  {(f.kind === 'long_text' || f.kind === 'long_text_or_upload') && (
                    <textarea value={values[f.id] ?? ''} disabled={locked} onChange={(e) => set(f.id, e.target.value)} rows={f.kind === 'long_text' ? 7 : 6} placeholder={f.kind === 'long_text_or_upload' ? 'Write it here, or upload it below.' : 'Write here. It is saved as you type.'} className={input} />
                  )}
                  {f.kind === 'choice' && (
                    <div className="flex flex-wrap gap-2">
                      {(f.options ?? []).map((o) => (
                        <button key={o} type="button" disabled={locked} onClick={() => set(f.id, o)} className={`rounded-full px-4 py-2 text-sm font-semibold ${values[f.id] === o ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-border hover:ring-gold'}`}>
                          {o}
                        </button>
                      ))}
                    </div>
                  )}
                  {(f.kind === 'upload' || f.kind === 'link_or_upload') && (
                    <input value={values[f.id] ?? ''} disabled={locked} onChange={(e) => set(f.id, e.target.value.trim())} placeholder={f.kind === 'upload' ? 'Upload below, or paste a link (Google Drive, YouTube…) if the file is big' : 'Paste a link (https://…), or upload below'} className={input} />
                  )}
                  {mine.length > 0 && (
                    <ul className="space-y-1 text-sm">
                      {mine.map((x) => (
                        <li key={x.id} className="flex flex-wrap items-center gap-2">
                          <a href={`/api/lesson-submission/file?id=${x.id}`} target="_blank" rel="noreferrer" className="font-semibold text-tan underline">
                            {x.name}
                          </a>
                          <span className="text-ink/50">{mb(x.size)}</span>
                          {!locked && (
                            <button type="button" disabled={!!busy} onClick={() => remove(x.id)} className="text-xs font-semibold text-red-700 hover:underline">
                              Remove
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {canAddFile && (
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-ink ring-1 ring-border hover:ring-gold">
                      {busy === `upload:${f.id}` ? 'Uploading…' : f.multiple && mine.length ? 'Add another file' : 'Upload a file'}
                      <input type="file" multiple={f.multiple} className="hidden" disabled={!!busy} onChange={async (e) => {
                        for (const file of Array.from(e.target.files ?? [])) await upload(f, file);
                        e.target.value = '';
                      }} />
                    </label>
                  )}
                  {takesFiles(f) && !locked && <p className="text-xs text-ink/50">Photos, screenshots, voice notes, videos or documents, up to 20 MB each{f.multiple ? ', up to 10 files' : ''}. Hide private details.</p>}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          {preview ? (
            <span className="text-sm text-ink/55">{p.signedIn ? 'Preview: learners hand in their capstone here.' : 'Sign in to hand in your work.'}</span>
          ) : locked ? (
            <span className="text-sm text-ink/60">{sub?.status === 'reviewed' ? 'Your facilitator has reviewed this.' : 'Handed in. You will be told when it is reviewed.'}</span>
          ) : (
            <>
              <span className="text-xs text-ink/55">{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : state === 'offline' ? 'Saved on this device (offline)' : ''}</span>
              <button type="button" disabled={!!busy} onClick={handIn} className="ml-auto rounded-full bg-gold px-6 py-2.5 font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-50">
                {busy === 'submit' ? 'Handing in…' : sub?.status === 'returned' ? 'Hand in again' : 'Hand in my capstone'}
              </button>
            </>
          )}
        </div>
        {msg && <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{msg.t}</p>}
      </div>
    </section>
  );
}
