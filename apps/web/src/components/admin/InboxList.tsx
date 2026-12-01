'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type InboxEmail = {
  id: string;
  from_address: string;
  from_name: string | null;
  reply_to: string | null;
  subject: string | null;
  body: string | null;
  attachments: { name: string; type?: string; size?: number }[];
  status: string;
  created_at: string;
};

const when = (iso: string) => {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return d.toLocaleString('en-GB', sameDay ? { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' } : { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' });
};
const kb = (n?: number) => (n == null ? '' : n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/** The info@ inbox: click an email to read it (marks it read); reply opens your email app. */
export function InboxList({ emails }: { emails: InboxEmail[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [status, setStatus] = useState<Record<string, string>>({});
  const statusOf = (e: InboxEmail) => status[e.id] ?? e.status;

  async function mark(id: string, next: string) {
    setStatus((s) => ({ ...s, [id]: next }));
    const res = await fetch(`/api/admin/inbox/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
    if (!res.ok)
      setStatus((s) => {
        const rest = { ...s };
        delete rest[id];
        return rest;
      });
    router.refresh();
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-white">
      {emails.map((e) => {
        const st = statusOf(e);
        const unread = st === 'new';
        const isOpen = open === e.id;
        const replyTo = e.reply_to || e.from_address;
        const subject = e.subject?.trim() || '(no subject)';
        const replyHref = `mailto:${replyTo}?subject=${encodeURIComponent(/^re:/i.test(subject) ? subject : `Re: ${subject}`)}&body=${encodeURIComponent(
          `\n\n\nOn ${new Date(e.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi' })}, ${e.from_name || e.from_address} wrote:\n${(e.body ?? '')
            .split('\n')
            .slice(0, 40)
            .map((l) => `> ${l}`)
            .join('\n')}`,
        )}`;
        return (
          <li key={e.id} className={isOpen ? 'bg-card/50' : ''}>
            <button
              type="button"
              onClick={() => {
                setOpen(isOpen ? null : e.id);
                if (!isOpen && unread) mark(e.id, 'read');
              }}
              className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-card/60"
            >
              <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${unread ? 'bg-gold' : 'bg-transparent'}`} aria-label={unread ? 'Unread' : undefined} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-3">
                  <span className={`min-w-0 flex-1 truncate ${unread ? 'font-bold text-ink' : 'font-medium text-ink/80'}`}>{e.from_name || e.from_address}</span>
                  {st === 'replied' && <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[0.7rem] font-semibold text-sky-800">Replied</span>}
                  {e.attachments?.length > 0 && <span className="shrink-0 text-xs text-ink/45" title="Has attachments">📎 {e.attachments.length}</span>}
                  <span className="shrink-0 text-xs text-ink/50">{when(e.created_at)}</span>
                </span>
                <span className={`block truncate text-sm ${unread ? 'font-semibold text-ink' : 'text-ink/75'}`}>{subject}</span>
                {!isOpen && <span className="block truncate text-sm text-ink/50">{(e.body ?? '').replace(/\s+/g, ' ').slice(0, 160)}</span>}
              </span>
            </button>
            {isOpen && (
              <div className="px-5 pb-5 pl-10">
                <p className="text-xs text-ink/55">
                  From <b className="text-ink">{e.from_name ? `${e.from_name} <${e.from_address}>` : e.from_address}</b>
                  {e.reply_to && e.reply_to !== e.from_address && <> · replies go to {e.reply_to}</>} ·{' '}
                  {new Date(e.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi' })}
                </p>
                <div className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-border bg-white p-4 text-[0.95rem] leading-relaxed text-ink">
                  {e.body || '(This email has no text.)'}
                </div>
                {e.attachments?.length > 0 && (
                  <p className="mt-2 text-xs text-ink/55">
                    Attachments (open them in Gmail): {e.attachments.map((a) => `${a.name}${a.size ? ` (${kb(a.size)})` : ''}`).join(', ')}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={replyHref} onClick={() => mark(e.id, 'replied')} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                    Reply
                  </a>
                  {st === 'archived' ? (
                    <button type="button" onClick={() => mark(e.id, 'read')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                      Move to Inbox
                    </button>
                  ) : (
                    <button type="button" onClick={() => mark(e.id, 'archived')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                      Archive
                    </button>
                  )}
                  <button type="button" onClick={() => mark(e.id, 'new')} className="rounded-full px-4 py-2 text-sm font-semibold text-ink/60 hover:text-ink">
                    Mark unread
                  </button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
