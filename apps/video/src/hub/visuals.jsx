// The animated pictures. Each visual draws into a 1280 × 420 stage and is timed to the
// narration: `at(/word/)` gives the second the narrator says that word, so a part lights
// up exactly when it is named.
import React from 'react';
import { Img, interpolate, staticFile } from 'remotion';
import { C, clamp, ease, pulse, usePop, useT, Sun, Pointer, Monitor, MouseShape, Folder, Burst } from './kit';
import { PracticalVisual, PRACTICAL_KINDS } from './scenes';
import { ShotVisual } from './shots';
import { WebVisual } from './web';
import { GwsScene } from './gws';

const Stage = ({ children }) => (
  <svg width="1280" height="420" viewBox="0 0 1280 420" style={{ overflow: 'visible' }}>
    {children}
  </svg>
);

const cyc = (t, start, len) => (t < start ? -1 : (t - start) % len);

// ---------------------------------------------------------------- mouse
// The mouse pad, seen from above (the mouse lies on it).
function Table({ x = 60, w = 480, edgeFlash = 0 }) {
  return (
    <g>
      <rect x={x} y={0} width={w} height={400} rx={40} fill="#f1e2c6" stroke={C.line} strokeWidth="4" />
      {edgeFlash > 0 && <rect x={x + w - 30} y={0} width={30} height={400} rx={15} fill={C.amber} opacity={edgeFlash} />}
    </g>
  );
}

function MouseOnTable({ ox = 0, lift = 0, left = 0, right = 0, held = 0, children }) {
  return (
    <g>
      <ellipse cx={300 + ox + lift * 26} cy={180 + lift * 26} rx={78} ry={128} fill={C.ink} opacity={0.12 + lift * 0.05} />
      <g transform={`translate(${215 + ox - lift * 8} ${40 - lift * 22}) scale(${0.85 + lift * 0.1})`}>
        <MouseShape left={left} right={right} held={held} />
      </g>
      {children}
    </g>
  );
}

function MouseVisual({ param, D, at }) {
  const t = useT();
  const MX = 640;
  if (param === 'hold') return <HoldVisual at={at} D={D} />;

  if (param === 'point') {
    const ox = 80 * Math.sin((2 * Math.PI * t) / 3.4);
    const oy = 30 * Math.sin((2 * Math.PI * t) / 5);
    return (
      <Stage>
        <Table />
        <MouseOnTable ox={ox} />
        <Monitor x={MX} y={8}>
          <Pointer x={220 + ox * 2.4} y={120 + oy * 2.2} scale={1.6} />
        </Monitor>
      </Stage>
    );
  }

  if (param === 'click') {
    const clicks = [];
    for (let c = 1.1; c < D - 0.4; c += 1.7) clicks.push(c);
    const targets = [70, 200, 330];
    const idx = clicks.filter((c) => t >= c - 0.9).length - 1;
    const prevIdx = Math.max(0, idx - 1);
    const goal = targets[Math.max(0, idx) % 3];
    const from = targets[prevIdx % 3];
    const k = idx < 0 ? 0 : ease(t, clicks[idx] - 0.9, clicks[idx] - 0.25);
    const px = from + (goal - from) * k + 40;
    const glow = Math.max(0, ...clicks.map((c) => pulse(t, c, 0.3)));
    const selected = clicks.filter((c) => t >= c).length - 1;
    return (
      <Stage>
        <Table />
        <MouseOnTable ox={(px - 240) / 3} left={glow} />
        <Burst x={300 + (px - 240) / 3} y={20} text="click" v={glow} />
        <Monitor x={MX} y={8}>
          {targets.map((x, i) => (
            <Folder key={i} x={x} y={110} size={80} selected={selected >= 0 && selected % 3 === i ? 1 : 0} />
          ))}
          <Pointer x={px} y={150} scale={1.5} pressed={glow} />
        </Monitor>
      </Stage>
    );
  }

  if (param === 'double') {
    const c = cyc(t, 0.9, 3.4);
    const g = c < 0 ? 0 : Math.max(pulse(c, 0.5, 0.2), pulse(c, 0.75, 0.2));
    const open = c < 0 ? 0 : ease(c, 0.85, 1.35);
    const fade = c < 0 ? 1 : interpolate(c, [2.9, 3.3], [1, 0], clamp);
    return (
      <Stage>
        <Table />
        <MouseOnTable left={g} />
        <Burst x={300} y={18} text="click-click" v={g} />
        <Monitor x={MX} y={8}>
          <Folder x={190} y={100} size={100} open={open} selected={c >= 0.5 ? 1 : 0} />
          <g opacity={open * fade} transform={`translate(240 150) scale(${0.2 + open * 0.8}) translate(-200 -120)`}>
            <rect x={0} y={0} width={400} height={240} rx={10} fill={C.white} stroke={C.ink} strokeWidth="4" />
            <rect x={0} y={0} width={400} height={34} rx={10} fill={C.ink} />
            {[0, 1, 2].map((i) => (
              <Folder key={i} x={40 + i * 120} y={90} size={70} />
            ))}
          </g>
          <Pointer x={260} y={160} scale={1.5} pressed={g} />
        </Monitor>
      </Stage>
    );
  }

  if (param === 'right') {
    const c = cyc(t, 0.9, 3.4);
    const g = c < 0 ? 0 : pulse(c, 0.4, 0.3);
    const menu = c < 0 ? 0 : ease(c, 0.5, 0.8) * interpolate(c, [2.9, 3.3], [1, 0], clamp);
    const hl = c < 0 ? -1 : Math.floor(interpolate(c, [1.1, 2.6], [0, 2.99], clamp));
    return (
      <Stage>
        <Table />
        <MouseOnTable right={g} />
        <Burst x={330} y={18} text="right-click" v={g} />
        <Monitor x={MX} y={8}>
          <Folder x={140} y={90} size={90} selected={c >= 0.4 ? 1 : 0} />
          <g opacity={menu} transform={`translate(250 120) scale(1 ${0.3 + menu * 0.7})`}>
            <rect x={0} y={0} width={190} height={150} rx={10} fill={C.white} stroke={C.ink} strokeWidth="3" />
            {['Open', 'Rename', 'Delete'].map((s, i) => (
              <g key={s}>
                {hl === i && <rect x={6} y={8 + i * 46} width={178} height={40} rx={8} fill={C.gold} opacity={0.5} />}
                <text x={22} y={36 + i * 46} fontSize="24" fontFamily="Inter" fill={C.ink}>
                  {s}
                </text>
              </g>
            ))}
          </g>
          <Pointer x={238} y={110} scale={1.5} pressed={g} />
        </Monitor>
      </Stage>
    );
  }

  if (param === 'drag') {
    const c = cyc(t, 0.5, 4.4);
    const cc = c < 0 ? 0 : c;
    const toMango = ease(cc, 0, 0.7);
    const carry = ease(cc, 1.0, 2.6);
    const held = cc > 0.85 && cc < 2.8 ? 1 : 0;
    const dropped = ease(cc, 2.8, 3.2);
    const fade = interpolate(cc, [3.9, 4.3], [1, 0], clamp);
    const startX = 300, mangoX = 80, basketX = 350;
    const px = cc < 1 ? startX + (mangoX - startX) * toMango : mangoX + (basketX - mangoX) * carry;
    const py = cc < 1 ? 80 + 60 * toMango : 140 + 20 * carry;
    const mx = cc < 2.8 ? px - 10 : basketX - 10;
    const my = cc < 2.8 ? (cc < 1 ? 150 : py + 10) : 175 + dropped * 25;
    return (
      <Stage>
        <Table />
        <MouseOnTable ox={(px - 220) / 3} held={held} />
        {held > 0 && (
          <text x={300 + (px - 220) / 3} y={8} textAnchor="middle" fontSize="26" fontWeight="800" fontFamily="Inter" fill={C.ink}>
            hold…
          </text>
        )}
        <Monitor x={MX} y={8}>
          <g transform={`translate(${basketX - 60} 170)`}>
            <path d="M0 20 L140 20 L120 110 L20 110 Z" fill={C.amber} />
            {[40, 60, 80].map((y) => (
              <line key={y} x1={8 + y * 0.2} y1={y} x2={132 - y * 0.2} y2={y} stroke={C.ink} strokeWidth="3" opacity="0.35" />
            ))}
            <path d="M10 20 C30 -30 110 -30 130 20" stroke={C.amber} strokeWidth="8" fill="none" />
          </g>
          <g opacity={fade} transform={`translate(${mx} ${my}) scale(${1 - dropped * 0.25})`}>
            <ellipse cx={0} cy={0} rx={34} ry={26} fill="#f2a33a" />
            <ellipse cx={-10} cy={-8} rx={10} ry={6} fill="#fff" opacity="0.35" />
            <path d="M8 -24 C20 -44 40 -40 44 -34 C30 -30 20 -26 8 -24 Z" fill={C.green} />
          </g>
          <Pointer x={px} y={py} scale={1.5} pressed={held} />
        </Monitor>
      </Stage>
    );
  }

  if (param === 'lift') {
    const c = cyc(t, 0.4, 5.4);
    const cc = c < 0 ? 0 : c;
    let ox = 0, lift = 0, px = 120;
    if (cc < 1.4) { ox = 110 * ease(cc, 0, 1.4); px = 120 + ox * 1.9; }
    else if (cc < 3.4) {
      lift = ease(cc, 1.4, 1.9) * (1 - ease(cc, 3.0, 3.4));
      ox = 110 + (-60 - 110) * ease(cc, 1.9, 3.0);
      px = 120 + 110 * 1.9;
    } else { ox = -60 + 60 * ease(cc, 3.5, 4.6); px = 329 + (ox + 60) * 1.9; }
    const reached = ease(cc, 4.4, 4.7);
    const edge = pulse(cc, 1.4, 0.5);
    return (
      <Stage>
        <Table edgeFlash={edge} />
        <MouseOnTable ox={ox} lift={lift} />
        <text x={300} y={-6} textAnchor="middle" fontSize="26" fontWeight="700" fontFamily="Inter" fill={C.ink} opacity={lift}>
          In the air: the pointer stays still
        </text>
        <Monitor x={MX} y={8}>
          <g transform="translate(440 150)">
            <circle r={26 + reached * 8} fill={C.gold} opacity={0.3 + reached * 0.5} />
            <path d="M0 -18 L5 -5 L19 -5 L8 3 L12 17 L0 9 L-12 17 L-8 3 L-19 -5 L-5 -5 Z" fill={C.amber} />
          </g>
          <Pointer x={Math.min(px, 444)} y={150} scale={1.5} />
        </Monitor>
      </Stage>
    );
  }
  return <MouseVisual param="point" D={D} at={at} />;
}

function HoldVisual({ at, D }) {
  const tPalm = at(/rest|palm|hand/i, D * 0.1);
  const tPoint = at(/pointing/i, D * 0.35);
  const tMiddle = at(/middle/i, D * 0.6);
  const a = usePop(tPalm), b = usePop(tPoint), c = usePop(tMiddle);
  const t = useT();
  const label = (v, x1, y1, x2, y2, text) => (
    <g opacity={v}>
      <circle cx={x1} cy={y1} r={14 + 4 * Math.sin(t * 5)} fill={C.gold} opacity="0.85" />
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * v} y2={y2} stroke={C.ink} strokeWidth="4" />
      <rect x={x2} y={y2 - 32} width={text.length * 17 + 36} height={60} rx={30} fill={C.ink} transform={`translate(0 ${(1 - v) * 20})`} />
      <text x={x2 + 18} y={y2 + 8} fontSize="28" fontWeight="700" fontFamily="Inter" fill={C.white} transform={`translate(0 ${(1 - v) * 20})`}>
        {text}
      </text>
    </g>
  );
  return (
    <Stage>
      <g transform="translate(330 30) scale(1.15)">
        <MouseShape left={b * (0.5 + 0.5 * Math.sin(t * 4))} right={c * (0.5 + 0.5 * Math.sin(t * 4))} />
      </g>
      {label(b, 390, 110, 640, 70, 'Pointing finger: left button')}
      {label(c, 500, 130, 700, 190, 'Middle finger: right button')}
      {label(a, 445, 280, 680, 310, 'Palm rests on the back')}
    </Stage>
  );
}

// ---------------------------------------------------------------- computer parts
function PartsVisual({ highlight = [], at, D }) {
  const parts = [
    { key: 'monitor', label: 'Monitor', re: /monitor|screen/i },
    { key: 'system unit', label: 'System unit', re: /system/i },
    { key: 'keyboard', label: 'Keyboard', re: /keyboard/i },
    { key: 'mouse', label: 'Mouse', re: /mouse/i },
  ];
  const t = useT();
  const on = (p) => {
    const named = highlight.length ? highlight.includes(p.key) : true;
    if (!named) return 0.25;
    const when = at(p.re, highlight.length ? 0.3 : D * (0.15 + parts.indexOf(p) * 0.18));
    return interpolate(t, [when - 0.2, when + 0.3], [0.25, 1], clamp);
  };
  const v = Object.fromEntries(parts.map((p) => [p.key, on(p)]));
  const lab = (x, y, text, o) => (
    <g opacity={o} transform={`translate(${x} ${y + (1 - o) * 12})`}>
      <rect x={-text.length * 9 - 18} y={-26} width={text.length * 18 + 36} height={50} rx={25} fill={o > 0.9 ? C.gold : C.line} />
      <text textAnchor="middle" y={9} fontSize="26" fontWeight="700" fontFamily="Inter" fill={C.ink}>
        {text}
      </text>
    </g>
  );
  return (
    <Stage>
      <g opacity={v.monitor} transform={`translate(330 0) scale(${0.96 + v.monitor * 0.04})`}>
        <Monitor x={0} y={0} w={400} glow={v.monitor > 0.9 ? 1 : 0}>
          <rect x={0} y={0} width={480} height={300} fill={C.cream} />
          <g transform="translate(190 90)"><Sun size={110} /></g>
        </Monitor>
      </g>
      <g opacity={v['system unit']} transform="translate(800 40)">
        {v['system unit'] > 0.9 && <rect x={-12} y={-12} width={144} height={334} rx={22} fill={C.gold} opacity="0.35" />}
        <rect x={0} y={0} width={120} height={310} rx={14} fill={C.ink} />
        <circle cx={60} cy={60} r={14} fill={C.gold} />
        <rect x={20} y={110} width={80} height={10} rx={5} fill="#3a342b" />
        <rect x={20} y={130} width={80} height={10} rx={5} fill="#3a342b" />
      </g>
      <g opacity={v.keyboard} transform="translate(300 330)">
        {v.keyboard > 0.9 && <rect x={-10} y={-10} width={480} height={84} rx={18} fill={C.gold} opacity="0.35" />}
        <rect x={0} y={0} width={460} height={64} rx={10} fill={C.ink} />
        {Array.from({ length: 3 }).map((_, r) =>
          Array.from({ length: 14 }).map((__, k) => <rect key={`${r}-${k}`} x={12 + k * 31.5} y={8 + r * 18} width={26} height={14} rx={3} fill="#4a4338" />),
        )}
      </g>
      <g opacity={v.mouse} transform="translate(810 350) scale(0.22)">
        {v.mouse > 0.9 && <circle cx={100} cy={150} r={200} fill={C.gold} opacity="0.35" />}
        <MouseShape />
      </g>
      {lab(530, 300, 'Monitor', v.monitor > 0.9 ? 1 : highlight.length ? 0 : v.monitor)}
      {lab(990, 120, 'System unit', v['system unit'] > 0.9 ? 1 : 0)}
      {lab(200, 360, 'Keyboard', v.keyboard > 0.9 ? 1 : 0)}
      {lab(1000, 395, 'Mouse', v.mouse > 0.9 ? 1 : 0)}
    </Stage>
  );
}

// ---------------------------------------------------------------- keyboard
const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'],
];
function KeyboardVisual({ param = '', at, D }) {
  const t = useT();
  const text = `${param}`.toLowerCase();
  const plan = [];
  if (/letter/.test(text)) plan.push({ keys: ROWS.flat().filter((k) => /[A-Z]/.test(k)), re: /letter/i });
  if (/home row|middle row|f and j|a s d f/.test(text)) plan.push({ keys: ['A', 'S', 'D', 'F', 'J', 'K', 'L', ';'], re: /home|middle|row/i });
  if (/space/.test(text)) plan.push({ keys: ['Space'], re: /space/i });
  if (/enter/.test(text)) plan.push({ keys: ['Enter'], re: /enter/i });
  if (/backspace/.test(text)) plan.push({ keys: ['Backspace'], re: /backspace|delete/i });
  if (/shift/.test(text)) plan.push({ keys: ['Shift'], re: /shift|capital/i });
  if (!plan.length) plan.push({ keys: ['F', 'J'], re: /./ }); // the bumps on F and J
  const level = (key) => {
    let v = 0;
    plan.forEach((p, i) => {
      if (!p.keys.includes(key)) return;
      const when = at(p.re, D * (0.15 + i * 0.2));
      v = Math.max(v, interpolate(t, [when - 0.2, when + 0.25], [0, 1], clamp));
    });
    return v;
  };
  const key = (x, y, w, label, k = label) => {
    const v = level(k);
    return (
      <g key={`${k}-${x}`} transform={`translate(${x} ${y + v * 4})`}>
        <rect width={w} height={62} rx={10} fill={v > 0.05 ? C.gold : C.white} stroke={C.ink} strokeWidth="3" opacity={1} />
        <rect width={w} height={62} rx={10} fill={C.gold} opacity={v * 0.4} />
        <text x={w / 2} y={40} textAnchor="middle" fontSize={label.length > 2 ? 20 : 26} fontWeight="700" fontFamily="Inter" fill={C.ink}>
          {label}
        </text>
      </g>
    );
  };
  const X = 190, U = 72;
  return (
    <Stage>
      <rect x={X - 30} y={20} width={U * 12 + 90} height={U * 4 + 70} rx={26} fill={C.ink} />
      {ROWS[0].map((k, i) => key(X + 50 + i * U, 40, U - 8, k))}
      {key(X + 50 + 10 * U, 40, U * 1.5 - 8, 'Back', 'Backspace')}
      {ROWS[1].map((k, i) => key(X + 70 + i * U, 40 + U, U - 8, k))}
      {key(X + 70 + 10 * U, 40 + U, U * 1.25 - 8, 'Enter')}
      {key(X - 10, 40 + U * 2, U * 1.3 - 8, 'Shift')}
      {ROWS[2].map((k, i) => key(X + 85 + i * U, 40 + U * 2, U - 8, k))}
      {key(X + 230, 40 + U * 3, U * 6 - 8, 'Space bar', 'Space')}
    </Stage>
  );
}

// ---------------------------------------------------------------- window buttons
function WindowVisual({ at, D }) {
  const t = useT();
  const items = [
    { s: '—', re: /minimi/i, name: 'Minimise' },
    { s: '□', re: /maximi/i, name: 'Maximise' },
    { s: '✕', re: /close|\bx\b/i, name: 'Close' },
  ];
  return (
    <Stage>
      <rect x={240} y={20} width={800} height={380} rx={18} fill={C.white} stroke={C.ink} strokeWidth="4" />
      <rect x={240} y={20} width={800} height={70} rx={18} fill={C.ink} />
      {items.map((it, i) => {
        const when = at(it.re, D * (0.2 + i * 0.22));
        const v = interpolate(t, [when - 0.2, when + 0.3], [0, 1], clamp);
        const x = 790 + i * 82;
        return (
          <g key={it.name}>
            <rect x={x} y={28} width={70} height={54} rx={10} fill={i === 2 ? (v > 0.5 ? '#c0392b' : '#3a342b') : v > 0.5 ? C.gold : '#3a342b'} />
            <text x={x + 35} y={66} textAnchor="middle" fontSize="30" fontWeight="700" fill={C.white} fontFamily="Inter">
              {it.s}
            </text>
            <g opacity={v} transform={`translate(${x + 35} ${150 + (1 - v) * 20})`}>
              <rect x={-80} y={-30} width={160} height={54} rx={27} fill={C.gold} />
              <text textAnchor="middle" y={6} fontSize="24" fontWeight="700" fontFamily="Inter" fill={C.ink}>
                {it.name}
              </text>
            </g>
          </g>
        );
      })}
    </Stage>
  );
}

// ---------------------------------------------------------------- text-led visuals
function StepsVisual({ onScreen }) {
  const steps = onScreen.split(/\s*(?:→|->|\bthen\b|,)\s*/i).filter(Boolean);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, height: 420, flexWrap: 'wrap', padding: '0 60px' }}>
      {steps.map((s, i) => (
        <Step key={i} i={i} text={s} last={i === steps.length - 1} />
      ))}
    </div>
  );
}
function Step({ i, text, last }) {
  const v = usePop(0.5 + i * 0.7);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: v, transform: `translateY(${(1 - v) * 30}px)` }}>
      <div style={{ background: C.white, border: `3px solid ${C.ink}`, borderRadius: 26, padding: '22px 30px', fontFamily: 'Inter', fontSize: 34, fontWeight: 700, color: C.ink, display: 'flex', gap: 16, alignItems: 'center' }}>
        <span style={{ background: C.gold, borderRadius: 999, width: 48, height: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
        {text}
      </div>
      {!last && <span style={{ fontSize: 48, color: C.amber, fontWeight: 800 }}>→</span>}
    </div>
  );
}

function TipVisual() {
  const t = useT();
  const v = usePop(0.2);
  return (
    <Stage>
      <g transform={`translate(640 210) scale(${0.6 + v * 0.4})`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={-5} y={-170} width={10} height={36 + 10 * Math.sin(t * 4 + i)} rx={5} fill={C.gold} transform={`rotate(${i * 36 + t * 10})`} />
        ))}
        <circle r={100} fill={C.gold} />
        <path d="M-34 -10 C-34 -50 34 -50 34 -10 C34 14 16 22 14 44 L-14 44 C-16 22 -34 14 -34 -10 Z" fill={C.white} stroke={C.ink} strokeWidth="6" />
        <rect x={-16} y={50} width={32} height={14} rx={4} fill={C.ink} />
      </g>
    </Stage>
  );
}

function PracticeVisual({ param }) {
  const t = useT();
  if (param === 'typing') return <KeyboardVisual param="home row" at={() => 0.5} D={6} />;
  const balloons = [
    { x: 260, c: C.gold, d: 0 },
    { x: 470, c: C.amber, d: 0.8 },
    { x: 680, c: '#e07a5f', d: 0.3 },
    { x: 890, c: C.green, d: 1.2 },
    { x: 1060, c: C.gold, d: 0.6 },
  ];
  // Each balloon is popped once per round, and a fresh one rises in its place.
  const ROUND = 5.5;
  const popAt = (i) => 1.2 + i * 1.1;
  const yOf = (b, time) => 330 - ((time * 45 + b.d * 60) % 260);
  const nextPop = (i) => (t < popAt(i) ? popAt(i) : popAt(i) + Math.ceil((t - popAt(i)) / ROUND) * ROUND);
  const ti = balloons.map((_, i) => i).sort((p, q) => nextPop(p) - nextPop(q))[0];
  const tb = balloons[ti];
  return (
    <Stage>
      {balloons.map((b, i) => {
        const ph = t < popAt(i) ? -1 : (t - popAt(i)) % ROUND;
        const burst = ph < 0 ? 0 : pulse(ph, 0.15, 0.35);
        const hidden = ph >= 0 && ph < 1.0;
        const grow = ph >= 1.0 && ph < 1.6 ? interpolate(ph, [1.0, 1.6], [0, 1], clamp) : 1;
        return (
          <g key={i} transform={`translate(${b.x} ${yOf(b, t)})`}>
            {!hidden && (
              <g opacity={grow} transform={`scale(${0.6 + grow * 0.4})`}>
                <ellipse rx={48} ry={58} fill={b.c} />
                <ellipse cx={-16} cy={-20} rx={12} ry={16} fill="#fff" opacity="0.35" />
                <path d="M0 58 C10 80 -10 100 0 130" stroke={C.ink} strokeWidth="3" fill="none" />
              </g>
            )}
            {burst > 0 &&
              Array.from({ length: 10 }).map((_, k) => (
                <line key={k} x1={0} y1={-20 - burst * 30} x2={0} y2={-40 - burst * 50} stroke={b.c} strokeWidth="8" strokeLinecap="round" transform={`rotate(${k * 36})`} />
              ))}
          </g>
        );
      })}
      <Pointer x={tb.x - 10} y={yOf(tb, nextPop(ti) - 0.1) + 10} scale={1.6} pressed={pulse(t, nextPop(ti), 0.25)} />
    </Stage>
  );
}

function ImageVisual({ src }) {
  const t = useT();
  const z = 1 + t * 0.012;
  return (
    <div style={{ height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 700, height: 394, borderRadius: 28, overflow: 'hidden', boxShadow: '0 24px 60px rgba(23,20,15,0.22)', border: `6px solid ${C.white}` }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z}) translateX(${-t * 2}px)` }} />
      </div>
    </div>
  );
}

function TextVisual() {
  return (
    <div style={{ height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Sun size={260} />
    </div>
  );
}

export function Visual({ visual, D, at, onScreen }) {
  switch (visual.kind) {
    case 'mouse':
      return <MouseVisual param={visual.param} D={D} at={at} />;
    case 'parts':
      return <PartsVisual highlight={visual.highlight} D={D} at={at} />;
    case 'keyboard':
      return <KeyboardVisual param={`${visual.param ?? ''} ${onScreen}`} D={D} at={at} />;
    case 'window':
      return <WindowVisual D={D} at={at} />;
    case 'steps':
      return <StepsVisual onScreen={visual.text ?? onScreen} />;
    case 'tip':
      return <TipVisual />;
    case 'practice':
      return <PracticeVisual param={visual.param} />;
    case 'gws':
      return <GwsScene visual={visual} D={D} />;
    case 'image':
      return <ImageVisual src={visual.src} />;
    case 'web':
      return <WebVisual id={visual.id} D={D} at={at} />;
    case 'shot':
      return (
        <div style={{ height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 746, height: 420, borderRadius: 24, overflow: 'hidden', background: C.cream, boxShadow: '0 24px 60px rgba(23,20,15,0.22)', border: `6px solid ${C.white}` }}>
            <ShotVisual name={visual.name} focus={visual.focus ?? []} D={D} />
          </div>
        </div>
      );
    default:
      return PRACTICAL_KINDS.includes(visual.kind) ? <PracticalVisual visual={visual} D={D} at={at} onScreen={onScreen} /> : <TextVisual />;
  }
}
