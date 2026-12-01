// Practical scenes for weeks 2 to 4: the learner watches the real action happen on a drawn
// computer or phone (open a window, make a folder, save, search, spot a scam, write an email),
// each step lighting up when the narrator says it. `at(/word/, fallback)` = when that word is spoken.
import React from 'react';
import { interpolate } from 'remotion';
import { C, clamp, ease, pulse, useT, Pointer, Sun, Burst } from './kit';
import { AppIcon, Browser, Cross, F, IdeaIcon, Item, Label, Phone, RED, Ring, Screen, Taskbar, Tick, Win, iconFor, BLUE } from './ui';

const Stage = ({ children }) => (
  <svg width="1280" height="420" viewBox="0 0 1280 420" style={{ overflow: 'visible' }}>
    {children}
  </svg>
);
/** The text typed so far, `cps` characters a second from `start`. */
const typed = (text, t, start, cps = 12) => text.slice(0, Math.max(0, Math.floor((t - start) * cps)));
/** Light up when a word is said: 0 before, 1 a moment after. */
const lit = (t, when) => interpolate(t, [when - 0.15, when + 0.3], [0, 1], clamp);
/** Move a point along a list of [time, x, y] keys. */
function path(t, keys) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    const [t1, x1, y1] = keys[i];
    const [t0, x0, y0] = keys[i - 1];
    if (t <= t1) {
      const k = ease(t, t0, t1);
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    }
  }
  const last = keys.at(-1);
  return [last[1], last[2]];
}

// ================================================================ desktop (lesson 4)
const DESK_ICONS = [
  ['bin', 'Recycle Bin'],
  ['folder', 'Documents'],
  ['calc', 'Calculator'],
  ['notepad', 'Notepad'],
];
function CalcBody({ w = 260 }) {
  return (
    <g>
      <rect x={12} y={12} width={w - 24} height={50} rx={6} fill="#eef3f6" />
      <text x={w - 24} y={48} textAnchor="end" fontSize="30" fontWeight="600" fontFamily={F} fill={C.ink}>
        250 + 120
      </text>
      {Array.from({ length: 4 }).map((_, r) =>
        Array.from({ length: 4 }).map((__, c) => (
          <rect key={`${r}${c}`} x={12 + c * ((w - 24) / 4)} y={74 + r * 40} width={(w - 24) / 4 - 6} height={34} rx={5} fill={c === 3 ? C.gold : '#e9e4da'} />
        )),
      )}
    </g>
  );
}
function NoteBody({ text = 'Maize: 50 bob\nBeans: 120 bob' }) {
  return text.split('\n').map((l, i) => (
    <text key={i} x={16} y={34 + i * 26} fontSize="18" fontFamily="monospace" fill={C.ink}>
      {l}
    </text>
  ));
}

function DesktopVisual({ param, at, D }) {
  const t = useT();
  const W = 900;
  const icons = (hl = 0, dbl = -1) =>
    DESK_ICONS.map(([k, n], i) => <Item key={k} kind={k} name={n} x={30} y={20 + i * 88} s={46} sel={i === dbl ? 1 : hl} />);

  if (param === 'apps') {
    const a = lit(t, at(/calculator/i, D * 0.3));
    const b = lit(t, at(/notepad/i, D * 0.55));
    return (
      <Stage>
        {[
          ['calc', 'Calculator', 'adds up prices', a, 330],
          ['notepad', 'Notepad', 'writes notes', b, 750],
        ].map(([k, n, sub, v, x]) => (
          <g key={k} opacity={0.25 + 0.75 * v} transform={`translate(${x} ${40 - v * 10})`}>
            <rect x={-20} y={-10} width={220} height={260} rx={30} fill={C.white} stroke={v > 0.5 ? C.gold : C.line} strokeWidth="5" />
            <AppIcon kind={k} x={40} y={20} s={120} />
            <text x={90} y={190} textAnchor="middle" fontSize="30" fontWeight="700" fontFamily={F} fill={C.ink}>
              {n}
            </text>
            <text x={90} y={225} textAnchor="middle" fontSize="20" fontFamily={F} fill={C.ink} opacity="0.6">
              {sub}
            </text>
          </g>
        ))}
      </Stage>
    );
  }

  if (param === 'window' || param === 'switch') {
    // Double-click Calculator, it opens; (switch) then Notepad too, and the taskbar swaps them.
    const open1 = 1.0;
    const [px, py] =
      param === 'window'
        ? path(t, [[0, 500, 300], [0.8, 53, 215]])
        : path(t, [[0, 500, 200], [1.0, 226, 384], [2.6, 226, 384], [3.2, 288, 384], [4.6, 288, 384], [5.2, 226, 384]]);
    const click = param === 'window' ? Math.max(pulse(t, 0.95, 0.15), pulse(t, 1.15, 0.15)) : Math.max(pulse(t, 1.2, 0.2), pulse(t, 3.4, 0.2), pulse(t, 5.4, 0.2));
    const calcOpen = param === 'window' ? ease(t, open1 + 0.25, open1 + 0.7) : 1;
    // Switch: Notepad is in front, then each taskbar click brings the other app forward.
    const front = param !== 'switch' ? 'calc' : t < 1.2 ? 'notepad' : t < 3.4 ? 'calc' : t < 5.4 ? 'notepad' : 'calc';
    const calcWin = (
      <Win key="c" x={300} y={40} w={290} h={280} title="Calculator" scale={0.3 + 0.7 * calcOpen} opacity={calcOpen} active={front === 'calc' ? 1 : 0}>
        <CalcBody w={290} />
      </Win>
    );
    const noteWin =
      param === 'switch' ? (
        <Win key="n" x={480} y={70} w={340} h={220} title="Notepad" active={front === 'notepad' ? 1 : 0}>
          <NoteBody />
        </Win>
      ) : null;
    return (
      <Stage>
        <Screen w={W}>
          {icons(0, param === 'window' && t > 0.9 && t < 1.6 ? 2 : -1)}
          {front === 'calc' ? [noteWin, calcWin] : [calcWin, noteWin]}
          <Taskbar w={W} y={358} hl={param === 'switch' ? { calc: front === 'calc' ? 1 : 0, notepad: front === 'notepad' ? 1 : 0 } : {}} running={param === 'switch' ? ['calc', 'notepad'] : calcOpen > 0.5 ? ['calc'] : []} />
          <Pointer x={px} y={py} scale={1.2} pressed={click} />
        </Screen>
        <Burst x={190 + px} y={py - 30} text={param === 'window' ? 'click-click' : 'click'} v={click} />
      </Stage>
    );
  }

  // The desktop itself: icons, taskbar and Start button light up as they are named.
  const vIcons = param === 'icons' || param === 'desktop' ? lit(t, at(/icon/i, D * 0.3)) : 0;
  const vBar = lit(t, at(/taskbar/i, param === 'taskbar' ? D * 0.25 : 99));
  const vStart = lit(t, at(/start/i, param === 'taskbar' ? D * 0.55 : 99));
  const menu = vStart * (param === 'taskbar' ? 1 : 0);
  const vDesk = param === 'desktop' ? lit(t, at(/desktop|table/i, 0.6)) : 0;
  return (
    <Stage>
      <Screen w={W}>
        {vDesk > 0.01 && <rect x={0} y={0} width={W} height={358} fill={C.gold} opacity={0.12 * vDesk} />}
        {icons(vIcons)}
        <g opacity={menu} transform={`translate(10 ${358 - 230 * menu})`}>
          <rect x={0} y={0} width={300} height={230} rx={12} fill={C.white} stroke={C.ink} strokeWidth="3" />
          <text x={20} y={34} fontSize="18" fontWeight="700" fontFamily={F} fill={C.ink}>
            All apps
          </text>
          {DESK_ICONS.slice(1).concat([['browser', 'Browser']]).map(([k, n], i) => (
            <g key={k}>
              <AppIcon kind={k} x={20} y={50 + i * 44} s={32} />
              <text x={64} y={74 + i * 44} fontSize="17" fontFamily={F} fill={C.ink}>
                {n}
              </text>
            </g>
          ))}
        </g>
        {vBar > 0.01 && <rect x={0} y={352} width={W} height={58} fill={C.gold} opacity={0.35 * vBar} />}
        <Taskbar w={W} y={358} hl={{ start: vStart }} />
      </Screen>
      <Label x={190 + 210} y={150} text="Icons" v={vIcons} />
      <Label x={190 + 560} y={330} text="Taskbar" v={vBar} />
      <Label x={190 + 130} y={330} text="Start button" v={vStart * (1 - menu)} />
      <Label x={190 + 600} y={160} text="The desktop" v={vDesk} tone="ink" />
    </Stage>
  );
}

// ================================================================ files (lessons 5, 6)
function Explorer({ x = 240, y = 20, w = 800, h = 370, place = 'Documents', children, side = ['Desktop', 'Documents', 'Pictures'], sideHl = '' }) {
  return (
    <Win x={x} y={y} w={w} h={h} title={`File Explorer — ${place}`}>
      <rect x={0} y={0} width={170} height={h - 36} fill="#f6f1e6" />
      {side.map((s, i) => (
        <g key={s}>
          {s === sideHl && <rect x={6} y={14 + i * 40} width={158} height={34} rx={6} fill={C.gold} opacity="0.45" />}
          <AppIcon kind="folder" x={14} y={20 + i * 40} s={22} />
          <text x={44} y={37 + i * 40} fontSize="16" fontFamily={F} fill={C.ink}>
            {s}
          </text>
        </g>
      ))}
      <g transform="translate(170 0)">{children}</g>
    </Win>
  );
}

function FilesVisual({ param, at, D }) {
  const t = useT();
  if (param === 'types') {
    const items = [
      ['doc', 'A letter', /letter/i],
      ['photo', 'A photo', /photo/i],
      ['sheet', 'A price list', /price|list/i],
    ];
    return (
      <Stage>
        {items.map(([k, n, re], i) => {
          const v = lit(t, at(re, D * (0.25 + i * 0.2)));
          return (
            <g key={k} opacity={v} transform={`translate(${250 + i * 300} ${60 + (1 - v) * 30})`}>
              <AppIcon kind={k} x={0} y={0} s={160} />
              <text x={80} y={215} textAnchor="middle" fontSize="28" fontWeight="700" fontFamily={F} fill={C.ink}>
                {n}
              </text>
            </g>
          );
        })}
      </Stage>
    );
  }

  if (param === 'explorer') {
    const vIcon = lit(t, at(/yellow|folder|taskbar|explorer/i, D * 0.3));
    const open = ease(t, at(/open/i, D * 0.55) + 0.2, at(/open/i, D * 0.55) + 0.7);
    const [px, py] = path(t, [[0, 600, 250], [Math.max(0.6, at(/yellow|explorer/i, D * 0.4)), 98, 384]]);
    return (
      <Stage>
        <Screen w={900}>
          <Explorer x={120} y={30} w={640} h={310} place="This PC">
            <g opacity={open}>
              {['Documents', 'Pictures', 'Downloads'].map((n, i) => (
                <Item key={n} kind="folder" name={n} x={40 + i * 140} y={40} />
              ))}
            </g>
          </Explorer>
          <rect x={0} y={0} width={900} height={358} fill="#f6e7c8" opacity={1 - open} />
          <Taskbar w={900} y={358} hl={{ folder: vIcon }} />
          <Pointer x={px} y={py} scale={1.2} pressed={pulse(t, at(/open/i, D * 0.55), 0.25)} />
        </Screen>
        <Label x={190 + 98} y={330} text="File Explorer" v={vIcon * (1 - open)} />
      </Stage>
    );
  }

  if (param === 'new') {
    // Right-click empty space → New → Folder → type a name.
    const t0 = 0.6;
    const menu = ease(t, t0 + 0.3, t0 + 0.55) * (1 - ease(t, t0 + 2.6, t0 + 2.8));
    const sub = ease(t, t0 + 1.3, t0 + 1.5) * (1 - ease(t, t0 + 2.6, t0 + 2.8));
    const made = t > t0 + 2.7;
    const name = made ? typed('Market prices', t, t0 + 3.1, 9) || 'New folder' : '';
    const [px, py] = path(t, [[0, 600, 300], [t0, 520, 200], [t0 + 1.0, 560, 262], [t0 + 1.9, 730, 262], [t0 + 2.4, 730, 262]]);
    const rc = pulse(t, t0 + 0.25, 0.25);
    const lc = pulse(t, t0 + 2.5, 0.2);
    return (
      <Stage>
        <Explorer place="Documents" sideHl="Documents">
          <Item kind="doc" name="Letter" x={40} y={30} />
          <Item kind="sheet" name="Prices" x={160} y={30} />
          {made && <Item kind="folder" name={`${name}${t < t0 + 4.6 ? '|' : ''}`} x={280} y={30} sel={1} />}
          <g opacity={menu} transform="translate(360 150)">
            <rect x={0} y={0} width={180} height={150} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2.5" />
            {['View', 'Sort by', 'New  ›'].map((s, i) => (
              <g key={s}>
                {i === 2 && sub > 0.1 && <rect x={4} y={8 + i * 44} width={172} height={38} rx={6} fill={C.gold} opacity="0.5" />}
                <text x={18} y={34 + i * 44} fontSize="18" fontFamily={F} fill={C.ink}>
                  {s}
                </text>
              </g>
            ))}
          </g>
          <g opacity={sub} transform="translate(540 238)">
            <rect x={0} y={0} width={170} height={100} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2.5" />
            <rect x={4} y={6} width={162} height={40} rx={6} fill={C.gold} opacity={t > t0 + 2.0 ? 0.55 : 0} />
            <AppIcon kind="folder" x={14} y={14} s={24} />
            <text x={48} y={33} fontSize="18" fontFamily={F} fill={C.ink}>
              Folder
            </text>
            <text x={18} y={80} fontSize="18" fontFamily={F} fill={C.ink}>
              Text document
            </text>
          </g>
        </Explorer>
        <g transform="translate(240 56)">
          <Pointer x={px} y={py} scale={1.2} pressed={Math.max(rc, lc)} />
        </g>
        <Burst x={240 + 520} y={56 + 170} text="right-click" v={rc} />
      </Stage>
    );
  }

  if (param === 'move') {
    // Rename a file, then drag it into the folder.
    const tR = at(/rename/i, D * 0.15);
    const tM = at(/move|drag/i, D * 0.5);
    const newName = typed('Prices Nov', t, tR + 0.6, 10);
    const carry = ease(t, tM + 0.4, tM + 1.6);
    const inFolder = t > tM + 1.7;
    const [fx, fy] = [160 + (400 - 160) * carry, 30 + (30 - 30) * carry - Math.sin(carry * Math.PI) * 60];
    return (
      <Stage>
        <Explorer place="Documents" sideHl="Documents">
          <Item kind="folder" name="Market prices" x={400} y={30} sel={pulse(t, tM + 1.7, 0.8)} s={64} />
          {!inFolder && <Item kind="sheet" name={t > tR + 0.5 ? `${newName}${t < tR + 1.8 ? '|' : ''}` : 'Document1'} x={fx} y={fy} sel={t > tR && t < tR + 2 ? 1 : 0} />}
          <Item kind="doc" name="Letter" x={40} y={30} />
          <Pointer x={t < tM ? 190 : fx + 30} y={t < tM ? 160 : fy + 40} scale={1.2} pressed={t > tM + 0.4 && t < tM + 1.7 ? 1 : 0} />
        </Explorer>
        <Label x={640} y={360} text={t < tM ? 'Rename: right-click → Rename' : inFolder ? 'Moved into the folder ✓' : 'Drag… and drop'} v={1} tone={inFolder ? 'gold' : 'white'} />
      </Stage>
    );
  }

  if (param === 'bin') {
    const tD = at(/delete/i, D * 0.15);
    const tR = at(/restore|back/i, D * 0.55);
    const toBin = ease(t, tD + 0.3, tD + 1.2);
    const restored = ease(t, tR + 0.4, tR + 1.2);
    const inBin = t > tD + 1.2 && t < tR + 0.4;
    return (
      <Stage>
        <Explorer place={t < tR ? 'Documents' : 'Recycle Bin'} side={['Desktop', 'Documents', 'Recycle Bin']} sideHl={t < tR ? 'Documents' : 'Recycle Bin'}>
          <Item kind="doc" name="Letter" x={40} y={30} />
          {!inBin && <Item kind="sheet" name="Prices" x={160 + (480 - 160) * (toBin * (1 - restored))} y={30 + 170 * toBin * (1 - restored)} opacity={1 - 0.7 * toBin * (1 - restored)} s={56 - 20 * toBin * (1 - restored)} />}
          <AppIcon kind="bin" x={470} y={190} s={80} />
          <text x={510} y={300} textAnchor="middle" fontSize="16" fontFamily={F} fill={C.ink}>
            Recycle Bin {inBin ? '(1)' : ''}
          </text>
          {t > tR - 0.2 && t < tR + 0.5 && (
            <g transform="translate(560 170)">
              <rect width={150} height={46} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2.5" />
              <rect x={4} y={4} width={142} height={38} rx={6} fill={C.gold} opacity="0.5" />
              <text x={20} y={30} fontSize="18" fontFamily={F} fill={C.ink}>
                Restore
              </text>
            </g>
          )}
        </Explorer>
        <Label x={640} y={360} text={restored > 0.5 ? 'Restored ✓ (it came back)' : inBin ? 'In the Recycle Bin, not gone yet' : 'Delete'} v={1} tone={restored > 0.5 ? 'gold' : 'white'} />
      </Stage>
    );
  }
  return <FilesVisual param="types" at={at} D={D} />;
}

// ================================================================ saving (lesson 6)
function SaveVisual({ param, at, D }) {
  const t = useT();
  if (param === 'concept') {
    const k = ease(t, at(/save|keep/i, D * 0.3), at(/save|keep/i, D * 0.3) + 1.2);
    const glow = lit(t, at(/folder/i, D * 0.6));
    return (
      <Stage>
        <Win x={230} y={30} w={420} h={300} title="Notepad">
          <g opacity={1 - k * 0.6}>
            <NoteBody text={'My first note\nMaize: 50 bob\nBeans: 120 bob'} />
          </g>
        </Win>
        <g transform={`translate(${380 + 470 * k} ${140 - Math.sin(k * Math.PI) * 90 + 40 * k}) scale(${1 - 0.55 * k})`}>
          <AppIcon kind="doc" x={0} y={0} s={110} />
        </g>
        <g transform="translate(820 150)">
          {glow > 0.01 && <circle cx={90} cy={70} r={110} fill={C.gold} opacity={0.25 * glow} />}
          <AppIcon kind="folder" x={0} y={0} s={180} />
          <text x={90} y={200} textAnchor="middle" fontSize="26" fontWeight="700" fontFamily={F} fill={C.ink}>
            Documents
          </text>
        </g>
      </Stage>
    );
  }
  if (param === 'combo') {
    const tk = at(/ctrl|control/i, D * 0.3);
    const down = Math.max(pulse(t, tk + 0.4, 0.5), pulse(t, tk + 2.4, 0.5));
    const saved = ease(t, tk + 0.6, tk + 0.9);
    const cap = (x, label, w) => (
      <g transform={`translate(${x} ${130 + down * 10})`}>
        <rect x={0} y={10} width={w} height={130} rx={22} fill={C.ink} />
        <rect x={0} y={0} width={w} height={124} rx={22} fill={down > 0.3 ? C.gold : C.white} stroke={C.ink} strokeWidth="5" />
        <text x={w / 2} y={80} textAnchor="middle" fontSize="54" fontWeight="800" fontFamily={F} fill={C.ink}>
          {label}
        </text>
      </g>
    );
    return (
      <Stage>
        {cap(330, 'Ctrl', 220)}
        <text x={640} y={215} textAnchor="middle" fontSize="70" fontWeight="800" fontFamily={F} fill={C.amber}>
          +
        </text>
        {cap(730, 'S', 140)}
        <Label x={640} y={360} text="Saved ✓" v={saved} />
      </Stage>
    );
  }
  if (param === 'open') {
    const [px, py] = path(t, [[0, 600, 300], [1.0, 75, 60]]);
    const dbl = Math.max(pulse(t, 1.2, 0.15), pulse(t, 1.4, 0.15));
    const open = ease(t, 1.6, 2.1);
    return (
      <Stage>
        <Explorer place="Documents" sideHl="Documents">
          <Item kind="doc" name="My first note" x={40} y={30} sel={t > 1.1 ? 1 : 0} />
          <Item kind="sheet" name="Prices" x={180} y={30} />
          <Pointer x={px} y={py} scale={1.2} pressed={dbl} />
        </Explorer>
        <Win x={560} y={90} w={420} h={250} title="My first note - Notepad" scale={0.3 + 0.7 * open} opacity={open}>
          <NoteBody text={'My first note\nMaize: 50 bob\nBeans: 120 bob'} />
        </Win>
        <Burst x={240 + 170 + 75} y={56 + 30} text="click-click" v={dbl} />
      </Stage>
    );
  }
  // The Save As window, steps 1 to 4 in time with the narration.
  const s1 = lit(t, at(/file\b|menu/i, D * 0.1));
  const s2 = lit(t, at(/folder|documents/i, D * 0.35));
  const s3 = lit(t, at(/name/i, D * 0.15));
  const s4 = lit(t, at(/\bsave\b|click/i, D * 0.65));
  const step34 = param === 'dialog-2';
  const name = step34 ? typed('My first note', t, at(/name/i, D * 0.15) + 0.3, 10) : 'Untitled';
  const done = step34 ? ease(t, at(/click|save\b/i, D * 0.7) + 0.4, at(/click|save\b/i, D * 0.7) + 0.7) : 0;
  return (
    <Stage>
      <Win x={250} y={10} w={780} h={350} title="Save As">
        <rect x={0} y={0} width={200} height={314} fill="#f6f1e6" />
        {['Desktop', 'Documents', 'Pictures'].map((s, i) => (
          <g key={s}>
            {s === 'Documents' && <rect x={8} y={14 + i * 42} width={184} height={36} rx={6} fill={C.gold} opacity={0.5 * (step34 ? 1 : s2)} />}
            <AppIcon kind="folder" x={16} y={20 + i * 42} s={22} />
            <text x={46} y={38 + i * 42} fontSize="17" fontFamily={F} fill={C.ink}>
              {s}
            </text>
          </g>
        ))}
        <text x={230} y={240} fontSize="17" fontFamily={F} fill={C.ink}>
          File name:
        </text>
        <rect x={330} y={218} width={300} height={36} rx={6} fill={C.white} stroke={C.ink} strokeWidth="2" />
        <text x={342} y={242} fontSize="18" fontFamily={F} fill={C.ink}>
          {name}
          {step34 && done < 0.5 ? '|' : ''}
        </text>
        <rect x={650} y={264} width={110} height={38} rx={8} fill={C.gold} />
        <text x={705} y={289} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily={F} fill={C.ink}>
          Save
        </text>
        {!step34 && <Ring x={8} y={56} w={184} h={36} v={s2} />}
        {step34 && <Ring x={330} y={218} w={300} h={36} v={s3} />}
        {step34 && <Ring x={650} y={264} w={110} h={38} v={s4} />}
      </Win>
      {!step34 && <Label x={180} y={60} text="1. File → Save" v={s1} tone="ink" anchor="middle" />}
      {!step34 && <Label x={150} y={130} text="2. Choose the folder" v={s2} anchor="middle" />}
      {step34 && <Label x={1120} y={265} text="3. Type a name" v={s3} />}
      {step34 && <Label x={1120} y={325} text="4. Click Save" v={s4} />}
      <Label x={640} y={395} text="Saved in Documents ✓" v={done} tone="ink" />
    </Stage>
  );
}

// ================================================================ internet (lesson 7)
function NetworkVisual({ param, at, D }) {
  const t = useT();
  if (param === 'chain') {
    const nodes = [
      ['Phone', /phone/i, 200],
      ['Tower', /tower/i, 470],
      ['Cable under the sea', /cable|sea/i, 760],
      ['Satellite', /satellite/i, 1060],
    ];
    const times = nodes.map(([, re], i) => at(re, D * (0.15 + i * 0.2)));
    return (
      <Stage>
        <path d="M200 220 L1060 220" stroke={C.line} strokeWidth="8" strokeDasharray="4 14" strokeLinecap="round" />
        {nodes.map(([n, , x], i) => {
          const v = lit(t, times[i]);
          return (
            <g key={n} transform={`translate(${x} 220)`}>
              <circle r={78} fill={v > 0.5 ? C.gold : C.white} stroke={C.ink} strokeWidth="5" opacity={0.35 + 0.65 * v} />
              <g transform="translate(-38 -40)" opacity={0.4 + 0.6 * v}>
                {i === 0 && <IdeaIconSvg kind="money" />}
                {i === 1 && <path d="M38 6 L18 76 M38 6 L58 76 M24 52 H52 M28 34 H48 M38 6 V0" stroke={C.ink} strokeWidth="5" fill="none" />}
                {i === 2 && <path d="M0 40 C12 28 24 52 38 40 C52 28 64 52 76 40 M0 58 C12 46 24 70 38 58 C52 46 64 70 76 58" stroke={BLUE} strokeWidth="5" fill="none" />}
                {i === 3 && <path d="M28 28 h20 v20 h-20z M4 22 h20 v32 h-20z M52 22 h20 v32 h-20z M38 48 v20" stroke={C.ink} strokeWidth="5" fill="none" />}
              </g>
              <text y={118} textAnchor="middle" fontSize="24" fontWeight="700" fontFamily={F} fill={C.ink} opacity={0.4 + 0.6 * v}>
                {n}
              </text>
            </g>
          );
        })}
        {(() => {
          const k = interpolate(t, [times[0], times[3] + 0.4], [0, 1], clamp);
          return <circle cx={200 + 860 * k} cy={220} r={14} fill={C.amber} opacity={k > 0 && k < 1 ? 1 : 0} />;
        })()}
      </Stage>
    );
  }
  if (param === 'website') {
    const url = typed('juainstitute.tech', t, at(/address/i, D * 0.3) + 0.2, 10);
    const v = lit(t, at(/house|address/i, D * 0.3));
    return (
      <Stage>
        <g transform="translate(170 60)" opacity={0.4 + 0.6 * v}>
          <path d="M0 120 L120 20 L240 120 V300 H0 Z" fill={C.white} stroke={C.ink} strokeWidth="5" />
          <rect x={95} y={200} width={50} height={100} fill={C.amber} />
          <rect x={40} y={140} width={160} height={44} rx={8} fill={C.gold} />
          <text x={120} y={170} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily={F} fill={C.ink}>
            Plot 12, Ogwedhi
          </text>
        </g>
        <text x={540} y={230} textAnchor="middle" fontSize="70" fontFamily={F} fill={C.amber}>
          =
        </text>
        <Browser x={640} y={70} w={520} h={300} url={url} caret={url.length < 17} tabs={['Jua Institute']} hl={{ address: lit(t, at(/address/i, D * 0.3)) }}>
          <rect x={0} y={0} width={520} height={60} fill={C.ink} opacity={url.length >= 17 ? 1 : 0} />
          <text x={24} y={40} fontSize="24" fontWeight="700" fontFamily="Fraunces" fill={C.gold} opacity={url.length >= 17 ? 1 : 0}>
            Jua Institute
          </text>
        </Browser>
      </Stage>
    );
  }
  // The connected village: homes, school, market, hub and phones joined by gold lines.
  const places = [
    ['Home', 200, 110, 'user'],
    ['School', 420, 300, 'school'],
    ['Market', 860, 300, 'market'],
    ['Jua hub', 1080, 110, 'computer'],
    ['Phone', 640, 90, 'chat'],
  ];
  const draw = lit(t, at(/join|connect|line|net/i, D * 0.25));
  return (
    <Stage>
      {places.map(([n, x, y], i) =>
        places.slice(i + 1).map(([m, x2, y2]) => (
          <g key={`${n}${m}`}>
            <line x1={x} y1={y} x2={x + (x2 - x) * draw} y2={y + (y2 - y) * draw} stroke={C.gold} strokeWidth="5" opacity="0.8" />
            {draw > 0.95 && (
              <circle cx={x + (x2 - x) * (((t * 0.4 + i * 0.17) % 1))} cy={y + (y2 - y) * (((t * 0.4 + i * 0.17) % 1))} r={7} fill={C.amber} />
            )}
          </g>
        )),
      )}
      {places.map(([n, x, y, icon], i) => {
        const v = usePopValue(t, 0.2 + i * 0.25);
        return (
          <g key={n} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * v})`} opacity={v}>
            <circle r={58} fill={C.white} stroke={C.ink} strokeWidth="4" />
            <foreignObject x={-30} y={-34} width={60} height={60}>
              <IdeaIcon kind={icon} s={60} />
            </foreignObject>
            <text y={86} textAnchor="middle" fontSize="22" fontWeight="700" fontFamily={F} fill={C.ink}>
              {n}
            </text>
          </g>
        );
      })}
    </Stage>
  );
}
const usePopValue = (t, d) => interpolate(t, [d, d + 0.4], [0, 1], clamp);
function IdeaIconSvg({ kind }) {
  return (
    <foreignObject x={0} y={0} width={76} height={76}>
      <IdeaIcon kind={kind} s={76} />
    </foreignObject>
  );
}

// ================================================================ browser (lessons 7, 8)
const RESULTS = [
  { ad: true, title: 'Win KSh 50,000 today! Enter your PIN', url: 'quick-cash.win' },
  { title: 'Maize prices in Kisumu this week', url: 'kilimo.go.ke' },
  { title: 'Market prices: maize, beans, rice', url: 'nation.africa' },
  { title: 'Maize - Wikipedia', url: 'wikipedia.org' },
];
function ResultsList({ hlList = 0, hlUrl = 0, hlAd = 0 }) {
  return RESULTS.map((r, i) => (
    <g key={r.url} transform={`translate(40 ${60 + i * 62})`}>
      {r.ad && hlAd > 0.01 && <rect x={-12} y={-8} width={680} height={58} rx={8} fill={RED} opacity={0.12 * hlAd} stroke={RED} strokeWidth={3 * hlAd} />}
      {r.ad && (
        <g>
          <rect x={0} y={0} width={86} height={22} rx={5} fill={RED} opacity={0.15 + 0.85 * hlAd} />
          <text x={43} y={16} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily={F} fill={hlAd > 0.5 ? C.white : RED}>
            Sponsored
          </text>
        </g>
      )}
      <text x={r.ad ? 96 : 0} y={16} fontSize="15" fontFamily={F} fill={C.ink} opacity="0.7">
        {r.url}
      </text>
      {hlUrl > 0.01 && <rect x={(r.ad ? 96 : 0) - 4} y={0} width={r.url.length * 8.4 + 8} height={22} rx={4} fill="none" stroke={C.gold} strokeWidth={3} opacity={hlUrl} />}
      <text x={0} y={42} fontSize="19" fontWeight="600" fontFamily={F} fill={BLUE}>
        {r.title}
      </text>
      {hlList > 0.01 && !r.ad && <rect x={-12} y={-8} width={680} height={58} rx={8} fill={C.gold} opacity={0.15 * hlList} />}
    </g>
  ));
}
function BrowserVisual({ param, at, D }) {
  const t = useT();
  const X = 240, Y = 6, W = 800, H = 400;
  if (param === 'parts') {
    const a = lit(t, at(/address/i, D * 0.25));
    const b = lit(t, at(/back/i, D * 0.45));
    const p = lit(t, at(/page|area|below/i, D * 0.7));
    return (
      <Stage>
        <Browser x={X} y={Y} w={W} h={H} url="juainstitute.tech" tabs={['Jua Institute']} hl={{ address: a, back: b, page: p }}>
          <JuaPage w={W} />
        </Browser>
        <Label x={X + 460} y={Y + 128} text="Address bar" v={a} tone="ink" />
        <Label x={X - 10} y={Y + 128} text="Back" v={b} tone="ink" anchor="end" />
        <Label x={X + 400} y={Y + 300} text="The page" v={p} tone="ink" />
      </Stage>
    );
  }
  if (param === 'open') {
    const url = typed('juainstitute.tech', t, 0.8, 9);
    const loaded = t > 0.8 + 17 / 9 + 0.3;
    return (
      <Stage>
        <Browser x={X} y={Y} w={W} h={H} url={url} caret={!loaded} tabs={[loaded ? 'Jua Institute' : 'New tab']} hl={{ address: loaded ? 0 : 1 }}>
          {loaded ? <JuaPage w={W} /> : null}
        </Browser>
        <Label x={X + W / 2} y={Y + 360} text="Type the address, press Enter" v={loaded ? 0 : 1} />
      </Stage>
    );
  }
  if (param === 'link') {
    const tl = at(/link/i, D * 0.25);
    const [px, py] = path(t, [[0, 600, 330], [tl + 0.4, 215, 215]]);
    const onLink = t > tl + 0.3;
    const click = pulse(t, tl + 1.3, 0.2);
    const next = t > tl + 1.45;
    return (
      <Stage>
        <Browser x={X} y={Y} w={W} h={H} url={next ? 'juainstitute.tech/hubs' : 'juainstitute.tech'} tabs={['Jua Institute']}>
          {next ? (
            <g>
              <text x={40} y={60} fontSize="30" fontWeight="700" fontFamily="Fraunces" fill={C.ink}>
                Our hubs
              </text>
              <text x={40} y={100} fontSize="18" fontFamily={F} fill={C.ink} opacity="0.7">
                The first Jua hub is in Ogwedhi village.
              </text>
            </g>
          ) : (
            <g>
              <text x={40} y={60} fontSize="30" fontWeight="700" fontFamily="Fraunces" fill={C.ink}>
                Learning that reaches every village
              </text>
              <text x={40} y={130} fontSize="22" fontFamily={F} fill={BLUE} textDecoration="underline">
                See our hubs
              </text>
              <line x1={40} y1={134} x2={170} y2={134} stroke={BLUE} strokeWidth="2" />
            </g>
          )}
          {!next && (onLink ? <Hand x={px - 240 + 0} y={py - 94} pressed={click} /> : <Pointer x={px - 240} y={py - 94} scale={1.2} />)}
        </Browser>
        <Label x={X + W + 10} y={Y + 250} text="The pointer becomes a hand" v={onLink && !next ? 1 : 0} anchor="end" tone="ink" />
      </Stage>
    );
  }
  if (param === 'search' || param === 'results' || param === 'address-check' || param === 'sponsored') {
    const query = param === 'search' ? typed('maize price Kisumu', t, 0.8, 9) : 'maize price Kisumu';
    const showRes = param !== 'search' || t > 0.8 + 18 / 9 + 0.4;
    const box = param === 'search' ? lit(t, at(/search|box/i, 0.5)) : 0;
    return (
      <Stage>
        <Browser x={X} y={Y} w={W} h={H} url="google.com" tabs={['Search']}>
          <rect x={40} y={14} width={500} height={34} rx={17} fill={C.white} stroke={C.ink} strokeWidth="2" />
          <text x={60} y={37} fontSize="17" fontFamily={F} fill={C.ink}>
            {query}
            {param === 'search' && !showRes ? '|' : ''}
          </text>
          <Ring x={40} y={14} w={500} h={34} v={box} r={17} />
          {showRes && (
            <ResultsList
              hlList={param === 'results' ? lit(t, at(/result|link/i, D * 0.3)) : 0}
              hlUrl={param === 'address-check' ? lit(t, at(/address/i, D * 0.3)) : 0}
              hlAd={param === 'sponsored' ? lit(t, at(/sponsored|advert/i, D * 0.3)) : 0}
            />
          )}
        </Browser>
        {param === 'sponsored' && <Label x={X + W + 6} y={Y + 150} text="Sponsored = an advert" v={lit(t, at(/advert/i, D * 0.4))} tone="red" anchor="end" />}
      </Stage>
    );
  }
  if (param === 'scam-page') {
    const warn = lit(t, at(/pin|quick|money/i, D * 0.35));
    const tClose = Math.max(at(/close/i, D * 0.75), D * 0.65);
    const [px, py] = path(t, [[0, 500, 300], [tClose - 0.6, 500, 300], [tClose, 230, 32]]);
    const closed = t > tClose + 0.35;
    return (
      <Stage>
        {!closed && (
          <Browser x={X} y={Y} w={W} h={H} url="free-prize-ke.click" tabs={['YOU WON!!!']}>
            <rect x={0} y={0} width={W} height={300} fill="#fff3d6" />
            <text x={W / 2} y={70} textAnchor="middle" fontSize="40" fontWeight="800" fontFamily={F} fill={RED}>
              CONGRATULATIONS! You won KSh 50,000
            </text>
            <text x={W / 2} y={120} textAnchor="middle" fontSize="22" fontFamily={F} fill={C.ink}>
              Enter your M-Pesa PIN to receive it. Only 5 minutes left!
            </text>
            <rect x={W / 2 - 140} y={150} width={280} height={44} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2" />
            <text x={W / 2 - 124} y={179} fontSize="20" fontFamily={F} fill={C.ink} opacity="0.5">
              M-Pesa PIN
            </text>
            <g transform={`translate(${W / 2} 250) scale(${0.5 + 0.5 * warn})`} opacity={warn}>
              <path d="M0 -60 L66 50 H-66 Z" fill={C.gold} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
              <text y={36} textAnchor="middle" fontSize="60" fontWeight="900" fontFamily={F} fill={C.ink}>
                !
              </text>
            </g>
            <Pointer x={px - 240} y={py - 94} scale={1.2} pressed={pulse(t, tClose + 0.2, 0.2)} />
          </Browser>
        )}
        {closed && <Label x={640} y={210} text="Closed. Never type your PIN on a website." v={1} tone="ink" size={28} />}
      </Stage>
    );
  }
  if (param === 'tabs') {
    const tPlus = at(/plus|new/i, D * 0.3);
    const tX = at(/\bx\b|close/i, D * 0.65);
    const tabs = ['Jua Institute', 'Maize prices', ...(t > tPlus + 0.3 ? ['New tab'] : [])].filter((_, i) => !(t > tX + 0.3 && i === 1));
    const plusX = 24 + (t > tPlus + 0.3 ? 3 : 2) * 190;
    return (
      <Stage>
        <Browser x={X} y={Y} w={W} h={H} url={t > tPlus + 0.3 ? '' : 'juainstitute.tech'} tabs={tabs} activeTab={tabs.length - 1}>
          <text x={40} y={70} fontSize="22" fontFamily={F} fill={C.ink} opacity="0.6">
            {tabs.length} pages open, one tab each
          </text>
        </Browser>
        <Ring x={X + 400} y={Y + 8} w={30} h={30} v={pulse(t, tPlus, 1.0)} r={15} />
        <Ring x={X + 12 + 190 + 150} y={Y + 8} w={30} h={30} v={t < tX + 0.3 ? pulse(t, tX, 1.0) : 0} r={15} />
        <Label x={X + plusX} y={Y + 110} text={t < tX ? '+ opens a new tab' : '✕ closes a tab'} v={t > tPlus - 0.2 ? 1 : 0} tone="ink" />
      </Stage>
    );
  }
  return <BrowserVisual param="open" at={at} D={D} />;
}
function JuaPage({ w }) {
  return (
    <g>
      <rect x={0} y={0} width={w} height={70} fill={C.ink} />
      <text x={30} y={45} fontSize="26" fontWeight="700" fontFamily="Fraunces" fill={C.gold}>
        Jua Institute
      </text>
      <text x={30} y={130} fontSize="30" fontWeight="700" fontFamily="Fraunces" fill={C.ink}>
        Learning that reaches every village
      </text>
      <rect x={30} y={170} width={180} height={44} rx={22} fill={C.gold} />
      <text x={120} y={198} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily={F} fill={C.ink}>
        Start learning
      </text>
    </g>
  );
}
function Hand({ x, y, pressed = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${1.3 * (1 - pressed * 0.1)})`}>
      <path d="M8 18 V4 a4 4 0 0 1 8 0 V16 V12 a4 4 0 0 1 8 0 V18 V14 a4 4 0 0 1 8 0 V20 a4 4 0 0 1 8 0 V32 C40 42 34 48 24 48 C14 48 8 42 4 34 L0 26 a4 4 0 0 1 7 -4 Z" fill={C.white} stroke={C.ink} strokeWidth="2.6" strokeLinejoin="round" />
    </g>
  );
}

// ================================================================ phone and safety (lesson 9)
function PhoneVisual({ param, at, D }) {
  const t = useT();
  if (param === 'practice') {
    const tap = pulse(t, 2.4, 0.3);
    const answered = t > 2.5;
    return (
      <Stage>
        <Phone x={515} y={-20} s={0.98}>
          <SmsHeader from="+254 7XX XXX 091" />
          <Bubble y={70} text={'Congratulations! You have won a laptop. Send KSh 500 to claim it today.'} />
          <g transform="translate(16 300)">
            <rect x={0} y={0} width={90} height={44} rx={22} fill={answered ? RED : C.white} stroke={RED} strokeWidth="3" />
            <text x={45} y={29} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily={F} fill={answered ? C.white : RED}>
              Scam
            </text>
            <rect x={110} y={0} width={90} height={44} rx={22} fill={C.white} stroke={C.green} strokeWidth="3" />
            <text x={155} y={29} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily={F} fill={C.green}>
              Safe
            </text>
          </g>
          <Pointer x={70} y={345 - (1 - Math.min(1, t / 2)) * 80} scale={1} pressed={tap} />
        </Phone>
        <Label x={1010} y={200} text="Right! A prize that costs money is a scam." v={answered ? 1 : 0} tone="ink" />
      </Stage>
    );
  }
  // The "sent you money by mistake" SMS, its trick lit up, then the real balance.
  const tTrick = at(/back/i, D * 0.35);
  const tBal = at(/balance|m-?pesa/i, D * 0.6);
  const trick = lit(t, tTrick);
  const bal = lit(t, tBal);
  const bubbleIn = interpolate(t, [0.3, 0.8], [0, 1], clamp);
  return (
    <Stage>
      <Phone x={300} y={-20} s={0.98}>
        <SmsHeader from="+254 7XX XXX 418" />
        <g opacity={bubbleIn} transform={`translate(0 ${(1 - bubbleIn) * 20})`}>
          <Bubble y={70} text={'Hello, I have sent you KSh 2,000 by mistake. Please send it back now.'} highlight={trick} />
        </g>
      </Phone>
      <Label x={330} y={420} text="Unknown number" v={lit(t, at(/unknown|number/i, 99))} tone="red" />
      <g opacity={bal} transform={`translate(720 ${110 + (1 - bal) * 20})`}>
        <rect x={0} y={0} width={420} height={190} rx={24} fill={C.white} stroke={C.ink} strokeWidth="4" />
        <rect x={0} y={0} width={420} height={54} rx={24} fill={C.green} />
        <rect x={0} y={30} width={420} height={24} fill={C.green} />
        <text x={24} y={36} fontSize="22" fontWeight="700" fontFamily={F} fill={C.white}>
          Check your real balance
        </text>
        <text x={24} y={106} fontSize="22" fontFamily={F} fill={C.ink}>
          M-Pesa balance: KSh 350
        </text>
        <text x={24} y={150} fontSize="20" fontWeight="700" fontFamily={F} fill={RED}>
          No KSh 2,000 came in. It is a trick.
        </text>
      </g>
    </Stage>
  );
}
function SmsHeader({ from }) {
  return (
    <g>
      <rect x={0} y={0} width={220} height={50} fill={C.white} />
      <text x={110} y={31} textAnchor="middle" fontSize="15" fontWeight="700" fontFamily={F} fill={C.ink}>
        {from}
      </text>
      <line x1={0} y1={50} x2={220} y2={50} stroke={C.line} strokeWidth="2" />
    </g>
  );
}
/** An SMS bubble; wraps text to the phone width. `highlight` lights "send it back". */
function Bubble({ y, text, highlight = 0 }) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 21) {
      lines.push(cur.trim());
      cur = w;
    } else cur += ` ${w}`;
  }
  lines.push(cur.trim());
  return (
    <g transform={`translate(12 ${y})`}>
      <rect x={0} y={0} width={196} height={lines.length * 26 + 22} rx={16} fill="#e6e1d6" />
      {lines.map((l, i) => {
        const hot = /send|back/i.test(l) && highlight > 0.01;
        return (
          <g key={i}>
            {hot && <rect x={8} y={8 + i * 26} width={l.length * 8.6} height={24} rx={4} fill={C.gold} opacity={0.75 * highlight} />}
            <text x={12} y={27 + i * 26} fontSize="16" fontFamily={F} fill={C.ink}>
              {l}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Idea cards: each appears when the narrator says it (danger signs, apps, review topics). */
function CardsVisual({ items, tone = 'white', at, D }) {
  const t = useT();
  const n = items.length;
  const w = Math.min(230, 1180 / n - 16);
  const x0 = 640 - (n * (w + 16) - 16) / 2;
  return (
    <Stage>
      {items.map((it, i) => {
        const word = it.split(/\s+/).find((x) => x.length > 2) ?? it;
        const re = new RegExp(word.replace(/[^a-z0-9]/gi, '').slice(0, 6), 'i');
        const v = lit(t, at(re, D * (0.12 + (i * 0.7) / n)));
        const warn = tone === 'warn';
        return (
          <g key={it} opacity={0.15 + 0.85 * v} transform={`translate(${x0 + i * (w + 16)} ${70 + (1 - v) * 24})`}>
            <rect x={0} y={0} width={w} height={250} rx={26} fill={warn ? (v > 0.5 ? C.gold : C.white) : C.white} stroke={v > 0.5 ? (warn ? C.ink : C.gold) : C.line} strokeWidth="5" />
            <foreignObject x={w / 2 - 40} y={34} width={80} height={80}>
              <IdeaIcon kind={iconFor(it)} s={80} />
            </foreignObject>
            {warn && (
              <g transform={`translate(${w - 34} 30)`}>
                <path d="M0 -16 L16 12 H-16 Z" fill={C.amber} />
                <text y={9} textAnchor="middle" fontSize="16" fontWeight="900" fontFamily={F} fill={C.white}>
                  !
                </text>
              </g>
            )}
            <foreignObject x={10} y={136} width={w - 20} height={100}>
              <div style={{ fontFamily: F, fontSize: n > 5 ? 22 : 26, fontWeight: 700, color: C.ink, textAlign: 'center', lineHeight: 1.15 }}>{it}</div>
            </foreignObject>
          </g>
        );
      })}
    </Stage>
  );
}

function LockVisual({ at, D }) {
  const t = useT();
  const shut = ease(t, 0.6, 1.1);
  const items = ['PIN', 'Password', 'Codes'];
  return (
    <Stage>
      <g transform="translate(330 40)">
        <path d={`M40 ${120 - 30 * (1 - shut)} V70 a70 70 0 0 1 140 0 V120`} transform={`translate(0 ${-30 * (1 - shut)})`} stroke={C.ink} strokeWidth="22" fill="none" strokeLinecap="round" />
        <rect x={0} y={110} width={220} height={190} rx={28} fill={C.gold} stroke={C.ink} strokeWidth="6" />
        <circle cx={110} cy={185} r={20} fill={C.ink} />
        <rect x={102} y={190} width={16} height={50} rx={6} fill={C.ink} />
        <Tick x={210} y={290} s={1.8} v={shut} />
      </g>
      {items.map((s, i) => {
        const v = lit(t, at(new RegExp(s.slice(0, 4), 'i'), D * (0.3 + i * 0.15)));
        return (
          <g key={s} opacity={v} transform={`translate(720 ${90 + i * 90})`}>
            <rect x={0} y={0} width={360} height={64} rx={32} fill={C.white} stroke={C.ink} strokeWidth="3" />
            <text x={30} y={42} fontSize="28" fontWeight="700" fontFamily={F} fill={C.ink}>
              {s}
            </text>
            <text x={160} y={42} fontSize="22" fontFamily={F} fill={RED} fontWeight="700">
              never share
            </text>
          </g>
        );
      })}
    </Stage>
  );
}

function PasswordVisual({ at, D }) {
  const t = useT();
  const tries = [
    { text: 'achieng', from: 0.5, to: 2.3, strength: 0.15, label: 'Weak: your name' },
    { text: 'MyGoatEats3Mangoes!', from: 2.6, to: 99, strength: 1, label: 'Strong: long and easy to remember' },
  ];
  const cur = tries.find((x) => t < x.to) ?? tries.at(-1);
  const shown = typed(cur.text, t, cur.from, 9);
  const full = shown.length === cur.text.length;
  const meter = full ? cur.strength : (shown.length / cur.text.length) * cur.strength;
  const col = meter < 0.4 ? RED : meter < 0.8 ? C.amber : C.green;
  return (
    <Stage>
      <g transform="translate(290 60)">
        <text x={0} y={0} fontSize="24" fontWeight="700" fontFamily={F} fill={C.ink}>
          Password
        </text>
        <rect x={0} y={20} width={700} height={72} rx={14} fill={C.white} stroke={C.ink} strokeWidth="4" />
        <text x={24} y={68} fontSize="34" fontFamily="monospace" fill={C.ink}>
          {shown}
          {full ? '' : '|'}
        </text>
        <rect x={0} y={118} width={700} height={22} rx={11} fill={C.line} />
        <rect x={0} y={118} width={700 * meter} height={22} rx={11} fill={col} />
        <Label x={350} y={210} text={cur.label} v={full ? 1 : 0} tone={cur.strength < 0.5 ? 'red' : 'ink'} />
      </g>
    </Stage>
  );
}

/** Good vs not good: crossed-out examples on the left, ticked ones on the right. */
function DoDontVisual({ bad = [], good = [], at, D }) {
  const t = useT();
  // The wrong way first, then the right way.
  const tBad = Math.min(at(/never|not|bad|wrong|long/i, D * 0.2), D * 0.3);
  const tGood = Math.max(Math.min(at(/good|use|instead|clear|like|serious/i, D * 0.55), D * 0.6), tBad + 1);
  const row = (s, i, ok, when) => {
    const v = lit(t, when + i * 0.4);
    return (
      <g key={s} opacity={v} transform={`translate(0 ${i * 92 + (1 - v) * 16})`}>
        <rect x={0} y={0} width={500} height={72} rx={18} fill={C.white} stroke={ok ? C.green : C.line} strokeWidth="4" />
        <foreignObject x={20} y={8} width={410} height={58}>
          <div style={{ fontFamily: F, fontSize: s.length > 30 ? 20 : 28, fontWeight: 700, color: ok ? C.ink : '#8a8172', height: 58, display: 'flex', alignItems: 'center', textDecoration: ok ? 'none' : 'line-through', textDecorationColor: RED, textDecorationThickness: 4 }}>{s}</div>
        </foreignObject>
        {ok ? <Tick x={462} y={36} s={1.1} v={v} /> : <Cross x={462} y={36} s={1.1} v={v} />}
      </g>
    );
  };
  return (
    <Stage>
      <g transform="translate(90 40)">{bad.map((s, i) => row(s, i, false, tBad))}</g>
      <g transform="translate(690 40)">{good.map((s, i) => row(s, i, true, tGood))}</g>
    </Stage>
  );
}

// ================================================================ email (lessons 10, 11, 12)
const OUMA = {
  to: 'ouma.buyer@example.com',
  subject: 'Avocados for sale',
  greeting: 'Dear Mr. Ouma,',
  message: 'I have 200 avocados for sale at KSh 15 each. I can deliver on Friday.',
  signoff: 'Kind regards,\nAchieng Otieno',
};
function Compose({ x = 260, y = 6, w = 760, h = 400, parts, hl = {}, caret = '' }) {
  const field = (label, value, yy, key) => (
    <g>
      <text x={20} y={yy} fontSize="17" fontFamily={F} fill={C.ink} opacity="0.6">
        {label}
      </text>
      <text x={110} y={yy} fontSize="18" fontFamily={F} fill={C.ink}>
        {value}
        {caret === key ? '|' : ''}
      </text>
      <line x1={14} y1={yy + 14} x2={w - 14} y2={yy + 14} stroke={C.line} strokeWidth="2" />
      <Ring x={14} y={yy - 22} w={w - 28} h={34} v={hl[key] ?? 0} r={8} />
    </g>
  );
  const body = [parts.greeting, '', parts.message, '', parts.signoff].join('\n');
  return (
    <Win x={x} y={y} w={w} h={h} title="New message" buttons={false}>
      {field('To', parts.to, 34, 'to')}
      {field('Subject', parts.subject, 82, 'subject')}
      <foreignObject x={20} y={110} width={w - 40} height={h - 200}>
        <div style={{ fontFamily: F, fontSize: 19, color: C.ink, whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
          {body}
          {caret === 'body' ? '|' : ''}
        </div>
      </foreignObject>
      {['greeting', 'message', 'signoff'].map((k, i) => (
        <Ring key={k} x={14} y={[110, 158, 246][i]} w={w - 28} h={[30, 58, 60][i]} v={hl[k] ?? 0} r={8} />
      ))}
      <g transform={`translate(20 ${h - 84})`}>
        <rect x={0} y={0} width={110} height={42} rx={21} fill={BLUE} />
        <text x={55} y={28} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily={F} fill={C.white}>
          Send
        </text>
        <Ring x={0} y={0} w={110} h={42} v={hl.send ?? 0} r={21} />
        <text x={150} y={30} fontSize="26" fontFamily={F} fill={C.ink}>
          📎
        </text>
        <Ring x={140} y={0} w={40} h={42} v={hl.attach ?? 0} r={10} />
      </g>
    </Win>
  );
}

function EmailVisual({ param, at, D }) {
  const t = useT();
  if (param === 'fly') {
    const go = ease(t, at(/envelope|send|fl/i, D * 0.4), at(/envelope|send|fl/i, D * 0.4) + 1.4);
    const fold = ease(t, 0.5, 1.2);
    return (
      <Stage>
        <g transform="translate(90 90)">
          <rect width={260} height={180} rx={14} fill={C.ink} />
          <rect x={14} y={14} width={232} height={140} rx={6} fill={C.cream} />
        </g>
        <g transform="translate(930 90)">
          <rect width={260} height={180} rx={14} fill={C.ink} />
          <rect x={14} y={14} width={232} height={140} rx={6} fill={C.cream} />
        </g>
        <g transform={`translate(${170 + 780 * go} ${120 - Math.sin(go * Math.PI) * 110})`}>
          {fold < 1 ? (
            <g opacity={1 - fold}>
              <rect width={100} height={120} rx={6} fill={C.white} stroke={C.ink} strokeWidth="3" />
              {[30, 50, 70, 90].map((yy) => <line key={yy} x1={14} y1={yy} x2={86} y2={yy} stroke={C.ink} strokeWidth="2" opacity="0.4" />)}
            </g>
          ) : null}
          <g opacity={fold} transform="translate(-10 30)">
            <rect width={120} height={80} rx={8} fill={C.gold} stroke={C.ink} strokeWidth="4" />
            <path d="M0 0 L60 46 L120 0" stroke={C.ink} strokeWidth="4" fill="none" />
          </g>
        </g>
        <Label x={220} y={340} text="Achieng" v={1} tone="white" />
        <Label x={1060} y={340} text="Mr. Ouma" v={1} tone="white" />
        <Label x={640} y={390} text="Arrives in seconds" v={go > 0.98 ? 1 : 0} tone="ink" />
      </Stage>
    );
  }
  if (param === 'address') {
    const parts = [
      ['achieng.otieno', 'your name', /achieng|name/i, C.white],
      ['@', 'at', /\bat\b|@/i, C.gold],
      ['gmail.com', 'the email company', /gmail|company|provider/i, C.white],
    ];
    let x = 640 - 560 / 2 - 60;
    return (
      <Stage>
        {parts.map(([s, sub, re], i) => {
          const v = lit(t, at(re, D * (0.2 + i * 0.25)));
          const w = s.length * 30 + 30;
          const g = (
            <g key={s} transform={`translate(${x} 110)`}>
              <rect x={0} y={0} width={w} height={100} rx={20} fill={v > 0.5 ? C.gold : C.white} stroke={C.ink} strokeWidth="4" opacity={0.35 + 0.65 * v} />
              <text x={w / 2} y={66} textAnchor="middle" fontSize="50" fontWeight="800" fontFamily="monospace" fill={C.ink}>
                {s}
              </text>
              <Label x={w / 2} y={170} text={sub} v={v} tone="ink" size={22} />
            </g>
          );
          x += w + 14;
          return g;
        })}
      </Stage>
    );
  }
  if (param === 'form' || param === 'form-2') {
    const second = param === 'form-2';
    const rows = [
      ['First name', 'Achieng', /name/i],
      ['Last name', 'Otieno', /name/i],
      ['Username', 'achieng.otieno', /address|username/i],
      ['Password', '••••••••••••••••', /password/i],
      ['Phone number', '07XX XXX 123', /phone/i],
    ];
    const start = second ? 3 : 0;
    return (
      <Stage>
        <Win x={340} y={0} w={600} h={410} title="Create your Google Account" buttons={false}>
          {rows.map(([label, value, re], i) => {
            const when = at(re, D * (0.15 + (i - start) * 0.15));
            // The first form scene fills the name and address only; the password and phone come next.
            if (!second && i >= 3) return <FormRow key={label} i={i} label={label} />;
            const filled = i < start ? 1 : lit(t, when);
            const v = i < start ? 0 : pulse(t, when + 0.6, 1.6) + (lit(t, when) > 0.9 && t < when + 1.5 ? 0.3 : 0);
            return (
              <g key={label} transform={`translate(40 ${24 + i * 68})`}>
                <text x={0} y={0} fontSize="15" fontFamily={F} fill={C.ink} opacity="0.6">
                  {label}
                </text>
                <rect x={0} y={8} width={520} height={44} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2" />
                <text x={16} y={37} fontSize="19" fontFamily={F} fill={C.ink}>
                  {filled > 0.5 ? (i < start ? value : typed(value, t, when, 14)) : ''}
                </text>
                <Ring x={0} y={8} w={520} h={44} v={Math.min(1, v)} r={8} />
              </g>
            );
          })}
        </Win>
      </Stage>
    );
  }
  if (param === 'parts') {
    const keys = ['to', 'subject', 'greeting', 'message', 'signoff'];
    const names = ['To', 'Subject', 'Greeting', 'Message', 'Sign-off'];
    const hl = Object.fromEntries(keys.map((k, i) => [k, lit(t, at(new RegExp(names[i].slice(0, 5), 'i'), D * (0.15 + i * 0.15)))]));
    return (
      <Stage>
        <Compose parts={OUMA} hl={hl} />
        {keys.map((k, i) => (
          <Label key={k} x={1150} y={[62, 110, 160, 225, 300][i]} text={`${i + 1}. ${names[i]}`} v={hl[k]} tone="ink" size={20} />
        ))}
      </Stage>
    );
  }
  if (param === 'notebook') {
    return (
      <Stage>
        <g transform="translate(300 30) rotate(-3)">
          <rect x={0} y={0} width={420} height={320} rx={10} fill="#fdf9ef" stroke={C.ink} strokeWidth="4" />
          {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={20} y1={60 + i * 32} x2={400} y2={60 + i * 32} stroke="#9cc3e4" strokeWidth="2" />)}
          <line x1={60} y1={0} x2={60} y2={320} stroke={RED} strokeWidth="2" opacity="0.6" />
          <text x={76} y={84} fontSize="26" fontFamily="'Comic Sans MS', cursive" fill={BLUE}>
            My email:
          </text>
          <text x={76} y={150} fontSize="28" fontFamily="'Comic Sans MS', cursive" fill={BLUE}>
            {typed('achieng.otieno@gmail.com', t, 0.6, 14)}
          </text>
          <Tick x={390} y={140} v={lit(t, 2.6)} />
        </g>
        <g transform="translate(830 100)" opacity={lit(t, at(/password|not/i, D * 0.55))}>
          <rect x={0} y={60} width={180} height={150} rx={22} fill={C.gold} stroke={C.ink} strokeWidth="5" />
          <path d="M40 60 V30 a50 50 0 0 1 100 0 V60" stroke={C.ink} strokeWidth="14" fill="none" />
          <Cross x={170} y={200} s={1.6} />
          <Label x={90} y={270} text="Password: in your head only" tone="ink" size={20} />
        </g>
      </Stage>
    );
  }
  // Compose steps: what is typed so far and what is lit depends on the part being taught.
  const order = ['to', 'subject', 'greeting', 'message', 'signoff', 'send', 'reply'];
  const step = order.indexOf(param);
  const p = { ...OUMA };
  const tStart = 0.6;
  if (step < 1) p.subject = typed(OUMA.subject, t, at(/subject/i, D * 0.5), 12);
  if (step < 1) p.to = typed(OUMA.to, t, tStart, 16);
  if (step < 2) p.greeting = '';
  if (step === 2) p.greeting = typed(OUMA.greeting, t, tStart, 12);
  if (step < 3) p.message = '';
  if (step === 3) p.message = typed(OUMA.message, t, tStart, 16);
  if (step < 4) p.signoff = '';
  if (step === 4) p.signoff = typed(OUMA.signoff, t, tStart, 12);
  const hl = {
    to: step === 0 || step === 5 ? lit(t, at(/to\b|address/i, 0.4)) * (step === 5 ? 1 - lit(t, at(/send/i, D * 0.6)) : 1) : 0,
    subject: step === 0 ? lit(t, at(/subject/i, D * 0.5)) : 0,
    greeting: step === 2 ? 1 : 0,
    message: step === 3 ? 1 : 0,
    signoff: step === 4 ? 1 : 0,
    send: step === 5 ? lit(t, at(/send/i, D * 0.6)) : 0,
    attach: step === 6 ? lit(t, at(/paperclip|attach/i, D * 0.5)) : 0,
  };
  const sent = step === 5 ? ease(t, at(/send/i, D * 0.6) + 0.8, at(/send/i, D * 0.6) + 1.6) : 0;
  return (
    <Stage>
      <g opacity={1 - sent} transform={`translate(${sent * 300} ${-sent * 120}) scale(${1 - sent * 0.3})`}>
        <Compose parts={p} hl={hl} caret={step === 0 ? (p.subject ? 'subject' : 'to') : step >= 2 && step <= 4 ? 'body' : ''} />
      </g>
      {step === 5 && <Label x={640} y={210} text="Sent ✓" v={sent} tone="ink" size={40} />}
      {step === 6 && (
        <g opacity={lit(t, at(/reply/i, D * 0.25))} transform="translate(1040 160)">
          <rect x={0} y={0} width={150} height={52} rx={26} fill={C.white} stroke={C.ink} strokeWidth="3" />
          <text x={75} y={34} textAnchor="middle" fontSize="20" fontWeight="700" fontFamily={F} fill={C.ink}>
            ↩ Reply
          </text>
        </g>
      )}
    </Stage>
  );
}

// ================================================================ lesson 12 extras
function FormRow({ i, label }) {
  return (
    <g transform={`translate(40 ${24 + i * 68})`}>
      <text x={0} y={0} fontSize="15" fontFamily={F} fill={C.ink} opacity="0.6">
        {label}
      </text>
      <rect x={0} y={8} width={520} height={44} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2" />
    </g>
  );
}

function ProgressVisual() {
  const t = useT();
  const k = ease(t, 0.4, 3.2);
  return (
    <Stage>
      <rect x={240} y={170} width={800} height={50} rx={25} fill={C.line} />
      <rect x={240} y={170} width={800 * k} height={50} rx={25} fill={C.gold} />
      <text x={640} y={290} textAnchor="middle" fontSize="40" fontWeight="800" fontFamily={F} fill={C.ink}>
        {Math.round(k * 100)}%
      </text>
    </Stage>
  );
}
function SunrisePath() {
  const t = useT();
  const rise = ease(t, 0.2, 2.6);
  return (
    <Stage>
      <clipPath id="sky">
        <rect x={0} y={-200} width={1280} height={470} />
      </clipPath>
      <g clipPath="url(#sky)">
        <g transform={`translate(565 ${300 - 190 * rise})`}>
          <Sun size={150} />
        </g>
      </g>
      <rect x={140} y={268} width={1000} height={152} rx={20} fill="#efdcb4" />
      <path d="M520 420 L760 420 L652 270 L628 270 Z" fill={C.wood} />
      {[300, 335, 375].map((y) => (
        <rect key={y} x={636 - (y - 270) * 0.06} y={y} width={8 + (y - 270) * 0.12} height={14} rx={3} fill={C.white} opacity="0.7" />
      ))}
      <g transform="translate(300 258)">
        <rect x={0} y={40} width={150} height={100} rx={8} fill={C.ink} />
        <path d="M-12 46 L75 -6 L162 46 Z" fill={C.amber} />
        <text x={75} y={100} textAnchor="middle" fontSize="20" fontWeight="700" fontFamily={F} fill={C.gold}>
          Jua hub
        </text>
      </g>
    </Stage>
  );
}

export function PracticalVisual({ visual, D, at, onScreen }) {
  const { kind, param } = visual;
  switch (kind) {
    case 'desktop':
      return <DesktopVisual param={param} D={D} at={at} />;
    case 'files':
      return <FilesVisual param={param} D={D} at={at} />;
    case 'save':
      return <SaveVisual param={param} D={D} at={at} />;
    case 'network':
      return <NetworkVisual param={param} D={D} at={at} />;
    case 'browser':
      return <BrowserVisual param={param} D={D} at={at} />;
    case 'phone':
      return <PhoneVisual param={param} D={D} at={at} />;
    case 'cards':
      return <CardsVisual items={visual.items} tone={param} D={D} at={at} />;
    case 'lock':
      return <LockVisual D={D} at={at} />;
    case 'password':
      return <PasswordVisual D={D} at={at} />;
    case 'dodont':
      return <DoDontVisual bad={visual.bad} good={visual.good} D={D} at={at} />;
    case 'email':
      return <EmailVisual param={param} D={D} at={at} />;
    case 'progress':
      return <ProgressVisual />;
    case 'sunrise':
      return <SunrisePath />;
    default:
      return null;
  }
}

export const PRACTICAL_KINDS = ['desktop', 'files', 'save', 'network', 'browser', 'phone', 'cards', 'lock', 'password', 'dodont', 'email', 'progress', 'sunrise'];
