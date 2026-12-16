'use client';

import { useEffect, useRef, useState } from 'react';

/** Keyboard rows and which finger presses each key (colour), for the on-screen keyboard. */
const ROWS = ['1234567890-', 'qwertyuiop', "asdfghjkl;'", 'zxcvbnm,.'];
const FINGER: Record<string, string> = {};
// Touch typing: columns 0-4 left hand (little, ring, middle, pointing ×2), 5-6 right pointing, then middle, ring, little.
const COLUMN = ['bg-rose-200', 'bg-amber-200', 'bg-lime-200', 'bg-sky-200', 'bg-sky-200', 'bg-violet-200', 'bg-violet-200', 'bg-lime-200', 'bg-amber-200', 'bg-rose-200', 'bg-rose-200'];
for (const row of ROWS) [...row].forEach((k, i) => (FINGER[k] = COLUMN[i] ?? 'bg-rose-200'));
const SHIFTED: Record<string, string> = { '@': '2', '!': '1', '?': '/', '(': '9', ')': '0', ':': ';', '"': "'" };
const UNSHIFT: Record<string, string> = { '2': '@', '1': '!', '/': '?', '9': '(', '0': ')', ';': ':', "'": '"' };

/**
 * The on-screen keyboard: the next key glows, a pressed key flashes green (right) or red (wrong),
 * and on a phone or tablet the keys can be tapped to type. Same colour = same finger.
 */
export function Keyboard({ next, flash, shiftOn, onKey }: { next: string; flash: { key: string; ok: boolean } | null; shiftOn: boolean; onKey: (k: string) => void }) {
  const base = (SHIFTED[next] ?? next).toLowerCase();
  const shift = next !== base && next.trim() !== '';
  const pressed = (k: string) => flash && flash.key === k;
  const key = (k: string, label: string, extra = '', colour = '') => (
    <button
      key={k}
      type="button"
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onKey(k)}
      aria-label={label === ' ' ? 'space' : label}
      className={`flex h-10 min-w-0 items-center justify-center rounded-lg text-sm font-semibold text-ink transition-transform duration-75 sm:h-11 ${colour} ${
        pressed(k) ? (flash!.ok ? 'scale-95 bg-emerald-400 text-white' : 'scale-95 bg-red-500 text-white') : k === base || (k === 'shift' && (shift || shiftOn)) || (k === ' ' && next === ' ') ? 'scale-105 ring-4 ring-gold' : 'opacity-85 hover:opacity-100'
      } ${extra}`}
    >
      {label}
    </button>
  );
  return (
    <div className="select-none rounded-2xl bg-ink p-2 sm:p-3">
      {ROWS.map((row, r) => (
        <div key={row} className="mb-1 flex justify-center gap-1 sm:mb-1.5 sm:gap-1.5" style={{ paddingLeft: `${r * 2.5}%` }}>
          {[...row].map((k) => key(k, shiftOn ? (UNSHIFT[k] ?? k.toUpperCase()) : k.toUpperCase(), 'w-[8%] max-w-11', FINGER[k] ?? 'bg-white'))}
        </div>
      ))}
      <div className="flex justify-center gap-1 sm:gap-1.5">
        {key('shift', 'Shift', 'w-[16%] max-w-24 text-xs', shiftOn ? 'bg-gold' : 'bg-white/80')}
        {key(' ', 'space (thumb)', 'w-[48%] max-w-72 text-xs', 'bg-white/80')}
        {key('back', '⌫', 'w-[16%] max-w-24', 'bg-white/80')}
      </div>
      <p className="mt-2 text-center text-xs text-white/60">Same colour, same finger. Keep your fingers on the home row: A S D F and J K L ;</p>
    </div>
  );
}

/**
 * Type straight onto the line (no typing box): the line takes the keyboard, letters turn green or
 * red, and the on-screen keyboard glows on the next key and can be tapped on a phone. Used by the
 * Typing course and the lesson typing practice. `dark` is the lesson look.
 */
export function TypeOnLine({ target, typed, onType, onBack, finished = false, dark = false, autoFocus = true, children }: { target: string; typed: string; onType: (ch: string) => void; onBack: () => void; finished?: boolean; dark?: boolean; autoFocus?: boolean; children?: React.ReactNode }) {
  const [focused, setFocused] = useState(false);
  const [flash, setFlash] = useState<{ key: string; ok: boolean } | null>(null);
  const [shiftOn, setShiftOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [target, autoFocus]);
  const show = (key: string, ok: boolean) => {
    setFlash({ key, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(null), 160);
  };
  const type = (ch: string) => {
    if (finished || typed.length >= target.length) return;
    show(ch === ' ' ? ' ' : (SHIFTED[ch] ?? ch).toLowerCase(), ch === target[typed.length]);
    onType(ch);
  };
  const back = () => {
    if (!typed) return;
    show('back', true);
    onBack();
  };
  const tap = (k: string) => {
    ref.current?.focus({ preventScroll: true });
    if (k === 'shift') return setShiftOn(!shiftOn);
    if (k === 'back') return back();
    const ch = k === ' ' ? ' ' : shiftOn ? (UNSHIFT[k] ?? k.toUpperCase()) : k;
    setShiftOn(false);
    type(ch);
  };
  const right = dark ? 'text-emerald-300' : 'text-emerald-700';
  const wrong = dark ? 'rounded bg-red-500/40 text-red-200' : 'rounded bg-red-100 text-red-700';
  const todo = dark ? 'text-white/45' : 'text-ink/40';
  const here = dark ? 'text-white' : 'text-ink';
  return (
    <div className="space-y-3">
      <div
        ref={ref}
        tabIndex={0}
        role="textbox"
        aria-label={`Type this line: ${target}`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPaste={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          if (e.key === 'Backspace') {
            e.preventDefault();
            return back();
          }
          if (e.key === 'Shift') return show('shift', true);
          if (e.key.length !== 1) return;
          e.preventDefault();
          type(e.key);
        }}
        className={`relative cursor-text rounded-2xl border-2 p-4 font-mono text-lg leading-relaxed outline-none transition sm:p-5 sm:text-2xl ${dark ? 'bg-ink tracking-wide' : 'bg-white'} ${focused ? 'border-gold shadow-[0_0_0_4px_rgba(232,169,60,0.15)]' : dark ? 'border-ink' : 'border-border'}`}
      >
        {[...target].map((c, i) => (
          <span key={i} className={i < typed.length ? (typed[i] === c ? right : wrong) : i === typed.length ? `${here} ${focused ? 'border-b-[3px] border-gold [animation:pulse_1s_ease-in-out_infinite]' : 'border-b-2 border-current/30'}` : todo}>
            {c === ' ' && i < typed.length && typed[i] !== c ? '·' : c}
          </span>
        ))}
        {!focused && !finished && (
          <span className={`absolute inset-0 flex items-center justify-center rounded-2xl text-base font-semibold ${dark ? 'bg-ink/85 text-gold' : 'bg-white/80 text-tan'}`}>{typed ? 'Click here to keep typing' : 'Click here, then start typing'}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-ink/70">
        {children}
        <span className="text-ink/50">Type on your keyboard, or tap the keys below.</span>
      </div>
      <Keyboard next={target[typed.length] ?? ''} flash={flash} shiftOn={shiftOn} onKey={tap} />
    </div>
  );
}
