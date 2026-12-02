'use client';

import { useState } from 'react';

const SITE = 'https://juainstitute.tech';

/** "Learning is better together": invite a friend, neighbour or colleague to Jua. */
export function ShareBlock({ text }: { text?: string }) {
  const [copied, setCopied] = useState(false);
  const message = `I am learning computer skills with Jua Institute: short lessons, real practice and an AI tutor. Join me: ${SITE}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Jua Institute', text: message, url: SITE });
        return;
      } catch {
        // closed without sharing
      }
    }
    await navigator.clipboard?.writeText(message).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <section className="not-prose my-10 overflow-hidden rounded-[2rem] bg-ink p-6 text-white sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="8" r="3.2" />
            <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
            <circle cx="17.5" cy="9.5" r="2.4" />
            <path d="M16 14.3c2.4-.2 4.1 1.3 4.6 4" />
          </svg>
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Learning is better together</p>
          <p className="mt-1 font-serif text-2xl font-semibold leading-snug">Who else would love to learn this?</p>
          <p className="mt-2 text-white/75">{text ?? 'Tell a friend, a neighbour or a colleague about Jua. Send them the link, or bring them with you to the hub.'}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-full bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-white">
          Share on WhatsApp
        </a>
        <button type="button" onClick={share} className="rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white hover:border-gold">
          {copied ? 'Copied! Paste it to a friend' : 'Share another way'}
        </button>
      </div>
    </section>
  );
}
