'use client';

import { useEffect, useRef } from 'react';
import { SUPPORT_CONFIRM, WHATSAPP_GROUP } from '@/content/support';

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

/** The panel the Contribute buttons open: payment options once confirmed, until then the honest next step. */
export function ContributePanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => dialog.current?.showModal();
    window.addEventListener(OPEN, open);
    if (window.location.hash === '#contribute') open();
    return () => window.removeEventListener(OPEN, open);
  }, []);
  const pay = SUPPORT_CONFIRM.payment;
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

        {pay.show ? (
          <div className="mt-6 space-y-4">
            {pay.mpesa && (
              <div className="rounded-2xl bg-white p-5">
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-tan">M-Pesa</p>
                <p className="mt-1 text-lg font-semibold">{pay.mpesa}</p>
              </div>
            )}
            {pay.bank && (
              <div className="rounded-2xl bg-white p-5">
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-tan">Bank transfer</p>
                <p className="mt-1 whitespace-pre-line">{pay.bank}</p>
              </div>
            )}
            {pay.card && (
              <a href={pay.card} target="_blank" rel="noopener noreferrer" className="block rounded-2xl bg-ink p-5 text-center font-semibold text-white hover:bg-ink/90">
                Give by card (from anywhere)
              </a>
            )}
            <p className="text-sm text-ink/65">Every contribution is recorded, and you receive a thank-you and a receipt.</p>
          </div>
        ) : (
          <div className="mt-5 space-y-4 leading-relaxed text-ink/80">
            <p>
              We are opening contributions in Jua Institute&apos;s own name, with M-Pesa, bank and card options. Join our WhatsApp group to hear the moment they open, and to follow
              every step of the build.
            </p>
            <p>
              Want to pledge, give equipment or sponsor a room? Email <a href="mailto:info@juainstitute.tech" className="font-semibold text-amber underline">info@juainstitute.tech</a> and we will reply
              personally.
            </p>
          </div>
        )}

        <div className="mt-6">
          <WhatsAppButton className="w-full" />
        </div>
      </div>
    </dialog>
  );
}
