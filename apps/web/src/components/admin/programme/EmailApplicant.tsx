'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btn, btnGhost, field } from '@/components/portal/styles';
import type { EmailTemplate } from '@/lib/programme';

const MB = 1024 * 1024;
const kb = (n: number) => (n > MB ? `${(n / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * "Email" on an applicant's page: choose a ready-made email (decisions, admission and payment, during
 * review), edit it, add links or files, and send it from info@. It does not change their status.
 */
export function EmailApplicant({ id, email, templates, startWith }: { id: string; email: string; templates: EmailTemplate[]; startWith?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(startWith ?? 'blank');
  const pick = (k: string) => templates.find((t) => t.key === k) ?? templates[templates.length - 1];
  const [subject, setSubject] = useState(pick(key).subject);
  const [text, setText] = useState(pick(key).text);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const groups = useMemo(() => [...new Set(templates.map((t) => t.group))], [templates]);
  const total = files.reduce((n, f) => n + f.size, 0);
  const current = pick(key);

  const choose = (k: string) => {
    const edited = text !== current.text || subject !== current.subject;
    if (edited && !confirm('Replace what you have written with this template?')) return;
    const t = pick(k);
    setKey(k);
    setSubject(t.subject);
    setText(t.text);
    setMsg(null);
  };

  const addLink = () => {
    const url = prompt('Paste the link (it becomes clickable in the email):', 'https://');
    if (!url || !/^https?:\/\/\S+$/.test(url.trim())) return;
    const label = prompt('What is it? (shown before the link, optional)', '') ?? '';
    const insert = `${label.trim() ? `${label.trim()}: ` : ''}${url.trim()}`;
    const el = area.current;
    const at = el?.selectionStart ?? text.length;
    const sigAt = text.lastIndexOf('\n\nJua Institute ·');
    const pos = el && el === document.activeElement ? at : sigAt > 0 ? sigAt : text.length;
    setText(`${text.slice(0, pos)}\n\n${insert}${text.slice(pos)}`);
  };

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
        Email
      </button>
    );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Email ${email}`}>
      <div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="font-semibold text-ink">Email {email}</p>
            <p className="text-xs text-ink/55">From info@juainstitute.tech. Sending does not change their status: use Decision for that.</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-1 text-2xl leading-none text-ink/50 hover:text-ink" aria-label="Close">
            ×
          </button>
        </div>
        <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[230px_1fr]">
          <nav className="border-b border-border bg-card/60 p-3 md:border-b-0 md:border-r" aria-label="Templates">
            {groups.map((g) => (
              <div key={g} className="mb-3">
                <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-ink/45">{g}</p>
                <div className="flex flex-wrap gap-1 md:block">
                  {templates
                    .filter((t) => t.group === g)
                    .map((t) => (
                      <button key={t.key} type="button" onClick={() => choose(t.key)} className={`block rounded-xl px-2.5 py-1.5 text-left text-sm md:w-full ${key === t.key ? 'bg-ink font-semibold text-white' : 'text-ink/80 hover:bg-white'}`}>
                        {t.label}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="space-y-3 p-5">
            {current.note && <p className="rounded-2xl bg-amber/10 px-3 py-2 text-sm text-ink">{current.note}</p>}
            <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} aria-label="Subject" className={`${field} font-semibold`} />
            <textarea ref={area} value={text} onChange={(e) => setText(e.target.value)} rows={14} aria-label="Message" className={`${field} text-[15px] leading-relaxed`} />
            {/\[(write what you need|the reason|date)\]/i.test(text) && <p className="text-sm font-semibold text-amber">Fill in the part in [square brackets] before sending.</p>}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={addLink} className={btnGhost}>
                🔗 Add a link
              </button>
              <label className={`${btnGhost} cursor-pointer`}>
                📎 Attach files
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xlsx,.pptx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    setFiles([...files, ...Array.from(e.target.files ?? [])].slice(0, 5));
                    e.target.value = '';
                  }}
                />
              </label>
              <span className="text-xs text-ink/50">PDF, pictures, Word, Excel or PowerPoint · up to 5 files, 7 MB in all</span>
            </div>
            {files.length > 0 && (
              <ul className="space-y-1">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">
                      📄 {f.name} <span className="text-ink/50">({kb(f.size)})</span>
                    </span>
                    <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="font-semibold text-red-700">
                      Remove
                    </button>
                  </li>
                ))}
                {total > 7 * MB && <li className="text-sm font-semibold text-red-700">Too big together ({kb(total)}). Remove a file, or send a link to it instead.</li>}
              </ul>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-border px-5 py-4">
          <button
            type="button"
            disabled={busy || total > 7 * MB}
            className={btn}
            onClick={async () => {
              setBusy(true);
              setMsg(null);
              const body = new FormData();
              body.set('id', id);
              body.set('subject', subject);
              body.set('text', text);
              for (const f of files) body.append('files', f);
              const res = await fetch('/api/admin/programme/email', { method: 'POST', body }).catch(() => null);
              const d = (await res?.json().catch(() => ({}))) as { message?: string; error?: string } | undefined;
              setBusy(false);
              if (!res?.ok) return setMsg({ t: d?.error ?? 'Not sent. Check your internet and try again.', ok: false });
              setMsg({ t: d?.message ?? 'Sent.', ok: true });
              setFiles([]);
              router.refresh();
            }}
          >
            {busy ? 'Sending…' : 'Send email'}
          </button>
          <button type="button" onClick={() => setOpen(false)} className={btnGhost}>
            Close
          </button>
          {msg && (
            <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>
              {msg.t}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
