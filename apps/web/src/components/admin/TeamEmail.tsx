'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type T = { key: string; label: string; status: string; subject: string; body: string; link?: string };

/** Ready-made, professional emails for team applicants. Everything stays editable before sending. */
const templates = (first: string, role: string, mode: string): T[] => [
  {
    key: 'received',
    label: 'We are reviewing',
    status: 'reviewing',
    subject: `Your application for ${role} at Jua Institute`,
    body: `Dear ${first},\n\nThank you for applying for the ${role} role at Jua Institute, and for the care you put into your application.\n\nWe are now reviewing applications and will be in touch with next steps soon. There is nothing more you need to do for now.\n\nWarm regards,\nThe Jua Institute team`,
  },
  {
    key: 'interview',
    label: 'Invite to interview',
    status: 'interview',
    subject: `Interview invitation: ${role} at Jua Institute`,
    link: 'Link to book or join the interview',
    body: `Dear ${first},\n\nThank you for applying for the ${role} role at Jua Institute. We enjoyed reading your application and would like to invite you to a short ${mode === 'physical' ? 'interview in person' : 'online interview'}.\n\nPlease choose a time that suits you here:\n{link}\n\nThe conversation takes about 30 minutes. We will talk about your experience, why Jua, and how you would approach the role. Please reply to this email if none of the times work for you.\n\nWe look forward to speaking with you.\n\nWarm regards,\nThe Jua Institute team`,
  },
  {
    key: 'info',
    label: 'Ask for more information',
    status: 'reviewing',
    subject: `A question about your application for ${role}`,
    body: `Dear ${first},\n\nThank you for applying for the ${role} role at Jua Institute. Before we take your application further, could you please send us:\n\n- \n\nYou can simply reply to this email.\n\nWarm regards,\nThe Jua Institute team`,
  },
  {
    key: 'offer',
    label: 'Offer the role',
    status: 'accepted',
    subject: `Welcome to Jua Institute: ${role}`,
    link: 'Link to the next step (onboarding form, agreement, or meeting)',
    body: `Dear ${first},\n\nWe are delighted to offer you the ${role} role at Jua Institute. Thank you for your time through the process: we were impressed by your experience and by why you want to work with us.\n\nYour next step:\n{link}\n\nPlease reply to this email to confirm that you accept, or if you have any questions. We are excited to welcome you to the team.\n\nWarm regards,\nThe Jua Institute team`,
  },
  {
    key: 'decline',
    label: 'Not this time',
    status: 'declined',
    subject: `Your application for ${role} at Jua Institute`,
    body: `Dear ${first},\n\nThank you for applying for the ${role} role at Jua Institute, and for your interest in our work.\n\nWe received many strong applications, and after careful review we will not be taking your application further this time. This was not an easy decision.\n\nWe would be glad to hear from you again when new roles open at juainstitute.tech/careers.\n\nWith our thanks and best wishes,\nThe Jua Institute team`,
  },
  { key: 'blank', label: 'Write my own', status: '', subject: `Your application for ${role} at Jua Institute`, body: `Dear ${first},\n\n\n\nWarm regards,\nThe Jua Institute team` },
];

const field = 'w-full rounded-xl border border-border bg-white px-4 py-2.5 text-ink outline-none focus:border-gold';

export function TeamEmail({ id, name, email, role, mode, status, canSend }: { id: string; name: string; email: string; role: string; mode: string; status: string; canSend: boolean }) {
  const router = useRouter();
  const first = name.trim().split(/\s+/)[0] || name;
  const list = templates(first, role, mode);
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<T>(list[0]);
  const [subject, setSubject] = useState(list[0].subject);
  const [body, setBody] = useState(list[0].body);
  const [link, setLink] = useState('');
  const [move, setMove] = useState(list[0].status);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const pick = (k: string) => {
    const n = list.find((x) => x.key === k)!;
    setT(n);
    setSubject(n.subject);
    setBody(n.body);
    setMove(n.status);
    setMsg(null);
  };
  const finalText = body.replace('{link}', link.trim() || '{link}');
  const missingLink = finalText.includes('{link}');

  async function send() {
    setBusy(true);
    setMsg(null);
    const r = await fetch('/api/admin/team-email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, subject, text: finalText, status: move }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setMsg({ ok: false, t: j.error ?? 'Not sent. Check your connection.' });
    setMsg({ ok: true, t: j.message });
    router.refresh();
  }

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
        ✉ Email {first}
      </button>
    );
  return (
    <div className="rounded-2xl border border-gold/50 bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-ink">Email {email}</span>
        <button type="button" onClick={() => setOpen(false)} className="ml-auto text-sm text-ink/55 hover:text-ink">
          Close
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {list.map((x) => (
          <button key={x.key} type="button" onClick={() => pick(x.key)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${t.key === x.key ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" className={`${field} font-semibold`} />
        {body.includes('{link}') && <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={t.link ?? 'Link (https://…)'} aria-label="Link" className={field} />}
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} aria-label="Message" className={`${field} font-[inherit] leading-relaxed`} />
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-ink/70">
            After sending, move to
            <select value={move} onChange={(e) => setMove(e.target.value)} className="rounded-lg border border-border bg-white px-2 py-1.5 text-sm capitalize">
              <option value="">(keep “{status}”)</option>
              {['reviewing', 'interview', 'accepted', 'declined'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button type="button" disabled={busy || !canSend || missingLink} onClick={send} className="ml-auto rounded-full bg-gold px-6 py-2.5 font-semibold text-ink disabled:opacity-50">
            {busy ? 'Sending…' : 'Send email'}
          </button>
        </div>
        {missingLink && <p className="text-sm text-amber">Add the link above, or remove {'{link}'} from the message.</p>}
        {!canSend && <p className="text-sm text-red-700">Email sending is not set up on this server.</p>}
        {msg && <p className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.t}</p>}
        <p className="text-xs text-ink/50">Sent from info@juainstitute.tech in the Jua email design. Their reply arrives in the Inbox, in the same conversation.</p>
      </div>
    </div>
  );
}
