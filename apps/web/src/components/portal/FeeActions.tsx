'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { field } from './styles';

const post = async (body: Record<string, unknown>) => {
  const res = await fetch('/api/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = res ? await res.json().catch(() => ({})) : {};
  return { ok: !!res?.ok, ...(d as { url?: string; message?: string; error?: string }) };
};

/** Pay what is still owed: KSh (M-Pesa, bank or card) or US$ (card). Sends the learner to Paystack. */
export function PayButtons({ courseId, kesLabel, usdLabel, online }: { courseId: string; kesLabel: string; usdLabel: string; online: boolean }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  if (!online) return <p className="rounded-xl bg-gold/15 px-4 py-3 text-sm text-ink">Online payment opens very soon. You can also pay at the Ogwedhi hub, and staff will give you a receipt.</p>;
  const pay = async (currency: 'KES' | 'USD') => {
    setBusy(currency);
    setErr('');
    const r = await post({ action: 'pay', course_id: courseId, currency });
    if (r.url) window.location.href = r.url;
    else {
      setErr(r.error ?? 'It could not start. Check your internet and try again.');
      setBusy('');
    }
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!!busy} onClick={() => pay('KES')} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy === 'KES' ? 'Opening Paystack…' : `Pay ${kesLabel} · M-Pesa, bank or card`}
        </button>
        <button type="button" disabled={!!busy} onClick={() => pay('USD')} className="rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">
          {busy === 'USD' ? 'Opening Paystack…' : `Pay ${usdLabel} by card`}
        </button>
      </div>
      <p className="mt-2 text-xs text-ink/55">Payments go through Paystack, a secure payment service. Your receipt appears in Documents as soon as the payment is confirmed.</p>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
    </div>
  );
}

export function ChooseSelf({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await post({ action: 'self', course_id: courseId });
        router.refresh();
      }}
      className="rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:border-gold disabled:opacity-50"
    >
      I will pay myself
    </button>
  );
}

export function WithdrawAid({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        if (!confirm('Withdraw your financial aid application?')) return;
        await post({ action: 'withdraw', id });
        router.refresh();
      }}
      className="text-sm text-ink/55 underline hover:text-red-700"
    >
      Withdraw my application
    </button>
  );
}

const KINDS = [
  { k: 'partial', t: 'Partial scholarship', d: 'Covers 80% of tuition, plus a small data stipend. You pay the rest.' },
  { k: 'full', t: 'Full scholarship', d: 'Covers all tuition, transport to the hub and a stipend. For learners who cannot pay anything.' },
  { k: 'data', t: 'Data support only', d: 'Help with internet bundles, if you can pay the tuition yourself.' },
];

/** The financial aid application for one course. */
export function AidForm({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('partial');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:bg-amber hover:text-white">
        Apply for financial aid
      </button>
    );
  return (
    <form
      className="mt-2 w-full space-y-4 rounded-2xl border border-gold/60 bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setMsg(null);
        const r = await post({ action: 'apply', course_id: courseId, kind, answers: Object.fromEntries(['situation', 'income', 'where', 'device', 'phone', 'need', 'goal'].map((k) => [k, String(f.get(k) ?? '')])) });
        setBusy(false);
        setMsg({ t: r.ok ? (r.message ?? 'Sent.') : (r.error ?? 'It could not be sent.'), ok: r.ok });
        if (r.ok) router.refresh();
      }}
    >
      <p className="font-serif text-lg font-semibold text-ink">Financial aid for {courseTitle}</p>
      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-1 text-sm font-semibold text-ink">What do you need?</legend>
        {KINDS.map((x) => (
          <label key={x.k} className={`cursor-pointer rounded-xl border-2 p-3 text-sm ${kind === x.k ? 'border-gold bg-gold/10' : 'border-border'}`}>
            <input type="radio" name="kind" value={x.k} checked={kind === x.k} onChange={() => setKind(x.k)} className="sr-only" />
            <span className="block font-semibold text-ink">{x.t}</span>
            <span className="text-ink/65">{x.d}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          What do you do now?
          <select name="situation" required className={`${field} mt-1`} defaultValue="">
            <option value="" disabled>
              Choose one
            </option>
            {['In school or college', 'Looking for work', 'Working part-time', 'Working full-time', 'Running a small business', 'Caring for family', 'Other'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Money coming into your home each month
          <select name="income" className={`${field} mt-1`} defaultValue="">
            <option value="">I prefer not to say</option>
            {['Under KSh 5,000', 'KSh 5,000 to 15,000', 'KSh 15,000 to 30,000', 'Over KSh 30,000'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Where will you learn?
          <select name="where" className={`${field} mt-1`} defaultValue="Online">
            {['Online', 'At the Ogwedhi hub', 'Both'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Your device
          <select name="device" className={`${field} mt-1`} defaultValue="My own phone">
            {['My own phone', 'My own computer', 'A shared phone or computer', 'No device'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-2">
          Phone or WhatsApp (to arrange stipends)
          <input name="phone" maxLength={40} className={`${field} mt-1`} />
        </label>
      </div>
      <label className="block text-sm font-semibold text-ink">
        Why do you need support?
        <textarea name="need" required rows={3} maxLength={2000} className={`${field} mt-1`} placeholder="Tell us a little about your situation." />
      </label>
      <label className="block text-sm font-semibold text-ink">
        How will this course help you?
        <textarea name="goal" required rows={3} maxLength={2000} className={`${field} mt-1`} placeholder="For example: a job, your business, your studies." />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Sending…' : 'Send my application'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-ink/60">
          Cancel
        </button>
        {msg && <span className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.t}</span>}
      </div>
    </form>
  );
}
