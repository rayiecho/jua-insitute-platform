'use client';

import { useEffect, useRef, useState } from 'react';
import { WHATSAPP_GROUP } from '@/content/support';

const OPEN = 'jua:contribute';

/** The gold Contribute button. Every one on the page opens the same panel. */
export function ContributeButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN))}
      className={`inline-flex items-center justify-center rounded-full bg-gold px-7 py-3.5 text-base font-semibold text-ink transition-colors hover:bg-amber hover:text-white ${className}`}
    >
      Contribute
    </button>
  );
}

export function WhatsAppButton({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    <a
      href={WHATSAPP_GROUP}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-full border-2 px-7 py-3 text-base font-semibold transition-colors ${light ? 'border-white/40 text-white hover:border-gold hover:text-gold' : 'border-ink/25 text-ink hover:border-amber hover:text-amber'} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
      </svg>
      Join our WhatsApp group
    </a>
  );
}

const PRESETS = { KES: [500, 1000, 5000, 20000], USD: [5, 10, 50, 150] } as const;

/** Give online through Paystack (M-Pesa, bank or card in shillings; card in dollars). */
function GiveForm() {
  const [currency, setCurrency] = useState<'KES' | 'USD'>('KES');
  const [amount, setAmount] = useState('1000');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const sign = currency === 'KES' ? 'KSh' : 'US$';
  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setErr('');
        const res = await fetch('/api/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'donate', currency, amount: Number(amount), name: f.get('name'), email: f.get('email') }) }).catch(() => null);
        const d = res ? await res.json().catch(() => ({})) : {};
        if (d.url) window.location.href = d.url;
        else {
          setErr(d.error ?? 'It could not start. Check your internet and try again.');
          setBusy(false);
        }
      }}
    >
      <div className="flex gap-2" role="radiogroup" aria-label="Currency">
        {(['KES', 'USD'] as const).map((c) => (
          <button key={c} type="button" role="radio" aria-checked={currency === c} onClick={() => { setCurrency(c); setAmount(String(PRESETS[c][1])); }} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${currency === c ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {c === 'KES' ? 'Shillings: M-Pesa, bank, card' : 'Dollars: card'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {PRESETS[currency].map((n) => (
          <button key={n} type="button" onClick={() => setAmount(String(n))} className={`rounded-xl py-2.5 text-sm font-semibold ${amount === String(n) ? 'bg-gold text-ink' : 'bg-white text-ink ring-1 ring-border'}`}>
            {sign} {n.toLocaleString('en-GB')}
          </button>
        ))}
      </div>
      <label className="block text-sm font-semibold">
        Amount ({sign})
        <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" required className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-base outline-none focus:border-gold" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Your name (optional)
          <input name="name" maxLength={120} className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-base outline-none focus:border-gold" />
        </label>
        <label className="block text-sm font-semibold">
          Email, for your receipt
          <input name="email" type="email" required maxLength={200} className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-base outline-none focus:border-gold" />
        </label>
      </div>
      <button type="submit" disabled={busy} className="w-full rounded-2xl bg-ink py-3.5 text-base font-semibold text-white hover:bg-ink/90 disabled:opacity-60">
        {busy ? 'Opening Paystack…' : `Give ${sign} ${Number(amount || 0).toLocaleString('en-GB')}`}
      </button>
      <p className="text-xs text-ink/55">Payments go through Paystack, a secure payment service, and Paystack emails your receipt. Every gift is added to the headquarters total.</p>
      {err && (
        <p className="rounded-xl bg-gold/15 px-3 py-2 text-sm text-ink">
          {err} You can also email <a href="mailto:info@juainstitute.tech" className="font-semibold underline">info@juainstitute.tech</a>.
        </p>
      )}
    </form>
  );
}

/** The panel the Contribute buttons open: give online through Paystack, or join the WhatsApp group. */
export function ContributePanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => dialog.current?.showModal();
    window.addEventListener(OPEN, open);
    if (window.location.hash === '#contribute') open();
    return () => window.removeEventListener(OPEN, open);
  }, []);
  return (
    <dialog
      ref={dialog}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[1.75rem] bg-background p-0 text-ink shadow-2xl backdrop:bg-ink/60"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-tan">Build Jua&apos;s Headquarters</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold leading-tight">Contribute</h2>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="rounded-full p-2 text-2xl leading-none text-ink/50 hover:bg-ink/5 hover:text-ink">
            ×
          </button>
        </div>

        <GiveForm />

        <div className="mt-6">
          <WhatsAppButton className="w-full" />
        </div>
      </div>
    </dialog>
  );
}
