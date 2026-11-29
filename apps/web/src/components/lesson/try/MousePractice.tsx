'use client';

import { useCallback, useRef, useState } from 'react';
import { PracticeFrame, Toast } from './shared';

type Kind = 'click' | 'double' | 'right' | 'drag';
type Level = { name: string; targets: number };

const kindOf = (name: string): Kind => (/double/i.test(name) ? 'double' : /right/i.test(name) ? 'right' : /drag/i.test(name) ? 'drag' : 'click');
const HOW: Record<Kind, string> = {
  click: 'Click each gold balloon once with the left button.',
  double: 'Double-click each amber balloon: click-click, quickly.',
  right: 'Right-click each star: press the right button once.',
  drag: 'Drag each mango into the basket: hold the left button, move, then let go.',
};
const rand = (min: number, max: number) => min + Math.random() * (max - min);

function Balloon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 60 90" className="h-full w-full drop-shadow">
      <ellipse cx="30" cy="32" rx="26" ry="30" fill={color} />
      <ellipse cx="21" cy="21" rx="6" ry="9" fill="#fff" opacity="0.35" />
      <path d="M30 62c4 10-4 16 0 26" stroke="#17140F" strokeWidth="2" fill="none" />
    </svg>
  );
}
function Star() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow">
      <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill="#C97A2B" stroke="#17140F" strokeWidth="1" />
    </svg>
  );
}
function Mango() {
  return (
    <svg viewBox="0 0 60 50" className="h-full w-full drop-shadow">
      <ellipse cx="28" cy="28" rx="24" ry="18" fill="#f2a33a" />
      <ellipse cx="20" cy="22" rx="7" ry="4" fill="#fff" opacity="0.35" />
      <path d="M36 12c8-10 18-8 20-4-8 1-13 3-20 4z" fill="#3f8f5a" />
    </svg>
  );
}

export function MousePractice({ instructions, levels }: { instructions?: string; levels: Level[] }) {
  const area = useRef<HTMLDivElement>(null);
  const [li, setLi] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [pos, setPos] = useState({ x: 30, y: 40 });
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [popped, setPopped] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [started, setStarted] = useState<number | null>(null);
  const [results, setResults] = useState<{ name: string; seconds: number; accuracy: number }[]>([]);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const level = levels[li];
  const kind = level ? kindOf(level.name) : 'click';
  const finishedAll = li >= levels.length;
  const levelDone = level && hits >= level.targets;

  const newTarget = useCallback((k: Kind) => {
    setPos(k === 'drag' ? { x: rand(6, 40), y: rand(15, 70) } : { x: rand(6, 86), y: rand(8, 70) });
  }, []);

  function hit() {
    if (!level) return;
    const n = hits + 1;
    setPopped(true);
    setHint(null);
    setTimeout(() => {
      setPopped(false);
      setHits(n);
      if (n >= level.targets) {
        const secs = started ? Math.round((Date.now() - started) / 1000) : 0;
        setResults((r) => [...r, { name: level.name, seconds: secs, accuracy: Math.round((n / (n + misses)) * 100) }]);
      } else newTarget(kind);
    }, 220);
  }
  const miss = (text: string) => {
    setMisses((m) => m + 1);
    setHint(text);
  };
  const begin = () => started ?? setStarted(Date.now());

  function nextLevel() {
    const n = li + 1;
    setLi(n);
    setHits(0);
    setMisses(0);
    setStarted(null);
    setHint(null);
    if (levels[n]) newTarget(kindOf(levels[n].name));
  }

  // --- drag and drop (pointer events work for mouse and touch)
  function pointerDown(e: React.PointerEvent) {
    if (kind !== 'drag' || e.button !== 0) return;
    begin();
    (e.target as Element).setPointerCapture(e.pointerId);
    setDrag({ x: pos.x, y: pos.y });
  }
  function pointerMove(e: React.PointerEvent) {
    if (!drag || !area.current) return;
    const r = area.current.getBoundingClientRect();
    setDrag({ x: ((e.clientX - r.left) / r.width) * 100 - 4, y: ((e.clientY - r.top) / r.height) * 100 - 6 });
  }
  function pointerUp() {
    if (!drag) return;
    const inBasket = drag.x > 72 && drag.y > 48;
    setDrag(null);
    if (inBasket) hit();
    else miss('Keep holding the left button until the mango is over the basket, then let go.');
  }

  const t = drag ?? pos;

  return (
    <PracticeFrame title="Mouse practice" instructions={instructions} done={finishedAll}>
      {!finishedAll && level && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {levels.map((l, k) => (
              <span key={l.name} className={`rounded-full px-3 py-1 text-xs font-bold ${k === li ? 'bg-ink text-white' : k < li ? 'bg-emerald-600 text-white' : 'bg-border text-ink/60'}`}>
                {k + 1}. {l.name}
              </span>
            ))}
          </div>
          <p className="font-semibold text-ink">{HOW[kind]}</p>
          <p className="text-sm text-ink/60">
            {Math.min(hits, level.targets)} of {level.targets} done{misses ? ` · ${misses} missed` : ''}
          </p>
          <div
            ref={area}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => kind !== 'drag' && !levelDone && miss(kind === 'right' ? 'Right-click on the star itself.' : 'Click on the balloon itself.')}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            className="relative mt-3 h-[340px] touch-none select-none overflow-hidden rounded-3xl bg-gradient-to-b from-[#fff7e6] to-[#fbe9c7] sm:h-[380px]"
          >
            {kind === 'drag' && (
              <div className="absolute bottom-3 right-3 flex h-[42%] w-[24%] items-end justify-center rounded-b-[40%] rounded-t-xl bg-amber/80 pb-3 text-sm font-bold text-white">Basket</div>
            )}
            {!levelDone && (
              <button
                type="button"
                aria-label={kind === 'drag' ? 'Mango' : kind === 'right' ? 'Star' : 'Balloon'}
                onPointerDown={pointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  begin();
                  if (kind === 'click') hit();
                  else if (kind === 'double') {
                    if (e.detail === 1) clickTimer.current = setTimeout(() => setHint('That was one click. Click two times quickly: click-click!'), 350);
                  } else if (kind === 'right') miss('That was the left button. Use the right button.');
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (kind !== 'double') return;
                  if (clickTimer.current) clearTimeout(clickTimer.current);
                  hit();
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  begin();
                  if (kind === 'right') hit();
                  else miss('That was the right button. Use the left button.');
                }}
                className={`absolute transition-transform ${popped ? 'scale-150 opacity-0' : 'scale-100 opacity-100'} ${kind === 'drag' ? 'h-14 w-16 cursor-grab active:cursor-grabbing' : kind === 'right' ? 'h-14 w-14' : 'h-24 w-16'}`}
                style={{ left: `${t.x}%`, top: `${t.y}%`, transitionDuration: drag ? '0ms' : '200ms' }}
              >
                {kind === 'drag' ? <Mango /> : kind === 'right' ? <Star /> : <Balloon color={kind === 'double' ? '#C97A2B' : '#E8A93C'} />}
              </button>
            )}
            {levelDone && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/70 text-center">
                <p className="font-serif text-2xl font-semibold text-ink">Level done!</p>
                <p className="text-ink/70">
                  {results.at(-1)?.seconds} seconds · {results.at(-1)?.accuracy}% on target
                </p>
                <button type="button" onClick={nextLevel} className="rounded-full bg-gold px-6 py-3 font-semibold text-ink">
                  {li < levels.length - 1 ? `Next: ${levels[li + 1].name} →` : 'See my results'}
                </button>
              </div>
            )}
          </div>
          <Toast text={hint} tone="info" />
        </>
      )}
      {finishedAll && (
        <div className="text-center">
          <p className="font-serif text-2xl font-semibold text-ink">You used all five mouse skills!</p>
          <div className="mx-auto mt-4 max-w-md divide-y divide-border rounded-2xl border border-border text-left">
            {results.map((r) => (
              <div key={r.name} className="flex justify-between px-4 py-2.5">
                <span className="font-medium text-ink">{r.name}</span>
                <span className="text-ink/65">
                  {r.seconds}s · {r.accuracy}%
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink/60">Play again any time: every try makes you faster.</p>
          <button
            type="button"
            onClick={() => {
              setResults([]);
              setLi(0);
              setHits(0);
              setMisses(0);
              setStarted(null);
              newTarget(kindOf(levels[0].name));
            }}
            className="mt-4 rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink hover:border-gold">
            Play again
          </button>
        </div>
      )}
    </PracticeFrame>
  );
}
