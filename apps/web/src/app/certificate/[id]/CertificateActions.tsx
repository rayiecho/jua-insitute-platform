'use client';

import { DownloadButtons } from '@/components/portal/Download';
import { useState } from 'react';

export function CertificateActions({ name, title }: { name: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const open = (make: (url: string) => string) => window.open(make(window.location.href), '_blank', 'noopener,noreferrer');
  const copy = async () => {
    await navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  const btn = 'rounded-full border border-ink/20 bg-white px-5 py-2.5 font-semibold text-ink hover:border-gold';
  return (
    <div className="no-print mt-6 flex flex-col items-center gap-4 text-center">
      <p className="font-serif text-xl font-semibold text-ink">Congratulations, {name.split(' ')[0]}!</p>
      <div className="flex flex-wrap justify-center gap-3">
        <DownloadButtons landscape name={`Jua certificate - ${title} - ${name}`} className="rounded-full bg-ink px-5 py-2.5 font-semibold text-white hover:bg-ink/85" />
        <button type="button" onClick={() => open((u) => `https://wa.me/?text=${encodeURIComponent(`I completed ${title} at Jua Institute! See my certificate: ${u}`)}`)} className="rounded-full bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-white">
          Share on WhatsApp
        </button>
        <button type="button" onClick={() => open((u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`)} className={btn}>
          Add to LinkedIn
        </button>
        <button type="button" onClick={copy} className={btn}>
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
      <p className="max-w-md text-sm text-ink/60">Anyone with this link can check that your certificate is real. Know someone who would love to learn too? Send them to juainstitute.tech.</p>
    </div>
  );
}
