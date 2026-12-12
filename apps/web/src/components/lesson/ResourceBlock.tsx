'use client';

import { useState } from 'react';
import type { ResourceKind } from '@/lib/learn/blocks';
import { TapToLoad } from '@/components/app/LowData';

const youtubeId = (url: string) => url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)?.[1] ?? null;
const ICON: Record<ResourceKind, string> = { video: '🎬', youtube: '▶️', pdf: '📄', audio: '🎧', image: '🖼️', document: '📝', link: '🔗' };
const LABEL: Record<ResourceKind, string> = { video: 'Video', youtube: 'Video', pdf: 'PDF', audio: 'Audio', image: 'Picture', document: 'Document', link: 'Link' };

/** A lesson resource: watched, read or listened to inside the lesson, and downloadable. */
export function ResourceBlock({ kind, url, title, note, download = true }: { kind: ResourceKind; url: string; title?: string; note?: string; download?: boolean }) {
  const [open, setOpen] = useState(kind !== 'pdf' && kind !== 'document');
  const yt = kind === 'youtube' ? youtubeId(url) : null;
  const name = title || url.split('/').pop() || LABEL[kind];
  return (
    <figure className="not-prose my-8 overflow-hidden rounded-[1.5rem] border border-border bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card/60 px-5 py-3">
        <span aria-hidden className="text-xl">
          {ICON[kind]}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-[0.14em] text-tan">{LABEL[kind]}</span>
          <span className="block truncate font-semibold text-ink">{name}</span>
        </span>
        {(kind === 'pdf' || kind === 'document') && (
          <button type="button" onClick={() => setOpen(!open)} className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">
            {open ? 'Close' : 'Read here'}
          </button>
        )}
        {kind === 'link' ? (
          <a href={url} target="_blank" rel="noreferrer" className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink">
            Open ↗
          </a>
        ) : (
          download &&
          kind !== 'youtube' && (
            <a href={url} download target="_blank" rel="noreferrer" className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink">
              ⬇ Download
            </a>
          )
        )}
      </div>
      {open && (
        <div className="bg-black/5">
          <TapToLoad label={LABEL[kind].toLowerCase()}>
          {kind === 'video' && <video src={url} controls preload="metadata" playsInline className="aspect-video w-full bg-black" />}
          {kind === 'youtube' && yt && (
            <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`} title={name} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen className="aspect-video w-full" />
          )}
          {kind === 'audio' && <audio src={url} controls preload="metadata" className="w-full p-4" />}
          {kind === 'image' && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={name} className="w-full" />
          )}
          {kind === 'pdf' && <iframe src={url} title={name} className="h-[75vh] w-full bg-white" />}
          {kind === 'document' && <p className="p-5 text-ink/70">This file opens on your device: press Download.</p>}
          </TapToLoad>
        </div>
      )}
      {note && <figcaption className="px-5 py-3 text-sm text-ink/70">{note}</figcaption>}
    </figure>
  );
}
