'use client';

import { useRef, useState } from 'react';

/** Hear a tutor's voice (a short sample), so learners recognise who teaches their class. */
export function VoiceSample({ src, name }: { src: string; name: string }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    if (!audio.current) {
      audio.current = new Audio(src);
      audio.current.onended = () => setPlaying(false);
    }
    if (playing) {
      audio.current.pause();
      audio.current.currentTime = 0;
      setPlaying(false);
    } else {
      void audio.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };
  return (
    <button type="button" onClick={toggle} className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-semibold text-ink hover:border-gold" aria-label={playing ? `Stop ${name}'s voice` : `Hear ${name}'s voice`}>
      <span aria-hidden>{playing ? '■' : '▶'}</span>
      {playing ? 'Stop' : `Hear ${name}`}
    </button>
  );
}
