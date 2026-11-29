'use client';

import { useState } from 'react';
import { ComputerParts, PART_ZONES } from '../diagrams';
import { PracticeFrame, Toast } from './shared';

/**
 * Put each word on the right part of the computer. Works by dragging with the mouse,
 * or by tapping a word and then the part (easier for first-time users and touch screens).
 */
export function LabelTheParts({ instructions, labels }: { instructions?: string; labels: string[] }) {
  const words = labels.filter((l) => PART_ZONES[l]);
  const [placed, setPlaced] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const [wrongZone, setWrongZone] = useState<string | null>(null);
  const done = words.every((w) => placed[w]);

  function drop(word: string, zone: string) {
    if (word === zone) {
      setPlaced((p) => ({ ...p, [word]: true }));
      setPicked(null);
      const left = words.filter((w) => !placed[w] && w !== word).length;
      setMsg({ text: left ? `Yes! That is the ${word.toLowerCase()}.` : 'All correct! You know the parts of a computer.', tone: 'good' });
    } else {
      setWrongZone(zone);
      setTimeout(() => setWrongZone(null), 600);
      setMsg({ text: `Not there. That part is the ${zone.toLowerCase()}. Try another part.`, tone: 'bad' });
    }
  }

  return (
    <PracticeFrame title="Label the parts" instructions={instructions} done={done}>
      <div className="flex flex-wrap gap-2">
        {words.map((w) =>
          placed[w] ? (
            <span key={w} className="rounded-full border-2 border-dashed border-border px-4 py-2 text-sm font-semibold text-ink/30">
              {w}
            </span>
          ) : (
            <button
              key={w}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', w);
                setPicked(w);
              }}
              onClick={() => setPicked(picked === w ? null : w)}
              className={`cursor-grab rounded-full px-4 py-2 text-sm font-bold shadow-sm transition-transform active:cursor-grabbing ${picked === w ? 'scale-105 bg-ink text-white' : 'bg-gold text-ink hover:scale-105'}`}
            >
              {w}
            </button>
          ),
        )}
      </div>
      <p className="mt-2 text-sm text-ink/55">{picked ? `Now tap the part that is the ${picked.toLowerCase()}.` : 'Drag a word onto the picture, or tap a word and then tap the part.'}</p>

      <div className="relative mt-4 select-none">
        <ComputerParts labels={false} className="h-auto w-full" />
        {Object.entries(PART_ZONES).map(([zone, z]) => {
          if (!words.includes(zone)) return null;
          const ok = placed[zone];
          return (
            <div
              key={zone}
              role="button"
              tabIndex={0}
              aria-label={ok ? `${zone}, labelled` : 'A part of the computer'}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                drop(e.dataTransfer.getData('text/plain'), zone);
              }}
              onClick={() => picked && !ok && drop(picked, zone)}
              onKeyDown={(e) => e.key === 'Enter' && picked && !ok && drop(picked, zone)}
              className={`absolute flex items-center justify-center rounded-2xl border-[3px] transition-colors ${
                ok ? 'border-emerald-600 bg-emerald-600/10' : wrongZone === zone ? 'animate-pulse border-red-500 bg-red-500/10' : picked ? 'border-dashed border-amber bg-gold/10 hover:bg-gold/25' : 'border-transparent'
              }`}
              style={{ left: `${(z.x / 800) * 100}%`, top: `${(z.y / 450) * 100}%`, width: `${(z.w / 800) * 100}%`, height: `${(z.h / 450) * 100}%` }}
            >
              {ok && <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow sm:text-sm">{zone}</span>}
            </div>
          );
        })}
      </div>
      <Toast text={msg?.text ?? null} tone={msg?.tone} />
      {done && (
        <button type="button" onClick={() => { setPlaced({}); setMsg(null); }} className="mt-4 rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink hover:border-gold">
          Practise again
        </button>
      )}
    </PracticeFrame>
  );
}
