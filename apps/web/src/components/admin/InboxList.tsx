'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type InboxEmail = {
  id: string;
  direction: 'in' | 'out';
  from_address: string;
  from_name: string | null;
  to_address: string;
  reply_to: string | null;
  subject: string | null;
  body: string | null;
  attachments: { name: string; type?: string; size?: number; path?: string | null }[] | null;
  status: string;
  sent_by?: string | null;
  created_at: string;
};
export type InboxThread = { id: string; messages: InboxEmail[]; status: string; last: string };

const NAIROBI = { timeZone: 'Africa/Nairobi' } as const;
const when = (iso: string) => {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return d.toLocaleString('en-GB', sameDay ? { hour: '2-digit', minute: '2-digit', ...NAIROBI } : { day: 'numeric', month: 'short', ...NAIROBI });
};
const full = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', ...NAIROBI });
const kb = (n?: number) => (n == null ? '' : n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

type Attachment = { name: string; type?: string; size?: number; path?: string | null };
const fileUrl = (a: Attachment, download = false) => `/api/admin/inbox/attachment?path=${encodeURIComponent(a.path!)}${download ? '&download=1' : ''}`;

/** An email's attachments: pictures shown, other files opened or downloaded. Older emails kept only their names (in Gmail). */
function Attachments({ list }: { list: Attachment[] }) {
  const kept = list.filter((a) => a.path);
  const pictures = kept.filter((a) => a.type?.startsWith('image/'));
  const files = kept.filter((a) => !a.type?.startsWith('image/'));
  const gmail = list.filter((a) => !a.path);
  return (
    <div className="mt-3 space-y-2 border-t border-border pt-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">📎 {list.length} attachment{list.length > 1 ? 's' : ''}</p>
      {pictures.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {pictures.map((a) => (
            <a key={a.path} href={fileUrl(a)} target="_blank" rel="noreferrer" title={`${a.name} · ${kb(a.size)}`} className="group block overflow-hidden rounded-xl border border-border bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(a)} alt={a.name} loading="lazy" className="h-28 w-40 object-cover transition-transform group-hover:scale-105" />
            </a>
          ))}
        </div>
      )}
      {files.map((a) => (
        <div key={a.path} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white font-mono text-[10px] font-bold uppercase text-tan">{(a.name.split('.').pop() ?? 'file').slice(0, 4)}</span>
          <span className="min-w-0 flex-1 truncate text-ink" title={a.name}>
            {a.name} <span className="text-ink/45">· {kb(a.size)}</span>
          </span>
          <a href={fileUrl(a)} target="_blank" rel="noreferrer" className="font-semibold text-tan hover:text-ink">
            Open
          </a>
          <a href={fileUrl(a, true)} className="font-semibold text-tan hover:text-ink">
            Download
          </a>
        </div>
      ))}
      {gmail.length > 0 && <p className="text-xs text-ink/50">In Gmail only (sent before attachments were saved here): {gmail.map((a) => `${a.name}${a.size ? ` (${kb(a.size)})` : ''}`).join(', ')}</p>}
    </div>
  );
}
const field = 'w-full rounded-xl border-2 border-border bg-white px-3 py-2 text-ink outline-none focus:border-gold';

/** The person on the other side of a conversation. */
function contact(t: InboxThread) {
  const firstIn = t.messages.find((m) => m.direction === 'in');
  if (firstIn) return { name: firstIn.from_name || firstIn.from_address, email: firstIn.reply_to || firstIn.from_address };
  const out = t.messages[0];
  return { name: out.to_address, email: out.to_address };
}

function Composer({ canSend, onSent, replyToId, newEmail, initialTo = '' }: { canSend: boolean; onSent: () => void; replyToId?: string; newEmail?: boolean; initialTo?: string }) {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; good: boolean } | null>(null);

  if (!canSend)
    return (
      <p className="rounded-xl bg-amber/10 px-4 py-3 text-sm text-ink/75">
        Sending from info@ needs the Amazon SES keys in Cloudflare (AWS_SES_ACCESS_KEY_ID and AWS_SES_SECRET_ACCESS_KEY). Until then, reply from Gmail.
      </p>
    );

  async function send() {
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/inbox/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEmail ? { to, subject, text } : { replyToId, text }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ text: data.error ?? 'The email was not sent.', good: false });
    setText('');
    setTo('');
    setSubject('');
    setMsg({ text: data.warning ?? 'Sent from info@juainstitute.tech.', good: !data.warning });
    onSent();
  }

  return (
    <div className="space-y-2">
      {newEmail && (
        <>
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="To: name@example.com" type="email" className={field} />
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className={field} />
        </>
      )}
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={newEmail ? 8 : 5} placeholder={newEmail ? 'Write your message…' : 'Write your reply…'} className={`${field} resize-y leading-relaxed`} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy || !text.trim() || (newEmail && (!to.trim() || !subject.trim()))} onClick={send} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white disabled:opacity-40">
          {busy ? 'Sending…' : newEmail ? 'Send email' : 'Send reply'}
        </button>
        <span className="text-xs text-ink/50">Sent as Jua Institute &lt;info@juainstitute.tech&gt;, in the Jua email design.</span>
      </div>
      {msg && <p className={`text-sm font-medium ${msg.good ? 'text-emerald-800' : 'text-red-700'}`}>{msg.text}</p>}
    </div>
  );
}

/** Conversations with info@: open one to read it all and reply from info@. */
export function InboxList({ threads, canSend, empty, prefillTo = '' }: { threads: InboxThread[]; canSend: boolean; empty: React.ReactNode; prefillTo?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [composing, setComposing] = useState(Boolean(prefillTo));
  const [status, setStatus] = useState<Record<string, string>>({});

  async function mark(id: string, next: string) {
    setStatus((s) => ({ ...s, [id]: next }));
    await fetch(`/api/admin/inbox/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setComposing((c) => !c)} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">
          {composing ? 'Close' : '+ New email'}
        </button>
      </div>
      {composing && (
        <div className="rounded-3xl border border-border bg-white p-5">
          <h2 className="mb-3 font-serif text-lg font-semibold text-ink">New email from info@</h2>
          <Composer canSend={canSend} newEmail initialTo={prefillTo} onSent={() => router.refresh()} />
        </div>
      )}
      {!threads.length ? (
        empty
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-white">
          {threads.map((t) => {
            const st = status[t.id] ?? t.status;
            const unread = st === 'new';
            const isOpen = open === t.id;
            const who = contact(t);
            const last = t.messages.at(-1)!;
            const subject = t.messages[0].subject?.trim() || '(no subject)';
            const attachments = t.messages.reduce((n, m) => n + (m.attachments?.length ?? 0), 0);
            return (
              <li key={t.id} className={isOpen ? 'bg-card/40' : ''}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(isOpen ? null : t.id);
                    if (!isOpen && unread) mark(t.id, 'read');
                  }}
                  className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-card/60"
                >
                  <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${unread ? 'bg-gold' : 'bg-transparent'}`} aria-label={unread ? 'Unread' : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={`min-w-0 flex-1 truncate ${unread ? 'font-bold text-ink' : 'font-medium text-ink/80'}`}>
                        {who.name}
                        {t.messages.length > 1 && <span className="ml-1.5 text-xs font-normal text-ink/45">{t.messages.length}</span>}
                      </span>
                      {st === 'replied' && <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[0.7rem] font-semibold text-sky-800">Replied</span>}
                      {last.direction === 'out' && st !== 'replied' && <span className="shrink-0 rounded-full bg-ink/5 px-2 py-0.5 text-[0.7rem] font-semibold text-ink/60">Sent</span>}
                      {attachments > 0 && <span className="shrink-0 text-xs text-ink/45">📎 {attachments}</span>}
                      <span className="shrink-0 text-xs text-ink/50">{when(t.last)}</span>
                    </span>
                    <span className={`block truncate text-sm ${unread ? 'font-semibold text-ink' : 'text-ink/75'}`}>{subject}</span>
                    {!isOpen && (
                      <span className="block truncate text-sm text-ink/50">
                        {last.direction === 'out' ? 'You: ' : ''}
                        {(last.body ?? '').replace(/\s+/g, ' ').slice(0, 160)}
                      </span>
                    )}
                  </span>
                </button>
                {isOpen && (
                  <div className="space-y-3 px-5 pb-5 sm:pl-10">
                    {t.messages.map((m) => (
                      <article key={m.id} className={`rounded-2xl border p-4 ${m.direction === 'out' ? 'ml-6 border-gold/40 bg-gold/[0.07]' : 'mr-6 border-border bg-white'}`}>
                        <p className="text-xs text-ink/55">
                          <b className="text-ink">{m.direction === 'out' ? 'Jua Institute (info@)' : m.from_name ? `${m.from_name} <${m.from_address}>` : m.from_address}</b>
                          {m.direction === 'out' && <> → {m.to_address}</>} · {full(m.created_at)}
                          {m.direction === 'out' && m.sent_by && <span className="text-ink/40"> · sent by {m.sent_by}</span>}
                        </p>
                        <div className="mt-2 max-h-[28rem] overflow-auto whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-ink">{m.body || '(This email has no text.)'}</div>
                        {(m.attachments?.length ?? 0) > 0 && <Attachments list={m.attachments!} />}
                      </article>
                    ))}
                    <div className="rounded-2xl border border-border bg-white p-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-tan">Reply to {who.email}</p>
                      <Composer canSend={canSend} replyToId={last.id} onSent={() => router.refresh()} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {st === 'archived' ? (
                        <button type="button" onClick={() => mark(t.id, 'read')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                          Move to Inbox
                        </button>
                      ) : (
                        <button type="button" onClick={() => mark(t.id, 'archived')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                          Archive
                        </button>
                      )}
                      {t.messages.some((m) => m.direction === 'in') && (
                        <button type="button" onClick={() => mark(t.id, 'new')} className="rounded-full px-4 py-2 text-sm font-semibold text-ink/60 hover:text-ink">
                          Mark unread
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
