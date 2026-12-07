// Draws the Web Basics scenes described in webscenes.mjs: an editor that types, a live preview
// (the real HTML, kept apart from the video's own styles in a shadow root), and simple diagrams.
import React, { useLayoutEffect, useRef } from 'react';
import { C, ease, Pointer, pulse, useT } from './kit';
import { WEB } from './webscenes.mjs';
import { LIFE } from './lifescenes.mjs';

const MONO = 'Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace';
const RED = '#c0392b';

function Html({ html }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current.shadowRoot ?? ref.current.attachShadow({ mode: 'open' });
    root.innerHTML = html;
  }, [html]);
  return <div ref={ref} style={{ width: '100%', height: '100%', overflow: 'hidden' }} />;
}

/** When each step starts: at its spoken word if it has one, else spread over the scene. */
function stepTimes(steps, D, at) {
  const out = [];
  steps.forEach((s, i) => {
    const even = 0.4 + (i * (D - 1.4)) / Math.max(1, steps.length);
    let when = i === 0 ? 0.3 : s.on ? at(s.on, even) : even;
    if (i > 0) when = Math.max(when, out[i - 1] + 0.8);
    // Leave time to type the last step and look at the result.
    out.push(Math.min(when, Math.max(0.3 + i * 0.5, D - 2.1 - (steps.length - 1 - i) * 1.0)));
  });
  return out;
}

const TYPE = 0.8; // seconds to type a step's new code
function typed(prev, next, v) {
  let a = 0;
  while (a < prev.length && a < next.length && prev[a] === next[a]) a++;
  let b = 0;
  while (b < prev.length - a && b < next.length - a && prev[prev.length - 1 - b] === next[next.length - 1 - b]) b++;
  const mid = next.slice(a, next.length - b);
  const n = Math.round(mid.length * v);
  return { text: next.slice(0, a) + mid.slice(0, n) + next.slice(next.length - b), caret: v < 1 ? a + n : -1 };
}

// ------------------------------------------------------------------ editor
const COL = { tag: '#7cc4ff', attr: '#f2c879', str: '#9fd99a', word: '#e79bd2', num: '#f2a66b', com: '#8d8576', text: '#f5efe3' };
function tokens(line, file) {
  const css = /\.css$|^Elements$/.test(file);
  const js = /\.js$/.test(file);
  const re = js
    ? /(\/\/.*)|("[^"]*"?)|\b(const|let|function|if|else|return)\b|\b(\d[\d.]*)\b|(\w+(?=\())|([\s\S])/g
    : css
      ? /(\/\*.*)|("[^"]*"?)|(#[0-9a-fA-F]{3,6}\b|\b\d[\w.%]*)|([\w-]+(?=\s*:\s))|(^[.#@\w][^{]*)|([\s\S])/g
      : /(<!--.*)|("[^"]*"?)|(<\/?[!\w]+|\/?>)|([\w-]+(?==))|([\s\S])/g;
  const out = [];
  for (const m of line.matchAll(re)) {
    const c = js ? [COL.com, COL.str, COL.word, COL.num, COL.tag, COL.text] : css ? [COL.com, COL.str, COL.num, COL.attr, COL.tag, COL.text] : [COL.com, COL.str, COL.tag, COL.attr, COL.text];
    const k = m.slice(1).findIndex((x) => x !== undefined);
    const last = out.at(-1);
    if (last && last.c === c[k]) last.t += m[0];
    else out.push({ t: m[0], c: c[k] });
  }
  return out;
}
function CodeLines({ text, caret = -1, file, hl = [], size = 23 }) {
  const t = useT();
  let pos = 0;
  return text.split('\n').map((line, i) => {
    const start = pos;
    pos += line.length + 1;
    const on = hl.includes(i + 1);
    const here = caret >= start && caret <= start + line.length;
    let used = start;
    const parts = [];
    for (const tok of tokens(line, file)) {
      if (here && caret > used && caret < used + tok.t.length) parts.push({ ...tok, t: tok.t.slice(0, caret - used) }, { caret: true }, { ...tok, t: tok.t.slice(caret - used) });
      else {
        if (here && caret === used) parts.push({ caret: true });
        parts.push(tok);
      }
      used += tok.t.length;
    }
    if (here && caret === start + line.length) parts.push({ caret: true });
    return (
      <div key={i} style={{ display: 'flex', background: on ? 'rgba(232,169,60,0.22)' : 'transparent', borderLeft: `5px solid ${on ? C.gold : 'transparent'}`, height: size * 1.45, alignItems: 'center', whiteSpace: 'pre' }}>
        <span style={{ width: 40, textAlign: 'right', paddingRight: 14, color: '#6f6757', fontSize: size * 0.72 }}>{i + 1}</span>
        <span>
          {parts.map((p, k) => (p.caret ? <span key={k} style={{ borderLeft: `3px solid ${C.gold}`, marginRight: -3, opacity: t % 0.8 < 0.5 ? 1 : 0.3 }} /> : <span key={k} style={{ color: file === 'Console' ? '#ff9a8d' : p.c }}>{p.t}</span>))}
        </span>
      </div>
    );
  });
}
function Editor({ x, w, h = 410, tabs, file, text, caret, hl, checks = [], done = 0 }) {
  const longest = Math.max(...text.split('\n').map((l) => l.length), 1);
  const count = text.split('\n').length;
  const size = Math.min(26, (w - 62) / (longest * 0.56), (h - (checks.length ? (checks.length > 5 ? 150 : 116) : 64)) / (count * 1.45));
  return (
    <div style={{ position: 'absolute', left: x, top: 4, width: w, height: h, borderRadius: 20, background: '#1f1b15', boxShadow: '0 22px 50px rgba(23,20,15,0.28)', overflow: 'hidden', fontFamily: MONO, fontSize: size }}>
      <div style={{ display: 'flex', background: C.ink, height: 44, alignItems: 'flex-end', paddingLeft: 14, gap: 4 }}>
        {tabs.map((f) => (
          <span key={f} style={{ padding: '8px 18px', borderRadius: '10px 10px 0 0', fontFamily: 'Inter', fontSize: 18, fontWeight: 600, background: f === file ? '#1f1b15' : 'transparent', color: f === file ? C.gold : '#8d8576' }}>
            {f}
          </span>
        ))}
      </div>
      <div style={{ paddingTop: 10 }}>
        <CodeLines text={text} caret={caret} file={file} hl={hl} size={size} />
      </div>
      {checks.length > 0 && (
        <div style={{ position: 'absolute', left: 14, right: 14, bottom: 12, display: 'flex', flexWrap: 'wrap', gap: 8, fontFamily: 'Inter' }}>
          {checks.map((c, i) => (
            <span key={c} style={{ borderRadius: 99, padding: '6px 14px', fontSize: 17, fontWeight: 700, background: i < done ? C.green : '#39322a', color: i < done ? C.white : '#b5ab98' }}>
              {i < done ? '✓ ' : '○ '}
              {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ previews
function Device({ dev = 'browser', x, w, h = 410, html, url = 'mama-grace.example', title, children }) {
  if (dev === 'plain')
    return (
      <div style={{ position: 'absolute', left: x, top: 4, width: w, height: h, borderRadius: 20, background: C.white, border: `4px solid ${C.line}`, overflow: 'hidden', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <Html html={html} />
      </div>
    );
  if (dev === 'phone') {
    const pw = 270;
    return (
      <div style={{ position: 'absolute', left: x + (w - pw) / 2, top: 0, width: pw, height: h + 6, borderRadius: 36, background: C.ink, padding: '24px 10px 14px', boxSizing: 'border-box', boxShadow: '0 22px 50px rgba(23,20,15,0.28)' }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 22, background: C.white, overflow: 'hidden' }}>
          <Html html={html} />
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: 'absolute', left: x, top: 4, width: w, height: h, borderRadius: 20, background: C.white, boxShadow: '0 22px 50px rgba(23,20,15,0.2)', border: `4px solid ${C.line}`, boxSizing: 'border-box', overflow: 'hidden', fontFamily: 'Inter' }}>
      <div style={{ background: '#efe6d6', height: title != null ? 84 : 48, padding: '0 14px' }}>
        {title != null && (
          <div style={{ height: 40, display: 'flex', alignItems: 'flex-end' }}>
            <span style={{ background: C.white, borderRadius: '10px 10px 0 0', padding: '6px 18px', fontSize: 17, fontWeight: 600, minWidth: 130, minHeight: 22 }}>{title}</span>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 46 }}>
          {['#e0705f', C.gold, '#6bab7e'].map((c) => (
            <span key={c} style={{ width: 13, height: 13, borderRadius: 9, background: c }} />
          ))}
          <span style={{ flex: 1, background: C.white, borderRadius: 99, padding: '5px 16px', fontSize: 17, color: '#6f6757', marginLeft: 8, minHeight: 22, whiteSpace: 'nowrap', overflow: 'hidden' }}>{url}</span>
        </div>
      </div>
      <div style={{ height: h - (title != null ? 92 : 56) }}>
        <Html html={html} />
      </div>
      {children}
    </div>
  );
}
function Console({ x, w, h = 410, lines }) {
  return (
    <div style={{ position: 'absolute', left: x, top: 4, width: w, height: h, borderRadius: 20, background: C.white, border: `4px solid ${C.line}`, boxSizing: 'border-box', overflow: 'hidden' }}>
      <div style={{ background: '#efe6d6', padding: '11px 18px', fontFamily: 'Inter', fontSize: 18, fontWeight: 700, color: C.ink }}>Console</div>
      <div style={{ fontFamily: MONO, fontSize: 25 }}>
        {lines.map((l, i) => {
          const bad = l[0] === '!';
          return (
            <div key={i} style={{ padding: '10px 18px', background: bad ? '#fdecea' : 'transparent', color: bad ? RED : C.ink, borderBottom: `1px solid ${C.line}`, fontSize: bad ? 22 : 34, fontWeight: bad ? 400 : 700 }}>
              {bad ? l.slice(1) : `› ${l}`}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CodeScene({ s, D, at }) {
  const t = useT();
  // A step without code (or file) keeps the previous one.
  const full = [];
  for (const st of s.steps) {
    const p = full.at(-1) ?? {};
    const file = st.file ?? p.file ?? s.file;
    full.push({ ...st, file, code: st.code ?? p.code ?? '', html: st.html ?? p.html, con: st.con ?? p.con ?? [], dev: st.dev ?? p.dev ?? s.dev, sameFile: p.file === file });
  }
  const times = stepTimes(full, D, at);
  const i = Math.max(0, times.findLastIndex((x) => t >= x));
  const cur = full[i];
  const before = i > 0 && cur.sameFile ? full[i - 1] : null;
  const changed = !before || before.code !== cur.code;
  const v = changed ? Math.min(1, Math.max(0, (t - times[i]) / TYPE)) : 1;
  const { text, caret } = typed(before?.code ?? '', cur.code, v);
  const shown = v >= 1 ? cur : (full[i - 1] ?? { ...cur, html: '', con: [] });
  const side = s.dev || s.console;
  const done = s.checks ? Math.min(s.checks.length, v >= 1 ? Math.round(((i + 1) / full.length) * s.checks.length) : Math.round((i / full.length) * s.checks.length)) : 0;
  const ex = side ? 60 : s.steps.some((x) => x.note) ? 120 : 240;
  const ew = side ? 590 : 800;
  const titleV = s.titleAt ? (v >= 1 && i === full.length - 1 ? s.title : '') : s.title;
  const m = s.mouse ? ease(t, times.at(-1) - 0.9, times.at(-1)) : 0;
  return (
    <>
      <Editor x={ex} w={ew} tabs={s.tabs ?? (s.file === 'Elements' ? ['Elements', 'Console'] : [s.file])} file={cur.file} text={text} caret={caret} hl={v >= 1 ? cur.hl : []} checks={s.checks} done={done} />
      {cur.note && !side && <Tag x={940} y={150} text={cur.note} />}
      {s.console ? <Console x={670} w={550} lines={shown.con} /> : side ? <Device dev={shown.dev ?? s.dev} x={670} w={550} html={shown.html ?? ''} url={s.url} title={titleV} /> : null}
      {s.mouse && (
        <Over>
          <Pointer x={1180 - 210 * m} y={380 - 215 * m} scale={1.6} pressed={pulse(t, times.at(-1) + 0.1, 0.3)} />
        </Over>
      )}
    </>
  );
}
function ViewScene({ s, D, at }) {
  const t = useT();
  const times = stepTimes(s.steps, D, at);
  const i = Math.max(0, times.findLastIndex((x) => t >= x));
  const dev = s.steps.slice(0, i + 1).reduce((d, st) => st.dev ?? d, s.dev);
  const v = ease(t, times[i], times[i] + 0.35);
  const url = s.type != null ? s.type.slice(0, Math.round(s.type.length * ease(t, 0.5, D * 0.75))) : s.url;
  const w = s.checks ? 720 : 900;
  const x = s.checks ? 100 : 190;
  return (
    <>
      <div style={{ opacity: 0.35 + 0.65 * v }}>
        <Device dev={dev} x={x} w={w} html={s.steps[i].html} url={url} />
      </div>
      {s.type != null && <BigUrl text={url} />}
      {s.checks && <div style={{ position: 'absolute', left: 860, top: 60, display: 'grid', gap: 18 }}>{s.checks.map((c, k) => <Pill key={c} on={k <= i && v > 0.8} text={c} />)}</div>}
      {s.mouse && (
        <Over>
          <Pointer x={700} y={240} scale={1.6} pressed={pulse(t, times[1], 0.4)} />
        </Over>
      )}
    </>
  );
}
const Over = ({ children }) => (
  <svg width="1280" height="430" viewBox="0 0 1280 430" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
    {children}
  </svg>
);
const BigUrl = ({ text }) => (
  <div style={{ position: 'absolute', left: 260, right: 260, top: 190, textAlign: 'center', fontFamily: MONO, fontSize: 44, fontWeight: 700, color: C.ink }}>
    {text}
    <span style={{ borderLeft: `4px solid ${C.gold}`, marginLeft: 3 }} />
  </div>
);
const Pill = ({ text, on }) => (
  <div style={{ fontFamily: 'Inter', fontSize: 23, fontWeight: 700, borderRadius: 99, padding: '13px 24px', background: on ? C.green : C.white, color: on ? C.white : C.ink, border: `3px solid ${on ? C.green : C.line}` }}>
    {on ? '✓ ' : '○ '}
    {text}
  </div>
);
const Tag = ({ x, y, text }) => <div style={{ position: 'absolute', left: x - 5, top: y, fontFamily: 'Inter', fontWeight: 700, fontSize: 24, background: C.gold, color: C.ink, padding: '12px 22px', borderRadius: 99, whiteSpace: 'nowrap' }}>{text}</div>;

function CmpScene({ s, D, at }) {
  const t = useT();
  const g = ease(t, D * 0.4, D * 0.4 + 0.5);
  const b = ease(t, 0.3, 0.8);
  const side = (p, x, ok, v) => (
    <div style={{ opacity: v, position: 'absolute', left: x, top: (1 - v) * 18, width: 520, height: 420 }}>
      {p.code && <Editor x={0} w={520} h={180} tabs={[/</.test(p.code) ? 'index.html' : 'style.css']} file={/</.test(p.code) ? 'index.html' : 'style.css'} text={p.code} />}
      <div style={{ position: 'absolute', top: p.code ? 190 : 0, left: 0 }}>
        <Device dev={s.dev ?? 'browser'} x={0} w={520} h={p.code ? 168 : 344} html={p.html} />
      </div>
      <div style={{ position: 'absolute', bottom: -4, left: 0, right: 0, textAlign: 'center', fontFamily: 'Inter', fontSize: 24, fontWeight: 700, color: ok ? C.green : RED }}>
        {ok ? '✓ ' : '✗ '}
        {p.label}
      </div>
    </div>
  );
  return (
    <>
      {side(s.bad, 100, false, b)}
      {side(s.good, 660, true, g)}
    </>
  );
}

// ------------------------------------------------------------------ icons and diagrams
const P = { fill: 'none', stroke: C.ink, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' };
const ICON = {
  phone: <><rect x={28} y={8} width={44} height={84} rx={9} {...P} fill={C.white} /><path d="M44 80 h12" {...P} /></>,
  server: <>{[10, 38, 66].map((y) => <g key={y}><rect x={14} y={y} width={72} height={23} rx={6} {...P} fill={C.white} /><circle cx={28} cy={y + 11} r={4} fill={C.green} /><path d={`M44 ${y + 11} h30`} {...P} strokeWidth={4} /></g>)}</>,
  page: <><rect x={18} y={8} width={64} height={84} rx={6} {...P} fill={C.white} /><path d="M30 28 h40 M30 46 h40 M30 64 h24" {...P} strokeWidth={5} stroke={C.amber} /></>,
  search: <><circle cx={42} cy={42} r={28} {...P} fill={C.white} /><path d="M63 63 L88 88" {...P} strokeWidth={9} /></>,
  speaker: <><path d="M14 38 h18 l24 -20 v64 l-24 -20 h-18 Z" {...P} fill={C.gold} /><path d="M68 36 q12 14 0 28 M80 26 q22 24 0 48" {...P} /></>,
  clock: <><circle cx={50} cy={50} r={38} {...P} fill={C.white} /><path d="M50 26 v26 l17 10" {...P} /></>,
  cloud: <path d="M28 74 a20 20 0 0 1 0 -40 a26 26 0 0 1 48 6 a17 17 0 0 1 0 34 Z" {...P} fill={C.white} />,
  usb: <><rect x={26} y={34} width={48} height={56} rx={8} {...P} fill={C.gold} /><rect x={36} y={10} width={28} height={24} {...P} fill={C.white} /></>,
  branch: <><circle cx={30} cy={22} r={11} {...P} fill={C.gold} /><circle cx={30} cy={80} r={11} {...P} fill={C.gold} /><circle cx={74} cy={34} r={11} {...P} fill={C.gold} /><path d="M30 34 v34 M74 46 q0 20 -40 24" {...P} /></>,
  folder: <path d="M10 26 h30 l9 11 h41 v47 h-80 Z" {...P} fill={C.gold} />,
  file: <path d="M24 10 h36 l18 18 v62 h-54 Z" {...P} fill={C.white} />,
  globe: <><circle cx={50} cy={50} r={40} {...P} fill={C.white} /><path d="M10 50 h80 M50 10 q-30 40 0 80 M50 10 q30 40 0 80" {...P} strokeWidth={4} /></>,
  person: <><circle cx={50} cy={30} r={19} {...P} fill="#8a5a34" /><path d="M16 92 q0 -38 34 -38 q34 0 34 38 Z" {...P} fill={C.gold} /></>,
  paint: <><rect x={14} y={14} width={60} height={26} rx={6} {...P} fill={C.gold} /><path d="M74 27 h14 v22 h-38 v14" {...P} /><rect x={42} y={62} width={16} height={30} rx={4} {...P} fill={C.white} /></>,
  bulb: <><path d="M50 10 a28 28 0 0 1 17 50 v12 h-34 v-12 a28 28 0 0 1 17 -50 Z" {...P} fill={C.gold} /><path d="M38 82 h24 M42 92 h16" {...P} /></>,
  pen: <><path d="M22 78 L68 22 l14 12 L36 90 L18 94 Z" {...P} fill={C.gold} /><path d="M62 30 l14 12" {...P} /></>,
  chat: <><path d="M12 18 h76 v48 h-42 l-18 16 v-16 h-16 Z" {...P} fill={C.white} /><path d="M26 36 h48 M26 50 h30" {...P} stroke={C.amber} /></>,
  book: <path d="M50 26 Q30 14 10 20 v62 q20 -6 40 4 q20 -10 40 -4 v-62 q-20 -6 -40 6 Z M50 26 v60" {...P} fill={C.white} />,
  lock: <><rect x={22} y={44} width={56} height={46} rx={8} {...P} fill={C.gold} /><path d="M34 44 v-12 a16 16 0 0 1 32 0 v12" {...P} /></>,
  key: <><circle cx={30} cy={50} r={17} {...P} fill={C.gold} /><path d="M47 50 h40 M76 50 v14 M87 50 v10" {...P} /></>,
  id: <><rect x={8} y={22} width={84} height={58} rx={8} {...P} fill={C.white} /><circle cx={30} cy={46} r={9} {...P} fill={C.gold} strokeWidth={3} /><path d="M20 68 q10 -10 20 0 M52 40 h28 M52 54 h28 M52 68 h18" {...P} strokeWidth={4} /></>,
  card: <><rect x={8} y={22} width={84} height={58} rx={8} {...P} fill={C.white} /><path d="M8 40 h84" {...P} strokeWidth={10} /><path d="M20 64 h24" {...P} /></>,
  coin: <><circle cx={50} cy={50} r={38} {...P} fill={C.gold} /><circle cx={50} cy={50} r={25} {...P} strokeWidth={3} /></>,
  shop: <><path d="M10 40 h80 l-8 -24 h-64 Z" {...P} fill={C.gold} /><rect x={18} y={40} width={64} height={50} {...P} fill={C.white} /><rect x={40} y={60} width={20} height={30} {...P} fill={C.gold} /></>,
  house: <><rect x={22} y={46} width={56} height={44} {...P} fill={C.white} /><path d="M12 50 L50 16 L88 50" {...P} /><rect x={42} y={62} width={16} height={28} {...P} fill={C.gold} /></>,
  bus: <><rect x={12} y={14} width={76} height={64} rx={12} {...P} fill={C.gold} /><rect x={20} y={24} width={60} height={24} rx={4} {...P} fill={C.white} /><circle cx={30} cy={84} r={8} {...P} fill={C.ink} /><circle cx={70} cy={84} r={8} {...P} fill={C.ink} /></>,
  car: <><path d="M8 66 v-14 l14 -6 l12 -18 h32 l14 18 l12 6 v14 Z" {...P} fill={C.gold} /><circle cx={28} cy={70} r={10} {...P} fill={C.ink} /><circle cx={72} cy={70} r={10} {...P} fill={C.ink} /></>,
  bike: <><circle cx={24} cy={66} r={17} {...P} fill={C.white} /><circle cx={76} cy={66} r={17} {...P} fill={C.white} /><path d="M24 66 L42 36 h22 L76 66 M42 36 L52 66 L64 36 M36 28 h14" {...P} /></>,
  calendar: <><rect x={12} y={20} width={76} height={70} rx={8} {...P} fill={C.white} /><path d="M12 40 h76" {...P} strokeWidth={8} stroke={C.amber} /><path d="M32 10 v18 M68 10 v18" {...P} /></>,
  camera: <><rect x={10} y={30} width={80} height={56} rx={10} {...P} fill={C.white} /><circle cx={50} cy={58} r={16} {...P} fill={C.gold} /><path d="M34 30 l6 -12 h20 l6 12" {...P} /></>,
  mail: <><rect x={10} y={22} width={80} height={56} rx={8} {...P} fill={C.white} /><path d="M10 26 L50 56 L90 26" {...P} /></>,
  people: <><circle cx={34} cy={34} r={14} {...P} fill="#8a5a34" /><circle cx={68} cy={34} r={14} {...P} fill="#6b4226" /><path d="M8 88 q0 -32 26 -32 q26 0 26 32 Z" {...P} fill={C.gold} /><path d="M42 88 q0 -32 26 -32 q26 0 26 32 Z" {...P} fill="#8fbde8" /></>,
  star: <path d="M50 8 L62 38 L94 40 L69 60 L78 92 L50 74 L22 92 L31 60 L6 40 L38 38 Z" {...P} fill={C.gold} />,
  warn: <><path d="M50 10 L92 86 H8 Z" {...P} fill={C.gold} /><path d="M50 38 v24 M50 74 v1" {...P} strokeWidth={7} /></>,
  heart: <path d="M50 86 L16 52 a19 19 0 0 1 34 -28 a19 19 0 0 1 34 28 Z" {...P} fill="#e8a0a0" />,
  leaf: <><path d="M18 84 Q16 22 86 14 Q82 80 18 84 Z" {...P} fill="#8fc9a4" /><path d="M18 84 L62 40" {...P} /></>,
  check: <><circle cx={50} cy={50} r={38} {...P} fill={C.green} /><path d="M32 50 L45 63 L70 36" {...P} stroke={C.white} strokeWidth={8} /></>,
  map: <><path d="M10 22 l26 -8 l28 8 l26 -8 v64 l-26 8 l-28 -8 l-26 8 Z" {...P} fill={C.white} /><path d="M36 14 v64 M64 22 v64" {...P} strokeWidth={4} /></>,
  photo: <><rect x={10} y={18} width={80} height={64} rx={8} {...P} fill={C.white} /><path d="M16 74 l24 -26 l16 16 l10 -10 l18 20" {...P} strokeWidth={4} /><circle cx={68} cy={36} r={7} fill={C.gold} /></>,
  news: <><rect x={12} y={14} width={76} height={72} rx={6} {...P} fill={C.white} /><rect x={22} y={24} width={56} height={16} fill={C.gold} /><path d="M22 52 h56 M22 64 h56 M22 76 h36" {...P} strokeWidth={4} /></>,
  eye: <><path d="M6 50 Q50 8 94 50 Q50 92 6 50 Z" {...P} fill={C.white} /><circle cx={50} cy={50} r={14} {...P} fill={C.gold} /></>,
  plate: <><circle cx={50} cy={54} r={36} {...P} fill={C.white} /><circle cx={50} cy={54} r={20} fill="#6bab7e" /><circle cx={58} cy={48} r={9} fill={C.gold} /></>,
  code: <path d="M34 28 L12 50 L34 72 M66 28 L88 50 L66 72 M56 20 L44 80" {...P} />,
  sun: <><circle cx={50} cy={50} r={20} {...P} fill={C.gold} /><path d="M50 8 v12 M50 80 v12 M8 50 h12 M80 50 h12 M20 20 l9 9 M71 71 l9 9 M20 80 l9 -9 M71 29 l9 -9" {...P} /></>,
  moon: <path d="M62 12 a38 38 0 1 0 26 52 a30 30 0 0 1 -26 -52 Z" {...P} fill="#f1c777" />,
  smile: <><circle cx={50} cy={50} r={38} {...P} fill={C.gold} /><circle cx={37} cy={42} r={4} fill={C.ink} /><circle cx={63} cy={42} r={4} fill={C.ink} /><path d="M32 58 Q50 76 68 58" {...P} /></>,
  hush: <><path d="M14 38 h18 l24 -20 v64 l-24 -20 h-18 Z" {...P} fill={C.white} /><path d="M70 38 l20 24 M90 38 l-20 24" {...P} /></>,
  briefcase: <><rect x={10} y={30} width={80} height={56} rx={8} {...P} fill={C.gold} /><path d="M36 30 v-10 h28 v10 M10 52 h80" {...P} /></>,
  bolt: <path d="M56 6 L20 56 h24 l-8 38 l40 -54 h-26 Z" {...P} fill={C.gold} />,
};
const Icon = ({ k, x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{ICON[k]}</g>;
const Txt = ({ x, y, s = 26, w = 700, c = C.ink, f = 'Inter', children, o = 1, a = 'middle' }) => (
  <text x={x} y={y} fontSize={s} fontWeight={w} fontFamily={f} fill={c} textAnchor={a} opacity={o}>
    {children}
  </text>
);

function FlowScene({ s, D }) {
  const t = useT();
  const n = s.nodes.length;
  const gap = n === 2 ? 640 : 400;
  const x0 = 640 - ((n - 1) * gap) / 2;
  return (
    <Over>
      {s.nodes.map(([icon, label], i) => {
        const shown = s.both || n === 2 ? ease(t, 0.2 + i * 0.25, 0.7 + i * 0.25) : ease(t, 0.2 + i * D * 0.27, 0.7 + i * D * 0.27);
        return (
          <g key={i} opacity={shown} transform={`translate(${x0 + i * gap} 190)`}>
            <circle r={96} fill={C.white} stroke={C.line} strokeWidth="6" />
            <Icon k={icon} x={-60} y={-60} s={1.2} />
            <Txt x={0} y={146} s={28}>{label}</Txt>
          </g>
        );
      })}
      {s.edges.map((label, i) => {
        const start = n === 2 ? D * 0.2 : 0.9 + i * D * 0.27;
        const v = ease(t, start, start + 1.2);
        const out = s.back || (s.both && i === 0);
        const a = x0 + i * gap + 112;
        const b = x0 + (i + 1) * gap - 112;
        const [p, q] = out ? [b, a] : [a, b];
        const flow = ((t * 0.7) % 1) * v;
        return (
          <g key={i} opacity={v > 0 ? 1 : 0}>
            <path d={`M${p} 190 L${p + (q - p) * v} 190`} stroke={C.gold} strokeWidth="8" strokeDasharray="3 18" strokeLinecap="round" />
            {v > 0.95 && <path d={out ? `M${q + 20} 174 L${q} 190 L${q + 20} 206` : `M${q - 20} 174 L${q} 190 L${q - 20} 206`} fill="none" stroke={C.amber} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />}
            {!s.files && <circle cx={p + (q - p) * flow} cy={190} r={13} fill={C.amber} />}
            <Txt x={(a + b) / 2} y={n === 2 ? 140 : 80} s={n === 2 ? 27 : 24} c={C.amber}>{label}</Txt>
          </g>
        );
      })}
      {s.files?.map((f, i) => {
        const v = ease(t, D * 0.25 + i * 0.5, D * 0.25 + i * 0.5 + 1.6);
        const x = x0 + gap - 150 + (-(gap - 330) + i * 0) * v + (i - 1.5) * 22 * 0;
        const tx = x0 + gap - 160 - (gap - 320) * (1 - i * 0.28) * v;
        return (
          <g key={f} opacity={v > 0 ? 1 : 0} transform={`translate(${tx} ${226 + Math.sin(i) * 4})`}>
            <rect x={-46} y={0} width={92} height={48} rx={10} fill={C.gold} stroke={C.ink} strokeWidth="3" />
            <Txt x={0} y={32} s={22}>{f}</Txt>
          </g>
        );
      })}
    </Over>
  );
}

function CardsScene({ s, D, at }) {
  const t = useT();
  const n = s.items.length;
  const w = n > 5 ? 182 : s.small ? 215 : 260;
  const x0 = 640 - (n * (w + 20) - 20) / 2;
  return (
    <Over>
      {s.items.map(([icon, label, re], i) => {
        const when = Math.min(at(re, D * (0.12 + (0.75 * i) / n)) + (/backups/.test(String(re)) ? i * 0.5 : 0), D - 0.6);
        const v = ease(t, when, when + 0.4);
        return (
          <g key={label} opacity={0.18 + 0.82 * v} transform={`translate(${x0 + i * (w + 20)} ${70 + (1 - v) * 20})`}>
            <rect width={w} height={270} rx={26} fill={C.white} stroke={v > 0.5 ? C.gold : C.line} strokeWidth="6" />
            <Icon k={icon} x={w / 2 - 56} y={44} s={1.12} />
            <Txt x={w / 2} y={226} s={Math.min(29, (w - 24) / (label.length * 0.56))}>{label}</Txt>
            {s.fix && v > 0.9 && (
              <g transform={`translate(${w - 22} 18)`}>
                <circle r={25} fill={C.green} />
                <path d="M-11 0 L-3 9 L12 -9" fill="none" stroke={C.white} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}
    </Over>
  );
}

/** Pieces of code, each lighting up with its name under it. */
function PartsScene({ s, D, at, url = false }) {
  const t = useT();
  const named = s.parts.filter((p) => p[1]);
  const times = s.parts.map(([, , re], i) => Math.min(at(re, D * (0.15 + (0.6 * i) / s.parts.length)), D - 1));
  const total = s.parts.reduce((k, p) => k + p[0].length, 0);
  const size = Math.min(76, 1120 / (total * 0.6));
  const all = ease(t, Math.max(...times) + 0.6, Math.max(...times) + 1.1);
  const tint = [C.gold, '#8fc9a4', '#8fbde8', '#e8a0a0'];
  return (
    <>
      <div style={{ position: 'absolute', top: 90, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', fontFamily: MONO, fontSize: size, fontWeight: 700 }}>
        {s.parts.map(([txt, name], i) => {
          const v = ease(t, times[i], times[i] + 0.35);
          const k = named.findIndex((p) => p[0] === txt && p[1] === name);
          return (
            <div key={i} style={{ position: 'relative', whiteSpace: 'pre', padding: name ? '10px 14px' : '10px 2px', margin: name ? '0 5px' : 0, borderRadius: 16, background: name && v > 0.1 ? tint[k % 4] : 'transparent', opacity: 0.35 + 0.65 * v }}>
              {txt}
              {name && (
                <div style={{ position: 'absolute', top: size * 1.2 + 34 + (total > 22 || named.length > 3 ? (k % 2) * 46 : 0), left: '50%', transform: 'translateX(-50%)', fontFamily: 'Inter', fontSize: 25, opacity: v, whiteSpace: 'nowrap' }}>{name}</div>
              )}
            </div>
          );
        })}
      </div>
      {s.whole && <div style={{ position: 'absolute', top: 336, left: 0, right: 0, textAlign: 'center', fontFamily: 'Inter', fontWeight: 700, fontSize: 30, color: C.amber, opacity: all }}>= {s.whole}</div>}
    </>
  );
}

function HouseScene({ D, at }) {
  const t = useT();
  const w = ease(t, at(/walls|^HTML/i, D * 0.2), at(/walls|^HTML/i, D * 0.2) + 0.8);
  const p = ease(t, at(/paint|^CSS/i, D * 0.5), at(/paint|^CSS/i, D * 0.5) + 0.8);
  const j = ease(t, at(/lights|javascript/i, D * 0.75), at(/lights|javascript/i, D * 0.75) + 0.8);
  return (
    <Over>
      <g transform="translate(140 10)" opacity={0.15 + 0.85 * w}>
        <path d="M60 170 L250 30 L440 170 Z" fill={p > 0.3 ? C.amber : C.white} stroke={C.ink} strokeWidth="7" strokeLinejoin="round" />
        <rect x={90} y={170} width={320} height={220} fill={p > 0.3 ? C.gold : C.white} stroke={C.ink} strokeWidth="7" />
        <rect x={130} y={210} width={84} height={76} fill={j > 0.3 ? '#fff3b0' : '#9aa4ad'} stroke={C.ink} strokeWidth="6" />
        {j > 0.3 && <circle cx={172} cy={248} r={72} fill="#fff3b0" opacity={0.45} />}
        <rect x={290} y={240} width={80 - 42 * j} height={150} fill={p > 0.3 ? '#7a4a1e' : C.cream} stroke={C.ink} strokeWidth="6" />
        {j > 0.2 && <rect x={290 + 80 - 42 * j} y={240} width={42 * j} height={150} fill="#3a2a18" />}
      </g>
      {[['HTML', 'walls and rooms', w], ['CSS', 'the paint', p], ['JavaScript', 'lights and doors that work', j]].map(([a, b, v], i) => (
        <g key={a} opacity={0.15 + 0.85 * v} transform={`translate(690 ${60 + i * 120})`}>
          <rect width={460} height={96} rx={22} fill={C.white} stroke={v > 0.5 ? C.gold : C.line} strokeWidth="6" />
          <Txt x={28} y={44} s={32} a="start" f="Fraunces">{a}</Txt>
          <Txt x={28} y={76} s={23} w={500} a="start">{b}</Txt>
        </g>
      ))}
    </Over>
  );
}

function TreeScene({ s, D, at }) {
  const t = useT();
  let prev = 0;
  return (
    <div style={{ position: 'absolute', left: 260, top: 4, width: 760, height: 410, boxSizing: 'border-box', background: C.white, border: `4px solid ${C.line}`, borderRadius: 22, padding: '18px 34px' }}>
      {s.rows.map(([depth, kind, name, re, note], i) => {
        const even = 0.3 + (i * D * 0.75) / s.rows.length;
        const when = Math.min(Math.max(re ? at(re, even) : Math.min(even, 0.3 + i * 0.3), prev + 0.15), D - 0.7);
        prev = when;
        const v = ease(t, when, when + 0.35);
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 360 / Math.max(6, s.rows.length), marginLeft: depth * 60, opacity: v, transform: `translateX(${(1 - v) * -20}px)` }}>
            <svg width="44" height="44" viewBox="0 0 100 100">{ICON[kind]}</svg>
            <span style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, color: C.ink }}>{name}</span>
            {note && <span style={{ fontFamily: 'Inter', fontSize: 21, fontWeight: 600, color: C.amber }}>{note}</span>}
          </div>
        );
      })}
    </div>
  );
}
function NamesScene({ s, D }) {
  const t = useT();
  return (
    <Over>
      {s.rows.map(([a, b], i) => {
        const v = ease(t, 0.4 + (i * D * 0.6) / 3, 0.8 + (i * D * 0.6) / 3);
        const g = ease(t, 1.2 + (i * D * 0.6) / 3, 1.6 + (i * D * 0.6) / 3);
        return (
          <g key={a} transform={`translate(150 ${40 + i * 124})`}>
            <g opacity={v}>
              <rect width={420} height={92} rx={20} fill={C.white} stroke={C.line} strokeWidth="5" />
              <Txt x={210} y={58} s={32} f={MONO} c={RED}>{a}</Txt>
            </g>
            <g opacity={g}>
              <path d="M446 46 h70 m-20 -18 l20 18 l-20 18" fill="none" stroke={C.amber} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <rect x={550} width={420} height={92} rx={20} fill={C.white} stroke={C.green} strokeWidth="5" />
              <Txt x={760} y={58} s={32} f={MONO}>{b}</Txt>
            </g>
          </g>
        );
      })}
    </Over>
  );
}
function BoxesScene({ s, D, at }) {
  const t = useT();
  const ch = at(s.change[2], D * 0.8);
  return (
    <Over>
      {s.boxes.map(([kw, name, val, re], i) => {
        const when = at(re, D * (0.35 + i * 0.25));
        const v = ease(t, Math.min(when, D - 1.2), Math.min(when, D - 1.2) + 0.5);
        const now = name === s.change[0] && t > Math.min(Math.max(ch, when + 0.9), D - 0.8) ? s.change[1] : val;
        return (
          <g key={name} opacity={0.2 + 0.8 * v} transform={`translate(${210 + i * 480} 50)`}>
            <path d="M0 110 L60 70 H320 L380 110 V320 H0 Z" fill={i ? '#f1c777' : C.gold} stroke={C.ink} strokeWidth="6" strokeLinejoin="round" />
            <rect x={70} y={150} width={240} height={110} rx={14} fill={C.white} stroke={C.ink} strokeWidth="5" />
            <Txt x={190} y={228} s={64}>{now}</Txt>
            <Txt x={190} y={300} s={30} f={MONO}>{name}</Txt>
            <Txt x={190} y={46} s={32} c={C.amber}>{kw}: {i ? 'can change' : 'will not change'}</Txt>
          </g>
        );
      })}
    </Over>
  );
}
function ForkScene({ D, at }) {
  const t = useT();
  const a = ease(t, 0.3, 1.2);
  const b = ease(t, at(/hundred/i, D * 0.5), at(/hundred/i, D * 0.5) + 0.8);
  const y = ease(t, at(/discount/i, D * 0.75), at(/discount/i, D * 0.75) + 0.5);
  return (
    <Over>
      <path d="M120 210 H420" stroke="#8d8576" strokeWidth="64" strokeLinecap="round" opacity={a} />
      <path d="M420 210 Q560 90 860 90" stroke={C.green} strokeWidth="64" fill="none" strokeLinecap="round" opacity={0.25 + 0.75 * b} />
      <path d="M420 210 Q560 330 860 330" stroke="#b9ad98" strokeWidth="64" fill="none" strokeLinecap="round" opacity={0.25 + 0.75 * b} />
      <rect x={180} y={166} width={330} height={88} rx={20} fill={C.ink} />
      <Txt x={345} y={220} s={32} f={MONO} c={C.gold}>pages &gt;= 100 ?</Txt>
      <Txt x={700} y={112} s={26} c={C.white}>if: yes</Txt>
      <Txt x={700} y={338} s={26}>else: no</Txt>
      <g opacity={0.2 + 0.8 * y}>
        <rect x={880} y={44} width={290} height={94} rx={22} fill={C.white} stroke={C.green} strokeWidth="6" />
        <Txt x={1025} y={103} s={32}>10% off</Txt>
      </g>
      <g opacity={0.2 + 0.8 * b}>
        <rect x={880} y={284} width={290} height={94} rx={22} fill={C.white} stroke={C.line} strokeWidth="6" />
        <Txt x={1025} y={343} s={32}>Full price</Txt>
      </g>
    </Over>
  );
}
function ScoreScene({ D, at }) {
  const t = useT();
  return (
    <Over>
      {[['Accessibility', 98, /accessib/i], ['Speed', 94, /speed/i]].map(([name, n, re], i) => {
        const when = Math.min(at(re, D * (0.4 + i * 0.25)) - 0.6, D - 1.8);
        const v = ease(t, when, when + 1.4);
        const len = 2 * Math.PI * 110;
        return (
          <g key={name} transform={`translate(${430 + i * 420} 170)`}>
            <circle r={110} fill={C.white} stroke={C.line} strokeWidth="24" />
            <circle r={110} fill="none" stroke={C.green} strokeWidth="24" strokeLinecap="round" strokeDasharray={`${((len * n) / 100) * v} ${len}`} transform="rotate(-90)" opacity={v > 0 ? 1 : 0} />
            <Txt x={0} y={24} s={70}>{Math.round(n * v)}</Txt>
            <Txt x={0} y={180} s={30}>{name}</Txt>
          </g>
        );
      })}
    </Over>
  );
}
function PhonesScene({ s, D }) {
  const t = useT();
  return (
    <>
      {[0, 1, 2].map((i) => {
        const v = ease(t, 0.3 + i * D * 0.2, 0.9 + i * D * 0.2);
        return (
          <div key={i} style={{ position: 'absolute', left: 0, top: (1 - v) * 50, opacity: v }}>
            <Device dev="phone" x={110 + i * 350} w={360} h={350} html={s.html} />
          </div>
        );
      })}
      <div style={{ position: 'absolute', top: 372, left: 0, right: 0, textAlign: 'center', fontFamily: MONO, fontSize: 30, fontWeight: 700, color: C.amber }}>{s.url}</div>
    </>
  );
}

const KINDS = { code: CodeScene, view: ViewScene, cmp: CmpScene, flow: FlowScene, cards: CardsScene, parts: PartsScene, url: PartsScene, house: HouseScene, tree: TreeScene, names: NamesScene, boxes: BoxesScene, fork: ForkScene, score: ScoreScene, phones: PhonesScene };

export function WebVisual({ id, D, at }) {
  const s = WEB[id] ?? LIFE[id];
  const Scene = KINDS[s.k];
  return (
    <div style={{ position: 'relative', height: 420, width: 1280 }}>
      <Scene s={s} D={D} at={at} />
    </div>
  );
}
