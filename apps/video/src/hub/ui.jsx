// Drawn computer and phone parts for the practical scenes: windows, the taskbar, a browser,
// File Explorer items, a phone, and simple icons. All SVG, in stage units (1280 × 420).
import React from 'react';
import { C } from './kit';

export const F = 'Inter';
export const RED = '#c0392b';
export const BLUE = '#1d4f91';

export function Label({ x, y, text, v = 1, tone = 'gold', size = 24, anchor = 'middle' }) {
  if (v <= 0.01) return null;
  const w = text.length * size * 0.56 + 34;
  const left = anchor === 'middle' ? -w / 2 : anchor === 'end' ? -w : 0;
  const bg = tone === 'gold' ? C.gold : tone === 'ink' ? C.ink : tone === 'red' ? RED : C.white;
  const fg = tone === 'ink' || tone === 'red' ? C.white : C.ink;
  return (
    <g opacity={v} transform={`translate(${x} ${y + (1 - v) * 14})`}>
      <rect x={left} y={-size * 1.05} width={w} height={size * 1.9} rx={size * 0.95} fill={bg} stroke={tone === 'white' ? C.ink : 'none'} strokeWidth="2" />
      <text x={left + w / 2} y={size * 0.33} textAnchor="middle" fontSize={size} fontWeight="700" fontFamily={F} fill={fg}>
        {text}
      </text>
    </g>
  );
}

/** A soft gold ring drawn around something being named. */
export function Ring({ x, y, w, h, v, r = 12 }) {
  if (v <= 0.01) return null;
  return <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={r} fill={C.gold} fillOpacity={0.18 * v} stroke={C.gold} strokeWidth={5} opacity={v} />;
}

export function Tick({ x, y, s = 1, v = 1, color = C.green }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (0.6 + 0.4 * v)})`} opacity={v}>
      <circle r={22} fill={color} />
      <path d="M-10 0 L-3 8 L11 -8" stroke={C.white} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
export function Cross({ x, y, s = 1, v = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (0.6 + 0.4 * v)})`} opacity={v}>
      <circle r={22} fill={RED} />
      <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke={C.white} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

/** A desktop window: title bar with the three buttons. Children draw inside (0,0 at the top-left of the content). */
export function Win({ x, y, w, h, title, children, active = 1, scale = 1, opacity = 1, buttons = true }) {
  return (
    <g transform={`translate(${x + (w * (1 - scale)) / 2} ${y + (h * (1 - scale)) / 2}) scale(${scale})`} opacity={opacity}>
      <rect x={4} y={8} width={w} height={h} rx={10} fill={C.ink} opacity={0.12} />
      <rect x={0} y={0} width={w} height={h} rx={10} fill={C.white} stroke={C.ink} strokeWidth="3" />
      <path d={`M0 10 Q0 0 10 0 L${w - 10} 0 Q${w} 0 ${w} 10 L${w} 36 L0 36 Z`} fill={active ? C.ink : '#5a5246'} />
      <text x={16} y={24} fontSize="17" fontWeight="600" fontFamily={F} fill={C.white}>
        {title}
      </text>
      {buttons &&
        ['—', '□', '✕'].map((s, i) => (
          <text key={s} x={w - 92 + i * 30} y={25} fontSize="17" fontFamily={F} fill={C.white} textAnchor="middle">
            {s}
          </text>
        ))}
      <g transform="translate(0 36)">{children}</g>
    </g>
  );
}

/** App icons used on the desktop and taskbar. */
export function AppIcon({ kind, x, y, s = 48 }) {
  const k = s / 48;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {kind === 'folder' && (
        <>
          <path d="M2 10 L18 10 L22 4 L46 4 L46 40 L2 40 Z" fill={C.amber} />
          <rect x={2} y={14} width={44} height={26} rx={3} fill={C.gold} />
        </>
      )}
      {kind === 'calc' && (
        <>
          <rect x={6} y={2} width={36} height={44} rx={6} fill="#3d5a80" />
          <rect x={11} y={7} width={26} height={10} rx={2} fill="#e0fbfc" />
          {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={11 + c * 9.5} y={21 + r * 8} width={7} height={6} rx={1.5} fill="#e0fbfc" />))}
        </>
      )}
      {kind === 'notepad' && (
        <>
          <rect x={8} y={2} width={32} height={44} rx={4} fill={C.white} stroke={C.ink} strokeWidth="2.5" />
          <rect x={8} y={2} width={32} height={8} rx={3} fill="#6fa8dc" />
          {[18, 25, 32, 39].map((y) => <line key={y} x1={13} y1={y} x2={35} y2={y} stroke={C.ink} strokeWidth="2" opacity="0.5" />)}
        </>
      )}
      {kind === 'bin' && (
        <>
          <path d="M10 12 L38 12 L35 46 L13 46 Z" fill="#dfe7ee" stroke={C.ink} strokeWidth="2.5" />
          <rect x={7} y={6} width={34} height={6} rx={2} fill={C.ink} />
          {[18, 24, 30].map((x) => <line key={x} x1={x} y1={18} x2={x} y2={40} stroke={C.ink} strokeWidth="2" opacity="0.5" />)}
        </>
      )}
      {kind === 'browser' && (
        <>
          <circle cx={24} cy={24} r={21} fill="#3a86c8" />
          <path d="M3 24 H45 M24 3 C34 14 34 34 24 45 C14 34 14 14 24 3" stroke={C.white} strokeWidth="2.5" fill="none" />
        </>
      )}
      {kind === 'start' && (
        <>
          <rect x={4} y={4} width={40} height={40} rx={10} fill={C.gold} />
          {[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={12 + c * 13} y={12 + r * 13} width={11} height={11} rx={2} fill={C.ink} />))}
        </>
      )}
      {kind === 'doc' && (
        <>
          <path d="M8 2 L32 2 L42 12 L42 46 L8 46 Z" fill={C.white} stroke={C.ink} strokeWidth="2.5" />
          {[18, 25, 32, 39].map((y) => <line key={y} x1={14} y1={y} x2={36} y2={y} stroke={C.ink} strokeWidth="2" opacity="0.45" />)}
        </>
      )}
      {kind === 'photo' && (
        <>
          <rect x={4} y={6} width={40} height={36} rx={4} fill="#cfe8f3" stroke={C.ink} strokeWidth="2.5" />
          <circle cx={33} cy={16} r={5} fill={C.gold} />
          <path d="M6 40 L18 24 L27 33 L33 27 L42 40 Z" fill={C.green} />
        </>
      )}
      {kind === 'sheet' && (
        <>
          <rect x={6} y={2} width={36} height={44} rx={4} fill={C.white} stroke={C.ink} strokeWidth="2.5" />
          {[12, 20, 28, 36].map((y) => <line key={y} x1={6} y1={y} x2={42} y2={y} stroke={C.ink} strokeWidth="1.6" opacity="0.5" />)}
          <line x1={20} y1={2} x2={20} y2={46} stroke={C.ink} strokeWidth="1.6" opacity="0.5" />
          <rect x={7} y={3} width={34} height={8} fill={C.green} opacity="0.6" />
        </>
      )}
    </g>
  );
}

/** One item in File Explorer: an icon with its name under it. */
export function Item({ kind, name, x, y, sel = 0, s = 56, opacity = 1 }) {
  return (
    <g opacity={opacity}>
      {sel > 0.01 && <rect x={x - 14} y={y - 8} width={s + 28} height={s + 44} rx={8} fill={C.gold} opacity={0.3 * sel} stroke={C.gold} strokeWidth={2 * sel} />}
      <AppIcon kind={kind} x={x} y={y} s={s} />
      <text x={x + s / 2} y={y + s + 24} textAnchor="middle" fontSize="15" fontFamily={F} fill={C.ink}>
        {name}
      </text>
    </g>
  );
}

/** The bottom taskbar across a screen of width w. `hl` lights one icon by name. */
export function Taskbar({ w, y, icons = ['start', 'folder', 'browser', 'calc', 'notepad'], hl = {}, running = [] }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={0} y={0} width={w} height={52} fill={C.ink} />
      {icons.map((k, i) => {
        const x = 18 + i * 62;
        const v = hl[k] ?? 0;
        return (
          <g key={k}>
            {v > 0.01 && <rect x={x - 6} y={3} width={54} height={46} rx={8} fill={C.gold} opacity={0.45 * v} />}
            <AppIcon kind={k} x={x + 4} y={8} s={36} />
            {running.includes(k) && <rect x={x + 12} y={46} width={20} height={4} rx={2} fill={C.gold} />}
          </g>
        );
      })}
      <text x={w - 20} y={32} textAnchor="end" fontSize="16" fontFamily={F} fill={C.white} opacity="0.8">
        10:24
      </text>
    </g>
  );
}

/** The screen of a computer, drawn flat and large (no monitor frame). */
export function Screen({ x = 190, y = 0, w = 900, h = 410, children, wall = true }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={`scr${x}${w}`}>
        <rect x={0} y={0} width={w} height={h} rx={16} />
      </clipPath>
      <g clipPath={`url(#scr${x}${w})`}>
        <rect x={0} y={0} width={w} height={h} fill={wall ? '#f6e7c8' : C.white} />
        {wall && <circle cx={w - 120} cy={90} r={170} fill={C.gold} opacity={0.18} />}
        {children}
      </g>
      <rect x={0} y={0} width={w} height={h} rx={16} fill="none" stroke={C.ink} strokeWidth="5" />
    </g>
  );
}

/** A browser window: tab strip, back/forward, address bar. Children draw the page (0,0 at page top-left). */
export function Browser({ x, y, w, h, url = '', tabs = ['New tab'], activeTab = 0, hl = {}, children, caret = false }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={4} y={8} width={w} height={h} rx={12} fill={C.ink} opacity={0.12} />
      <rect x={0} y={0} width={w} height={h} rx={12} fill={C.white} stroke={C.ink} strokeWidth="3" />
      <path d={`M0 12 Q0 0 12 0 L${w - 12} 0 Q${w} 0 ${w} 12 L${w} 40 L0 40 Z`} fill="#e9dfcc" />
      {tabs.map((t, i) => (
        <g key={`${t}${i}`} transform={`translate(${12 + i * 190} 6)`}>
          <path d="M0 34 L8 4 Q9 0 14 0 L166 0 Q171 0 172 4 L180 34 Z" fill={i === activeTab ? C.white : '#d8ccb6'} />
          <text x={22} y={23} fontSize="14" fontFamily={F} fill={C.ink}>
            {t.length > 18 ? `${t.slice(0, 17)}…` : t}
          </text>
          <text x={158} y={23} fontSize="14" fontFamily={F} fill={C.ink} opacity="0.6">
            ✕
          </text>
        </g>
      ))}
      <text x={24 + tabs.length * 190} y={30} fontSize="22" fontFamily={F} fill={C.ink}>
        +
      </text>
      <g transform="translate(0 40)">
        <rect x={0} y={0} width={w} height={46} fill={C.white} />
        <Ring x={10} y={8} w={30} h={30} v={hl.back ?? 0} r={15} />
        <text x={25} y={31} textAnchor="middle" fontSize="22" fontFamily={F} fill={C.ink}>
          ←
        </text>
        <text x={60} y={31} textAnchor="middle" fontSize="22" fontFamily={F} fill={C.ink} opacity="0.35">
          →
        </text>
        <Ring x={90} y={7} w={w - 110} h={32} v={hl.address ?? 0} r={16} />
        <rect x={90} y={7} width={w - 110} height={32} rx={16} fill="#f3eee4" />
        <text x={110} y={29} fontSize="17" fontFamily={F} fill={C.ink}>
          {url}
          {caret ? '|' : ''}
        </text>
        <line x1={0} y1={46} x2={w} y2={46} stroke={C.line} strokeWidth="2" />
      </g>
      <g transform="translate(0 88)">
        {hl.page > 0.01 && <rect x={6} y={4} width={w - 12} height={h - 98} rx={8} fill={C.gold} opacity={0.15 * hl.page} stroke={C.gold} strokeWidth={4 * hl.page} />}
        {children}
      </g>
    </g>
  );
}

/** A phone; children draw on its screen (0,0 at the screen's top-left, 220 × 390). */
export function Phone({ x, y, s = 1, children }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={6} y={10} width={250} height={440} rx={36} fill={C.ink} opacity={0.15} />
      <rect x={0} y={0} width={250} height={440} rx={36} fill={C.ink} />
      <rect x={15} y={30} width={220} height={390} rx={14} fill="#f7f3ea" />
      <rect x={100} y={12} width={50} height={7} rx={3.5} fill="#3a342b" />
      <g transform="translate(15 30)">{children}</g>
    </g>
  );
}

/** Simple line icons for idea cards. */
export function IdeaIcon({ kind, s = 70, color = C.ink }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    chat: <path d="M8 12 h40 a6 6 0 0 1 6 6 v20 a6 6 0 0 1 -6 6 h-22 l-12 10 v-10 h-6 a6 6 0 0 1 -6 -6 v-20 a6 6 0 0 1 6 -6z" {...p} />,
    money: (
      <>
        <rect x="16" y="4" width="28" height="52" rx="6" {...p} />
        <path d="M24 46 h12 M30 18 v16 M26 22 h7 a3 3 0 0 1 0 6 h-6 a3 3 0 0 0 0 6 h7" {...p} />
      </>
    ),
    like: <path d="M10 28 h10 v24 h-10z M20 30 l10 -20 a5 5 0 0 1 8 4 l-3 12 h14 a4 4 0 0 1 4 5 l-4 18 a4 4 0 0 1 -4 3 h-25" {...p} />,
    briefcase: <path d="M6 20 h48 v30 h-48z M22 20 v-8 h16 v8 M6 32 h48" {...p} />,
    cap: <path d="M4 22 l26 -12 l26 12 l-26 12z M14 27 v12 c0 5 32 5 32 0 v-12 M54 23 v14" {...p} />,
    school: <path d="M8 54 v-28 l22 -14 l22 14 v28z M24 54 v-14 h12 v14 M30 12 v-8 h10 v6 h-10" {...p} />,
    market: <path d="M6 22 l6 -12 h36 l6 12z M6 22 c0 6 8 6 8 0 c0 6 8 6 8 0 c0 6 8 6 8 0 c0 6 8 6 8 0 c0 6 8 6 8 0 c0 6 8 6 8 0 M10 28 v26 h40 v-26" {...p} />,
    computer: <path d="M6 8 h48 v32 h-48z M24 40 v8 M16 50 h28" {...p} />,
    mouse: <path d="M30 6 c12 0 18 8 18 22 v10 c0 12 -8 18 -18 18 c-10 0 -18 -6 -18 -18 v-10 c0 -14 6 -22 18 -22z M30 6 v18 M12 24 h36" {...p} />,
    keyboard: <path d="M4 18 h52 v26 h-52z M12 26 h4 M22 26 h4 M32 26 h4 M42 26 h4 M16 36 h28" {...p} />,
    folder: <path d="M6 14 h18 l5 6 h25 v30 h-48z" {...p} />,
    globe: <path d="M30 6 a24 24 0 1 0 0.1 0 M6 30 h48 M30 6 c10 8 10 40 0 48 c-10 -8 -10 -40 0 -48" {...p} />,
    shield: <path d="M30 4 l22 8 v16 c0 14 -10 24 -22 28 c-12 -4 -22 -14 -22 -28 v-16z M20 30 l7 7 l13 -14" {...p} />,
    mail: <path d="M6 14 h48 v32 h-48z M6 14 l24 18 l24 -18" {...p} />,
    stop: <path d="M20 6 h20 l14 14 v20 l-14 14 h-20 l-14 -14 v-20z M22 30 h16" {...p} />,
    think: <path d="M30 6 c-12 0 -20 8 -20 18 c0 8 5 12 8 15 v9 h20 v-9 c3 -3 8 -7 8 -15 c0 -10 -8 -18 -16 -18z M22 56 h16 M24 22 c2 -4 10 -4 12 0 c2 4 -6 6 -6 10" {...p} />,
    call: <path d="M14 6 l10 2 l4 12 l-7 5 c3 7 9 13 16 16 l5 -7 l12 4 l2 10 c-2 4 -6 6 -10 6 c-22 -2 -36 -16 -38 -38 c0 -4 2 -8 6 -10z" {...p} />,
    clock: <path d="M30 6 a24 24 0 1 0 0.1 0 M30 16 v14 l10 6" {...p} />,
    gift: <path d="M8 22 h44 v10 h-44z M12 32 v22 h36 v-22 M30 22 v32 M30 22 c-4 -10 -16 -12 -14 -4 c1 4 14 4 14 4 c4 -10 16 -12 14 -4 c-1 4 -14 4 -14 4" {...p} />,
    pay: <path d="M6 16 h48 v30 h-48z M6 26 h48 M14 38 h10" {...p} />,
    key: <path d="M20 22 a12 12 0 1 0 0.1 0 M30 30 h24 M46 30 v8 M52 30 v6" {...p} />,
    pencil: <path d="M40 8 l12 12 l-30 30 l-14 2 l2 -14z M34 14 l12 12" {...p} />,
    book: <path d="M30 14 c-8 -6 -18 -6 -24 -4 v38 c6 -2 16 -2 24 4 c8 -6 18 -6 24 -4 v-38 c-6 -2 -16 -2 -24 4z M30 14 v38" {...p} />,
    calc: <path d="M14 4 h32 v52 h-32z M20 10 h20 v10 h-20z M21 30 h4 M29 30 h4 M37 30 h4 M21 40 h4 M29 40 h4 M37 40 h4 M21 49 h4 M29 49 h4 M37 49 h4" {...p} />,
    user: <path d="M30 8 a10 10 0 1 0 0.1 0 M10 54 c0 -12 9 -20 20 -20 c11 0 20 8 20 20" {...p} />,
  };
  return (
    <svg width={s} height={s} viewBox="0 0 60 60">
      {paths[kind] ?? paths.globe}
    </svg>
  );
}

/** Pick an idea icon from a word or short phrase. */
export function iconFor(text) {
  const t = text.toLowerCase();
  const table = [
    [/^write/, 'pencil'],
    [/^learn/, 'book'],
    [/calculat/, 'calc'],
    [/talk|whatsapp|chat|message|sms/, 'chat'],
    [/m-?pesa|money|pay first|pay/, 'pay'],
    [/facebook|like/, 'like'],
    [/job|business|work/, 'briefcase'],
    [/scholar|cap|graduat/, 'cap'],
    [/school/, 'school'],
    [/market|shop|stall/, 'market'],
    [/computer|monitor/, 'computer'],
    [/mouse/, 'mouse'],
    [/keyboard|typ/, 'keyboard'],
    [/file|folder/, 'folder'],
    [/internet|web|online/, 'globe'],
    [/safe|safety|secur/, 'shield'],
    [/email|mail/, 'mail'],
    [/stop/, 'stop'],
    [/think/, 'think'],
    [/check|call/, 'call'],
    [/unknown|stranger/, 'user'],
    [/(rush|hurry|now|today)/, 'clock'],
    [/prize|win|gift/, 'gift'],
    [/pin|code|password/, 'key'],
    [/unknown|number|stranger/, 'user'],
  ];
  return table.find(([re]) => re.test(t))?.[1] ?? 'globe';
}
