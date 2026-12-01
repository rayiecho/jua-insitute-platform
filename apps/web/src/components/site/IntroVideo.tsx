'use client';

import { useRef, useState } from 'react';

export type IntroVideoData = {
  video: string;
  captions: string;
  poster: string;
  seconds: number;
  chapters: { title: string; start: number }[];
};

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The Jua intro video with clickable chapters: jump straight to the part you want. */
export function IntroVideo({ data }: { data: IntroVideoData }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(0);
  const current = data.chapters.reduce((c, ch, i) => (now >= ch.start - 0.2 ? i : c), 0);

  const jump = (s: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = s;
    void v.play();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="overflow-hidden rounded-[1.75rem] bg-ink shadow-xl ring-1 ring-black/5">
        <video
          ref={ref}
          controls
          playsInline
          preload="metadata"
          poster={data.poster}
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
          className="aspect-video w-full"
        >
          <source src={data.video} type="video/mp4" />
          <track kind="captions" src={data.captions} srcLang="en" label="English" default />
        </video>
      </div>
      <ol className="space-y-1.5 rounded-[1.75rem] border border-border bg-white p-3">
        <li className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-[0.14em] text-tan">Chapters · {mmss(data.seconds)}</li>
        {data.chapters.map((ch, i) => (
          <li key={ch.title}>
            <button
              type="button"
              onClick={() => jump(ch.start)}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${i === current && now > 0 ? 'bg-gold/20 font-semibold text-ink' : 'text-ink/75 hover:bg-card'}`}
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === current && now > 0 ? 'bg-ink text-gold' : 'bg-card text-ink/60'}`}>{i + 1}</span>
              <span className="min-w-0 flex-1">{ch.title}</span>
              <span className="text-xs text-ink/45">{mmss(ch.start)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
