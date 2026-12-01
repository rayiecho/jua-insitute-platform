'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export type BroadcastRow = { id: string; subject: string; audience_label: string; total: number; sent: number; failed: number; status: string; created_at: string; created_by: string | null };
type Course = { id: string; title: string };
type Kind = 'all_learners' | 'course' | 'applicants' | 'waitlist' | 'me';

const field = 'w-full rounded-xl border-2 border-border bg-white px-3 py-2 text-ink outline-none focus:border-gold';
const KINDS: { kind: Kind; label: string; help: string }[] = [
  { kind: 'all_learners', label: 'All learners', help: 'Everyone with a Jua account.' },
  { kind: 'course', label: 'Learners in one course', help: 'Everyone enrolled in the course you choose.' },
  { kind: 'applicants', label: 'Applicants', help: 'People who applied to join a course.' },
  { kind: 'waitlist', label: 'Waitlist', help: 'People waiting for a course to open.' },
  { kind: 'me', label: 'Just me (test)', help: 'Send it to yourself first to see how it looks.' },
];

/** Write a message, choose who gets it, see how many people that is, then send in small batches with a progress bar. */
export function BroadcastComposer({ courses, history, canSend }: { courses: Course[]; history: BroadcastRow[]; canSend: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>('me');
  const [courseId, setCourseId] = useState('');
  const [appStatus, setAppStatus] = useState('');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('Hello {first_name},\n\n\n\nKind regards,\nThe Jua Institute team');
  const [counted, setCounted] = useState<{ key: string; count: number | null } | null>(null);
  const [progress, setProgress] = useState<{ id: string; sent: number; failed: number; total: number } | null>(null);
  const [msg, setMsg] = useState<{ text: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const audience = useMemo(() => ({ kind, courseId: courseId || undefined, status: appStatus || undefined }), [kind, courseId, appStatus]);
  const courseName = courses.find((c) => c.id === courseId)?.title;
  const label =
    kind === 'all_learners'
      ? 'All learners'
      : kind === 'course'
        ? `Learners in ${courseName ?? '…'}`
        : kind === 'applicants'
          ? `${appStatus === 'pending' ? 'Pending ' : appStatus === 'verified' ? 'Accepted ' : ''}applicants${courseName ? ` for ${courseName}` : ''}`
          : kind === 'waitlist'
            ? `Waitlist${courseName ? ` for ${courseName}` : ''}`
            : 'Test to myself';

  // How many people the current choice reaches (null while counting).
  const audienceKey = JSON.stringify(audience);
  const count = counted?.key === audienceKey ? counted.count : null;
  useEffect(() => {
    if (kind === 'course' && !courseId) return;
    let live = true;
    fetch('/api/admin/broadcasts/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audience: JSON.parse(audienceKey) }) })
      .then((r) => r.json())
      .then((d) => live && setCounted({ key: audienceKey, count: typeof d.count === 'number' ? d.count : null }));
    return () => {
      live = false;
    };
  }, [audienceKey, kind, courseId]);

  /** Keeps asking the server for the next batch until everyone has their email. */
  async function run(id: string, total: number, sent = 0, failed = 0) {
    setProgress({ id, sent, failed, total });
    for (;;) {
      const res = await fetch(`/api/admin/broadcasts/${id}/send`, { method: 'POST' });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ text: d.error ?? 'Sending stopped. Press Continue to try again.', good: false });
      setProgress({ id, sent: d.sent, failed: d.failed, total: d.total });
      if (d.stopped) return setMsg({ text: `Sending stopped: ${d.stopped}`, good: false });
      if (!d.remaining) break;
    }
    setMsg({ text: 'Done! Everyone has their email.', good: true });
    router.refresh();
  }

  async function start() {
    if (kind !== 'me' && !confirm(`Send “${subject}” to ${count} people (${label})? This cannot be undone.`)) return;
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/broadcasts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audience, audienceLabel: label, subject, text }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setMsg({ text: d.error ?? 'Could not start sending.', good: false });
    }
    await run(d.id, d.total);
    setBusy(false);
  }

  const preview = text.replace(/\{first_name\}/g, 'Achieng');
  const ready = canSend && subject.trim() && text.trim() && count && !busy && !(kind === 'course' && !courseId);

  return (
    <div className="space-y-8">
      {!canSend && (
        <p className="rounded-xl bg-amber/10 px-4 py-3 text-sm text-ink/80">
          Sending needs the Amazon SES keys in Cloudflare (AWS_SES_ACCESS_KEY_ID and AWS_SES_SECRET_ACCESS_KEY). You can write and preview now.
        </p>
      )}
      <section className="grid gap-6 rounded-3xl border border-border bg-white p-5 sm:p-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-ink">1. Who gets it?</p>
            <div className="grid gap-2">
              {KINDS.map((k) => (
                <label key={k.kind} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3 py-2 ${kind === k.kind ? 'border-gold bg-gold/10' : 'border-border'}`}>
                  <input type="radio" name="kind" checked={kind === k.kind} onChange={() => setKind(k.kind)} className="mt-1 accent-[#E8A93C]" />
                  <span>
                    <span className="block text-sm font-semibold text-ink">{k.label}</span>
                    <span className="block text-xs text-ink/55">{k.help}</span>
                  </span>
                </label>
              ))}
            </div>
            {(kind === 'course' || kind === 'applicants' || kind === 'waitlist') && (
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={`${field} mt-3`}>
                <option value="">{kind === 'course' ? 'Choose a course…' : 'Any course'}</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
            {kind === 'applicants' && (
              <select value={appStatus} onChange={(e) => setAppStatus(e.target.value)} className={`${field} mt-2`}>
                <option value="">All applicants</option>
                <option value="pending">Still waiting (pending)</option>
                <option value="verified">Accepted (verified)</option>
              </select>
            )}
            <p className="mt-3 text-sm text-ink/70">{kind === 'course' && !courseId ? 'Choose a course to see how many people.' : count == null ? 'Counting…' : <><b className="text-ink">{count}</b> {count === 1 ? 'person' : 'people'} will get this email.</>}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">2. Your message</p>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject, e.g. Week 2 starts on Monday" className={field} />
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} className={`${field} resize-y leading-relaxed`} />
            <p className="text-xs text-ink/55">
              Write <code className="rounded bg-card px-1">{'{first_name}'}</code> and each person sees their own name. Links (https://…) become clickable.
            </p>
          </div>
          <button type="button" disabled={!ready} onClick={start} className="rounded-full bg-ink px-6 py-2.5 font-semibold text-white disabled:opacity-40">
            {busy ? 'Sending…' : kind === 'me' ? 'Send me a test' : `Send to ${count ?? '…'} ${count === 1 ? 'person' : 'people'}`}
          </button>
          {progress && (
            <div>
              <div className="h-2.5 overflow-hidden rounded-full bg-card">
                <div className="h-full bg-gold transition-all" style={{ width: `${Math.round(((progress.sent + progress.failed) / Math.max(progress.total, 1)) * 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-ink/60">
                {progress.sent} of {progress.total} sent{progress.failed ? ` · ${progress.failed} failed` : ''}
              </p>
            </div>
          )}
          {msg && <p className={`text-sm font-medium ${msg.good ? 'text-emerald-800' : 'text-red-700'}`}>{msg.text}</p>}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-ink">How it looks</p>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#fbf6ec] p-3">
            <div className="overflow-hidden rounded-xl border border-border bg-white">
              <div className="bg-ink px-5 py-3 font-serif text-lg font-bold text-gold">Jua Institute</div>
              <div className="px-5 pt-3 text-xs text-ink/50">
                From Jua Institute &lt;info@juainstitute.tech&gt;
                <br />
                <b className="text-sm text-ink">{subject.replace(/\{first_name\}/g, 'Achieng') || 'Subject'}</b>
              </div>
              <div className="whitespace-pre-wrap px-5 py-4 text-[0.95rem] leading-relaxed text-ink">{preview}</div>
              <div className="border-t border-border px-5 py-3 text-[0.7rem] text-ink/50">Jua Institute · Learning that reaches every village · Reply to this email or write to info@juainstitute.tech</div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold text-ink">Sent before</h2>
        {!history.length ? (
          <p className="text-sm text-ink/55">Nothing sent yet.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-white">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{h.subject}</p>
                  <p className="text-xs text-ink/55">
                    {h.audience_label} · {new Date(h.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' })}
                  </p>
                </div>
                <span className="text-sm text-ink/70">
                  {h.sent}/{h.total} sent{h.failed ? ` · ${h.failed} failed` : ''}
                </span>
                {h.status === 'sending' && (
                  <button type="button" disabled={busy} onClick={async () => { setBusy(true); setMsg(null); await run(h.id, h.total, h.sent, h.failed); setBusy(false); }} className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-ink hover:border-gold disabled:opacity-40">
                    Continue sending
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
