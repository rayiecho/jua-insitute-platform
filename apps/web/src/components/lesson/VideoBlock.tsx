'use client';

import { useState } from 'react';

/**
 * The lesson video: loads nothing until played (hub internet is slow), always has
 * captions, and offers "Read instead" with the same words as the narration.
 */
export function VideoBlock({ url, captions, poster, transcript }: { url: string | null; captions: string | null; poster: string | null; transcript: string[] }) {
  const [reading, setReading] = useState(false);
  return (
    <section className="not-prose my-8">
      {url && !reading && (
        <div className="overflow-hidden rounded-3xl bg-ink shadow-sm">
          <video controls preload="none" playsInline poster={poster ?? undefined} className="aspect-video w-full" crossOrigin="anonymous">
            <source src={url} type="video/mp4" />
            {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
          </video>
        </div>
      )}
      {!url && (
        <div className="flex items-center gap-3 rounded-3xl border border-dashed border-border bg-card px-5 py-4 text-sm text-ink/70">
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-amber" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m10 9 5 3-5 3z" />
          </svg>
          <span className="flex-1">The video for this lesson is being made.</span>
          {transcript.length > 0 && (
            <button type="button" onClick={() => setReading((r) => !r)} className="shrink-0 font-semibold text-tan hover:text-ink">
              {reading ? 'Hide' : 'Read what it will say'}
            </button>
          )}
        </div>
      )}
      {url && (
        <button type="button" onClick={() => setReading((r) => !r)} className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
          {reading ? 'Watch the video instead' : 'Read instead'}
        </button>
      )}
      {reading && transcript.length > 0 && (
        <div className="mt-4 space-y-3 rounded-3xl border border-border bg-white p-6 text-[1.05rem] leading-relaxed text-ink/85">
          {transcript.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </div>
      )}
    </section>
  );
}
