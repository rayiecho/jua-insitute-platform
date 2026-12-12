'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btn, field } from '@/components/portal/styles';
import { COHORT } from '@/content/programme';

type Pay = { paybill: string; account: string; till: string; mpesaName: string; momo: string; momoName: string };

async function post(body: object) {
  const res = await fetch('/api/programme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string; url?: string; path?: string; ok?: boolean };
  return { status: res.status, ...data, ok: res.ok && data.ok !== false };
}

/** What the applicant can do on their offer page: complete conditions, accept, or pay. */
export function OfferActions(p: { token: string; status: string; award: string | null; conditions: string[]; canPay: boolean; next: number; nextKes: number; nextRwf: number; left: number; card: boolean; pay: Pay; cardRef: string | null }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [hoursOk, setHoursOk] = useState(false);
  const [guardian, setGuardian] = useState<string | null>(null);
  const [method, setMethod] = useState<'mpesa' | 'momo'>('mpesa');
  const [form, setForm] = useState({ amount: '', reference: '' });

  const run = async (body: object) => {
    setBusy(true);
    setMsg(null);
    const r = await post({ token: p.token, ...body }).catch(() => ({ ok: false, error: 'Check your internet and try again.' }) as Awaited<ReturnType<typeof post>>);
    setBusy(false);
    setMsg({ t: r.message ?? r.error ?? 'Done.', ok: !!r.ok });
    if (r.ok) router.refresh();
    return r;
  };

  // Back from Paystack: check the card payment once.
  useEffect(() => {
    if (!p.cardRef) return;
    let off = false;
    post({ token: p.token, action: 'card_check', reference: p.cardRef }).then((r) => {
      if (off) return;
      setMsg({ t: r.message ?? r.error ?? '', ok: !!r.ok });
      if (r.ok) router.refresh();
    });
    return () => {
      off = true;
    };
  }, [p.cardRef, p.token, router]);

  const upload = async (file: File) => {
    setBusy(true);
    setMsg(null);
    const u = await post({ token: p.token, action: 'guardian_url', type: file.type });
    const up = u.url ? await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file }).catch(() => null) : null;
    setBusy(false);
    if (!u.path || !up?.ok) return setMsg({ t: u.error ?? 'The file could not be uploaded. Please try again.', ok: false });
    setGuardian(u.path);
    setMsg({ t: 'Guardian consent uploaded ✓', ok: true });
  };

  return (
    <div className="space-y-5">
      {p.conditions.length > 0 && (
        <div className="space-y-4 rounded-3xl bg-card p-5">
          {p.conditions.includes('guardian') && (
            <label className="block text-sm font-semibold text-ink">
              Upload your guardian consent
              <span className="mt-0.5 block font-normal text-ink/65">You are under 18: a photo or PDF of a note, signed by your parent or guardian with their name and phone number, saying they agree to you joining the Jua Programme.</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} className="mt-2 block text-sm" />
              {guardian && <span className="mt-1 block text-emerald-700">Uploaded ✓</span>}
            </label>
          )}
          {p.conditions.includes('hours') && (
            <label className="flex items-start gap-3 text-ink">
              <input type="checkbox" checked={hoursOk} onChange={(e) => setHoursOk(e.target.checked)} className="mt-1 accent-amber" />
              <span>I confirm I can give at least 5 hours a week to the programme.</span>
            </label>
          )}
          <button type="button" disabled={busy || (p.conditions.includes('guardian') && !guardian) || (p.conditions.includes('hours') && !hoursOk)} onClick={() => run({ action: 'conditions', guardian_path: guardian, hours_ok: hoursOk })} className={btn}>
            Complete my admission
          </button>
        </div>
      )}

      {p.status === 'offered' && p.award === 'full' && (
        <button type="button" disabled={busy} onClick={() => run({ action: 'accept' })} className={btn}>
          Accept my place
        </button>
      )}

      {p.canPay && (
        <div className="space-y-4 rounded-3xl bg-card p-5">
          <p className="font-serif text-2xl font-semibold text-ink">
            Pay US${p.next} <span className="text-base font-normal text-ink/65">(about KSh {p.nextKes.toLocaleString('en-GB')} or RWF {p.nextRwf.toLocaleString('en-GB')})</span>
          </p>
          {p.left > p.next && <p className="text-sm text-ink/70">This is your first instalment. The second US$25 is due by {COHORT.secondDueLabel}.</p>}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['mpesa', 'M-Pesa'],
                ['momo', 'MTN MoMo'],
              ] as const
            ).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setMethod(v)} className={`rounded-full px-4 py-2 text-sm font-semibold ${method === v ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-border'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="rounded-2xl bg-white p-4 text-sm text-ink/85">
            {method === 'mpesa' ? (
              p.pay.paybill || p.pay.till ? (
                <p>
                  {p.pay.paybill ? (
                    <>
                      Paybill <b>{p.pay.paybill}</b>, account <b>{p.pay.account || 'your full name'}</b>
                    </>
                  ) : (
                    <>
                      Till <b>{p.pay.till}</b>
                    </>
                  )}
                  {p.pay.mpesaName && <> ({p.pay.mpesaName})</>}. Then type the M-Pesa code from your confirmation SMS below.
                </p>
              ) : (
                <p>Our M-Pesa number is being set up. Please write to info@juainstitute.tech and we will send it to you.</p>
              )
            ) : p.pay.momo ? (
              <p>
                Send to <b>{p.pay.momo}</b>
                {p.pay.momoName && <> ({p.pay.momoName})</>}. Then type the transaction ID from your confirmation message below.
              </p>
            ) : (
              <p>Our MTN MoMo number is being set up. Please write to info@juainstitute.tech and we will send it to you.</p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
            <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" placeholder={method === 'mpesa' ? 'Amount (KSh)' : 'Amount (RWF)'} aria-label="Amount you paid" className={field} />
            <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Transaction code" aria-label="Transaction code" className={`${field} uppercase`} />
            <button
              type="button"
              disabled={busy || !form.amount || !form.reference}
              onClick={async () => {
                const r = await run({ action: 'pay', method, currency: method === 'mpesa' ? 'KES' : 'RWF', amount: Number(form.amount.replace(/[^\d.]/g, '')), reference: form.reference });
                if (r.ok) setForm({ amount: '', reference: '' });
              }}
              className={btn}
            >
              I have paid
            </button>
          </div>
          {p.card ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const r = await post({ token: p.token, action: 'card' });
                if (r.url) window.location.href = r.url;
                else setMsg({ t: r.error ?? 'Card payment could not start.', ok: false });
              }}
              className="text-sm font-semibold text-tan underline"
            >
              Or pay by card →
            </button>
          ) : (
            <p className="text-sm text-ink/60">M-Pesa or MTN MoMo (card payments coming soon).</p>
          )}
        </div>
      )}

      {msg && (
        <p role="status" className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {msg.t}
        </p>
      )}
    </div>
  );
}
