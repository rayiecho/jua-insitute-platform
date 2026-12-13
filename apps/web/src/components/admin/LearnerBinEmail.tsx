'use client';

import { useState } from 'react';
import { COHORT } from '@/content/programme';

/** Super admin: email a learner who is in the recycle bin (for example, to apply for the cohort). */
export function LearnerBinEmail({ id, name, email }: { id: string; name: string; email: string }) {
  const first = name && name !== 'No name' ? name.split(' ')[0] : 'there';
  const T = {
    apply: {
      label: `Apply for ${COHORT.name} 2027`,
      subject: `Your next step with Jua: apply for ${COHORT.name} 2027`,
      text: `Dear ${first},\n\nThank you for signing up with Jua Institute. Learning at Jua now happens in the Jua Programme: admitted learners study together in a cohort, with live classes with our AI tutor and our facilitators, one-on-one coaching and office hours for guidance.\n\n${COHORT.name} starts on ${COHORT.startsLabel}. To join, apply here:\nhttps://juainstitute.tech/apply\n\nYour learning space opens as soon as you are admitted.\n\nWarm regards,\nThe Jua Institute team`,
    },
    own: { label: 'Write my own', subject: 'A message from Jua Institute', text: `Dear ${first},\n\n\n\nWarm regards,\nThe Jua Institute team` },
  };
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState(T.apply.subject);
  const [text, setText] = useState(T.apply.text);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">
        ✉ Email next step
      </button>
    );
  return (
    <div className="mt-3 w-full space-y-2 rounded-2xl border border-gold/50 bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-ink">To {email}</span>
        {Object.values(T).map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={() => {
              setSubject(t.subject);
              setText(t.text);
            }}
            className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink ring-1 ring-border"
          >
            {t.label}
          </button>
        ))}
        <button type="button" onClick={() => setOpen(false)} className="ml-auto text-sm text-ink/55">
          Close
        </button>
      </div>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-border bg-white px-3 py-2 font-semibold" />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm leading-relaxed" />
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const r = await fetch('/api/admin/recycle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'email', id, subject, text }) }).catch(() => null);
            const j = r ? await r.json().catch(() => ({})) : {};
            setBusy(false);
            setMsg(r?.ok ? { ok: true, t: j.message } : { ok: false, t: j.error ?? 'Not sent.' });
          }}
          className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {busy ? 'Sending…' : 'Send email'}
        </button>
        {msg && <span className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.t}</span>}
      </div>
    </div>
  );
}
