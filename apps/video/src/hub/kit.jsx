// Shared look for Jua hub lesson videos: brand colours, easing helpers and small drawn parts.
import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const C = {
  gold: '#E8A93C',
  amber: '#C97A2B',
  ink: '#17140F',
  cream: '#fbf6ec',
  line: '#eadcc3',
  white: '#ffffff',
  green: '#3f8f5a',
  wood: '#d9b98a',
};

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

/** Seconds since the scene started. */
export function useT() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
}

/** 0 → 1 spring that starts at `delay` seconds. */
export function usePop(delay = 0, damping = 14) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay * fps, fps, config: { damping, mass: 0.7 } });
}

/** A short 0→1→0 flash centred on time `at` (seconds), `width` seconds wide. */
export function pulse(t, at, width = 0.25) {
  return interpolate(t, [at - width / 2, at, at + width / 2], [0, 1, 0], clamp);
}

export const ease = (t, a, b, from = 0, to = 1) =>
  interpolate(t, [a, b], [from, to], { ...clamp, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2) });

/** The Jua sun mark, rays slowly turning. */
export function Sun({ size = 120, spin = true, color = C.gold }) {
  const t = useT();
  const rot = spin ? t * 12 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <g transform={`rotate(${rot} 50 50)`}>
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x="47.5" y="2" width="5" height="16" rx="2.5" fill={color} transform={`rotate(${i * 30} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="24" fill={color} />
      <path d="M50 36 L61 42.5 L61 57.5 L50 64 L39 57.5 L39 42.5 Z" fill="none" stroke={C.ink} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M50 36 L50 64" stroke={C.ink} strokeWidth="3.2" />
    </svg>
  );
}

/** The on-screen pointer arrow. */
export function Pointer({ x, y, scale = 1, pressed = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale * (1 - pressed * 0.12)})`}>
      <path d="M0 0 L0 34 L9 26 L15 40 L21 37 L15 24 L27 24 Z" fill={C.white} stroke={C.ink} strokeWidth="2.6" strokeLinejoin="round" />
    </g>
  );
}

/** A computer monitor; children are drawn inside the screen (480 × 300 units). */
export function Monitor({ x, y, w = 520, children, glow = 0 }) {
  const h = w * 0.68;
  const s = (w - 40) / 480;
  return (
    <g transform={`translate(${x} ${y})`}>
      {glow > 0 && <rect x={-14} y={-14} width={w + 28} height={h + 28} rx={30} fill={C.gold} opacity={0.35 * glow} />}
      <rect x={0} y={0} width={w} height={h} rx={20} fill={C.ink} />
      <rect x={20} y={20} width={w - 40} height={300 * s} rx={8} fill={C.cream} />
      <rect x={w / 2 - 30} y={h} width={60} height={34} fill={C.ink} />
      <rect x={w / 2 - 90} y={h + 30} width={180} height={14} rx={7} fill={C.ink} />
      <g transform={`translate(20 20) scale(${s})`}>
        <clipPath id="screenclip">
          <rect x={0} y={0} width={480} height={300} rx={8} />
        </clipPath>
        <g clipPath="url(#screenclip)">{children}</g>
      </g>
    </g>
  );
}

/** Top view of a mouse. `left`/`right` light the buttons (0..1). */
export function MouseShape({ left = 0, right = 0, held = 0 }) {
  const L = Math.max(left, held);
  return (
    <g>
      <path d="M100 10 C160 10 185 60 185 140 L185 200 C185 262 150 292 100 292 C50 292 15 262 15 200 L15 140 C15 60 40 10 100 10 Z" fill={C.white} stroke={C.ink} strokeWidth="6" />
      <path d="M100 13 C46 13 19 60 18 122 L100 122 Z" fill={C.gold} opacity={L} />
      <path d="M100 13 C154 13 181 60 182 122 L100 122 Z" fill={C.amber} opacity={right} />
      <path d="M100 12 L100 122 M17 122 L183 122" stroke={C.ink} strokeWidth="5" fill="none" />
      <rect x="90" y="44" width="20" height="44" rx="10" fill={C.white} stroke={C.ink} strokeWidth="5" />
      <path d="M100 292 C100 320 120 330 150 330" stroke={C.ink} strokeWidth="5" fill="none" />
    </g>
  );
}

/** Folder icon (screen units). `open` 0..1 tilts the flap. */
export function Folder({ x, y, size = 70, open = 0, selected = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {selected > 0 && <rect x={-12} y={-12} width={size + 24} height={size * 0.8 + 24} rx={10} fill={C.gold} opacity={0.35 * selected} />}
      <path d={`M0 ${size * 0.12} L${size * 0.38} ${size * 0.12} L${size * 0.46} 0 L${size} 0 L${size} ${size * 0.8} L0 ${size * 0.8} Z`} fill={C.amber} />
      <g transform={`translate(0 ${size * 0.8}) skewX(${-open * 18}) scale(1 ${1 - open * 0.25})`}>
        <rect x={0} y={-size * 0.62} width={size} height={size * 0.62} rx={4} fill={C.gold} />
      </g>
    </g>
  );
}

/** Little "click!" burst label. */
export function Burst({ x, y, text, v }) {
  if (v <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${0.6 + v * 0.5})`} opacity={v}>
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={i} x1="0" y1="-34" x2="0" y2="-48" stroke={C.gold} strokeWidth="6" strokeLinecap="round" transform={`rotate(${i * 45})`} />
      ))}
      <text x="0" y="8" textAnchor="middle" fontSize="26" fontWeight="800" fill={C.ink} fontFamily="Inter">
        {text}
      </text>
    </g>
  );
}
