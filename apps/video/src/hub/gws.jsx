// Google Workspace scenes for lesson videos. A scene's "Image:" line describes the action on
// screen, e.g. "Sheets: =SUM(D2:D5) is typed in D6, Enter, the total appears, highlight: the total".
// The actions are found in that text, in order; each gets its own moment in the scene; the
// pointer moves, a label names the action, and the drawn app changes (using the lesson's own
// practice data, so learners see the same sheet/document/slides they will use).
import React from 'react';
import { interpolate } from 'remotion';
import { C, clamp, ease, useT } from './kit';
import { display } from './formula.mjs';

const F = 'Inter';
const APPC = { drive: '#1a73e8', docs: '#4285f4', sheets: '#0f9d58', slides: '#f4b400', forms: '#7248b9', calendar: '#1a73e8', gmail: '#d93025' };
const NAME = { drive: 'Drive', docs: 'Docs', sheets: 'Sheets', slides: 'Slides', forms: 'Forms', calendar: 'Calendar', gmail: 'Gmail' };
const W = 1000, H = 400;

// ---------------------------------------------------------------- action finding
const ACTIONS = [
  // [regex, kind]  (global, case-insensitive; group 1/2 are the arguments)
  [/=([A-Z]+\([^)]*\)|[A-Z]\d+\s*[*+\-/]\s*[A-Z0-9]+(?:\s*[*+\-/]\s*[A-Z0-9]+)*|[\d.]+\s*\*\s*[\d.]+)/g, 'formula'],
  [/\b([A-Z]\d+) changes from ([\d,]+) to ([\d,]+)/g, 'change'],
  [/\bclicks? (?:cell )?([A-Z]\d+)\b/g, 'select'],
  [/\bdrags? (?:the )?fill handle|drags? .{0,20}(?:down|handle)/gi, 'fill'],
  [/\bdrags? ([A-Z][\w .'-]+?) (?:onto|into|to|before) (?:the )?([A-Z][\w .'-]+?)(?= folder|,|$| so)/g, 'drag'],
  [/\bright-clicks? ([A-Z][\w .'-]+?)(?=,|$)/g, 'rightclick'],
  [/\bis typed:? ([^,]+?)(?=,|$)/gi, 'type'],
  [/\b(?:types|typed|named|are typed)\s+(?!=)([^,]+?)(?=, then|,|$| at the| in the| and press)/gi, 'type'],
  [/\b([^,]+?) is typed(?=,|$| at | in )/gi, 'typed'],
  [/\bclicks (B)\b|\b(bulleted list|bullet list|heading [12]|suggesting mode|suggesting|add comment|comment|insert table|table)\b/gi, 'menu'],
  [/\bchooses? ([^,]+?)(?=,|$)/gi, 'choose'],
  [/\b(New|Data|Insert|Format|File|View|Share|Send|Search|Layout|Responses|Create|Compose|Reply all|Reply|Label|Present(?:er view)?|Slideshow|Version history|Download|Restore|Preview|Accept|Theme|Link to Sheets|Sort range|Create a filter|Remove filter|Pivot table|Chart|Conditional formatting|Folder|File upload|Rename|Bold|Heading [12]|Bulleted list|Bullets?|Suggesting|Comment|Table|Image|Required|Never|Sign out|Sign in|Next|Save|Copy|Shorten)\b/g, 'menu'],
  [/\b(sorts?|sorted|Z to A|A to Z|biggest first)\b/gi, 'sort'],
  [/\b(?:unticks all but|show only|only) ([A-Z][\w ]*?)(?=,|$| rows| remain)/g, 'filter'],
  [/\b(column chart|bar chart|pie chart|chart grows|a chart)\b/gi, 'chart'],
  [/\b(KSh|currency|Kenyan Shillings)\b/gi, 'money'],
  [/\b(freeze|frozen)\b/gi, 'freeze'],
  [/\b(turns? red|red|conditional)\b/gi, 'red'],
  [/\b(pivot)\b/gi, 'pivot'],
  [/\b(\+|plus)\s*(?:three|3) times|\bclicks \+/gi, 'plus'],
  [/\b([\w.]+@example\.com)\b/g, 'email'],
  [/\bhighlight(?:s|ed)?:\s*([^,]+)/gi, 'highlight'],
];

const MENU_ALIAS = { b: 'Bold', bold: 'Bold', 'bulleted list': 'Bulleted list', 'bullet list': 'Bulleted list', 'heading 1': 'Heading 1', 'heading 2': 'Heading 2', 'suggesting mode': 'Suggesting', suggesting: 'Suggesting', 'add comment': 'Comment', comment: 'Comment', 'insert table': 'Table', table: 'Table' };

export function findActions(text) {
  const found = [];
  for (const [re, kind] of ACTIONS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      let a = (m[1] ?? '').trim();
      if (kind === 'menu' && !a) a = (m[2] ?? '').trim();
      if (kind === 'menu') a = MENU_ALIAS[a.toLowerCase()] ?? a;
      if (kind === 'type' || kind === 'typed') a = a.replace(/^(the )?(name|title|question|first question|words?)\s+/i, '');
      found.push({ kind, at: m.index, end: m.index + m[0].length, raw: m[0], a, b: kind === 'menu' ? '' : (m[2] ?? '').trim(), c: (m[3] ?? '').trim() });
      if (m[0].length === 0) re.lastIndex++;
    }
  }
  // Keep the earliest, non-overlapping matches (a formula wins over "typed" around it).
  found.sort((x, y) => x.at - y.at || y.raw.length - x.raw.length);
  const out = [];
  for (const f of found) if (!out.some((o) => f.at < o.end && f.end > o.at)) out.push(f);
  return out;
}

/** Splits the scene into moments; returns the actions done so far and the one in progress. */
function useTimeline(actions, D, before = 0) {
  const t = useT();
  const n = Math.max(1, actions.length - before);
  const start = 0.6, span = Math.max(1.6, D * 0.8 - start);
  const slot = span / n;
  const i = Math.min(n - 1, Math.max(0, Math.floor((t - start) / slot)));
  const p = t < start ? 0 : ease(t, start + i * slot, start + i * slot + Math.min(0.9, slot * 0.7));
  // i counts from the first action of THIS scene; earlier scenes' actions (index < before) are done.
  return { t, i: t < start ? before - 1 : before + i, p: t < start ? 1 : p, slot, start, before };
}
/** This scene's text joined after the earlier scenes' text (same app), and how many actions came before. */
function useScript(text, prior, D) {
  const full = prior ? `${prior}, ${text}` : text;
  const actions = findActions(full);
  const before = prior ? findActions(prior).length : 0;
  return { full, actions, tl: useTimeline(actions, D, before) };
}

// ---------------------------------------------------------------- shared chrome
function Window({ app, title, menus = [], children, chip, pointer, toolbar }) {
  return (
    <div style={{ position: 'absolute', left: (1280 - W) / 2, top: 4, width: W, height: H, background: C.white, borderRadius: 18, border: `4px solid ${C.ink}`, overflow: 'hidden', boxShadow: '0 24px 60px rgba(23,20,15,0.18)', fontFamily: F }}>
      <div style={{ height: 50, display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', borderBottom: '1px solid #e3ddd0' }}>
        <span style={{ width: 30, height: 30, borderRadius: 7, background: APPC[app], color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{NAME[app][0]}</span>
        <span style={{ fontSize: 20, color: C.ink, flex: 1 }}>{title}</span>
        {app !== 'calendar' && app !== 'gmail' && <span style={{ background: '#1a73e8', color: '#fff', borderRadius: 18, padding: '6px 16px', fontSize: 15, fontWeight: 700 }}>Share</span>}
      </div>
      <div style={{ height: 36, display: 'flex', alignItems: 'center', gap: 18, padding: '0 16px', borderBottom: '1px solid #e3ddd0', fontSize: 15, color: '#3c4043' }}>
        {menus.map((m) => (
          <span key={m.name} style={{ padding: '3px 8px', borderRadius: 6, background: m.on ? '#e8f0fe' : 'transparent', color: m.on ? '#1967d2' : undefined, fontWeight: m.on ? 700 : 400 }}>
            {m.name}
          </span>
        ))}
        {toolbar}
      </div>
      <div style={{ position: 'absolute', top: 86, left: 0, right: 0, bottom: 0 }}>{children}</div>
      {chip && (
        <div style={{ position: 'absolute', right: 14, bottom: 14, maxWidth: 520, background: C.ink, color: C.white, borderRadius: 14, padding: '10px 16px', fontSize: 19, fontWeight: 700, opacity: chip.v, transform: `translateY(${(1 - chip.v) * 10}px)`, boxShadow: '0 8px 20px rgba(0,0,0,0.2)' }}>
          <span style={{ color: C.gold }}>▶ </span>
          {chip.text}
        </div>
      )}
      {pointer && <Arrow x={pointer.x} y={pointer.y} pressed={pointer.pressed} />}
    </div>
  );
}
function Arrow({ x, y, pressed = 0 }) {
  return (
    <svg width="36" height="46" viewBox="0 0 28 40" style={{ position: 'absolute', left: x, top: y, transform: `scale(${1 - pressed * 0.12})`, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.3))', zIndex: 20 }}>
      <path d="M0 0 L0 34 L9 26 L15 40 L21 37 L15 24 L27 24 Z" fill="#fff" stroke={C.ink} strokeWidth="2.6" strokeLinejoin="round" />
    </svg>
  );
}
const chipText = (a, text, next) => {
  const raw = text.slice(a.at, next ? next.at : text.length).replace(/^[,\s]+|[,\s]+$/g, '').replace(/\bhighlight:\s*/i, '');
  return raw.length > 60 ? `${raw.slice(0, 58)}…` : raw[0]?.toUpperCase() + raw.slice(1);
};
/** Pointer glides from the previous target to the current one, with a press at arrival. */
function pointerAt(tl, targets) {
  if (tl.i < (tl.before ?? 0)) return { x: W / 2, y: H - 60, pressed: 0 };
  const cur = targets[tl.i] ?? { x: W / 2, y: H / 2 };
  const prev = tl.i - 1 >= (tl.before ?? 0) ? targets[tl.i - 1] : { x: W / 2, y: H - 60 };
  const k = Math.min(1, tl.p * 1.6);
  return { x: prev.x + (cur.x - prev.x) * k, y: prev.y + (cur.y - prev.y) * k, pressed: tl.p > 0.6 && tl.p < 0.85 ? 1 : 0 };
}
const MENU_X = { File: 24, Edit: 70, View: 112, Insert: 160, Format: 222, Data: 290, New: 24, Layout: 120, Responses: 300 };

// ---------------------------------------------------------------- Sheets
function inferTarget(f, text) {
  const explicit = new RegExp(`=${f.a.replace(/[()*+.?^$|[\]\\]/g, '\\$&')}[^,]*? in ([A-Z]\\d+)|in ([A-Z]\\d+)[^,]*?=${f.a.replace(/[()*+.?^$|[\]\\]/g, '\\$&')}`).exec(text);
  if (explicit) return explicit[1] || explicit[2];
  const range = /([A-Z])(\d+):([A-Z])(\d+)/.exec(f.a);
  if (range) {
    const [, c1, r1, c2, r2] = range;
    if (c1 === c2) return `${c1}${Number(r2) + 1}`; // SUM(D2:D5) → D6
    return `${String.fromCharCode(c2.charCodeAt(0) + 1)}${r1}`; // AVERAGE(B2:D2) → E2
  }
  const refs = [...f.a.matchAll(/([A-Z])(\d+)/g)];
  if (refs.length) {
    const col = Math.max(...refs.map((r) => r[1].charCodeAt(0)));
    return `${String.fromCharCode(col + 1)}${refs[0][2]}`; // B2*C2 → D2
  }
  return null;
}

function SheetsView({ text: own, prior, data, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const rows0 = data?.rows?.length > 1 ? data.rows : [['Item', 'Price', 'Qty', 'Value'], ['Sugar 1kg', 180, 10, ''], ['Maize flour 2kg', 200, 8, ''], ['Soap', 70, 24, ''], ['Cooking oil 1L', 350, 6, '']];
  const grid = {};
  rows0.forEach((r, ri) => r.forEach((v, ci) => v !== '' && v != null && (grid[`${String.fromCharCode(65 + ci)}${ri + 1}`] = String(v))));
  const st = { sel: null, typing: null, money: false, freeze: false, red: false, sorted: null, filter: null, chart: null, pivot: false, hl: [], menu: null };
  const targets = [];
  const cellPos = (a) => {
    const c = a.charCodeAt(0) - 65, r = Number(a.slice(1));
    return { x: 60 + c * 150 + 70, y: 44 + (r - 1) * 32 + 18 };
  };
  let lastCell = null;
  actions.forEach((a, k) => {
    const doneNow = k < tl.i || (k === tl.i && tl.p > 0.85);
    const active = k === tl.i;
    let target = { x: W / 2, y: 180 };
    if (a.kind === 'formula') {
      const cell = inferTarget(a, text) ?? lastCell ?? 'D2';
      target = cellPos(cell);
      lastCell = cell;
      if (doneNow) grid[cell] = `=${a.a}`;
      if (active && !doneNow) st.typing = { cell, text: `=${a.a}`.slice(0, Math.ceil((a.a.length + 1) * Math.min(1, tl.p * 1.3))) };
      if (active || doneNow) st.sel = cell;
    } else if (a.kind === 'change' && doneNow) {
      grid[a.a] = a.c.replace(/,/g, '');
      st.sel = a.a;
      target = cellPos(a.a);
    } else if (a.kind === 'change') target = cellPos(a.a);
    else if (a.kind === 'select') {
      target = cellPos(a.a);
      if (doneNow || active) st.sel = a.a;
      lastCell = a.a;
    } else if (a.kind === 'fill' && doneNow) {
      const src = Object.keys(grid).filter((x) => grid[x].startsWith('=')).sort((x, y) => Number(x.slice(1)) - Number(y.slice(1)))[0];
      if (src) {
        const last = rows0.length;
        for (let r = Number(src.slice(1)) + 1; r <= last; r++) {
          if (!rows0[r - 1]?.[0]) continue;
          grid[`${src[0]}${r}`] = grid[src].replace(/([A-Z])(\d+)/g, (m, c, n) => `${c}${Number(n) + r - Number(src.slice(1))}`);
        }
      }
    } else if (a.kind === 'sort' && doneNow) st.sorted = /a to z/i.test(a.raw) ? 'asc' : 'desc';
    else if (a.kind === 'filter' && doneNow) st.filter = a.a;
    else if (a.kind === 'chart' && doneNow) st.chart = /pie/i.test(a.raw) ? 'pie' : 'column';
    else if (a.kind === 'money' && doneNow) st.money = true;
    else if (a.kind === 'freeze' && doneNow) st.freeze = true;
    else if (a.kind === 'red' && doneNow) st.red = true;
    else if (a.kind === 'pivot' && doneNow) st.pivot = true;
    else if (a.kind === 'menu') {
      target = { x: MENU_X[a.a] ?? 400, y: -18 };
      if (active) st.menu = a.a;
    } else if (a.kind === 'highlight' && (doneNow || active)) {
      st.hl = [...a.a.matchAll(/[A-Z]\d+/g)].map((m) => m[0]);
      if (!st.hl.length && lastCell) st.hl = [lastCell];
    }
    targets.push(target);
  });

  // Sort the data rows (keep the header), then filter.
  let rowOrder = rows0.map((_, i) => i + 1);
  if (st.sorted) {
    const numCol = [...'ABCDEF'].find((c) => rows0.slice(1).every((r) => typeof r[c.charCodeAt(0) - 65] === 'number')) ?? 'C';
    const body = rowOrder.slice(1).sort((x, y) => {
      const a = Number(display(grid, `${numCol}${x}`).value), b = Number(display(grid, `${numCol}${y}`).value);
      return st.sorted === 'asc' ? a - b : b - a;
    });
    rowOrder = [1, ...body];
  }
  if (st.filter) rowOrder = rowOrder.filter((r) => r === 1 || rows0[r - 1].some((v) => String(v).toLowerCase() === st.filter.toLowerCase()));
  const cols = Math.max(4, ...rows0.map((r) => r.length)) + 1;
  const visible = rowOrder.slice(0, 9);
  const pointer = pointerAt(tl, targets.map((p) => ({ x: p.x, y: p.y + 86 })));
  const cur = tl.i >= tl.before ? actions[tl.i] : null;
  const formulaBar = st.typing ? st.typing.text : st.sel ? grid[st.sel] ?? '' : '';
  const chartData = rows0.slice(1).map((r) => [String(r[0]), Number([...r].reverse().find((v) => typeof v === 'number') ?? 0)]).filter((d) => d[0]);
  const max = Math.max(1, ...chartData.map((d) => d[1]));

  return (
    <Window
      app="sheets"
      title={data?.title || 'Untitled spreadsheet'}
      menus={['File', 'Edit', 'View', 'Insert', 'Format', 'Data'].map((m) => ({ name: m, on: st.menu === m }))}
      chip={cur && { text: chipText(cur, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }}
      pointer={pointer}
    >
      <div style={{ height: 34, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', borderBottom: '1px solid #e3ddd0', fontSize: 16 }}>
        <span style={{ width: 52, textAlign: 'center', border: '1px solid #e3ddd0', borderRadius: 4, fontWeight: 700 }}>{st.typing?.cell ?? st.sel ?? 'A1'}</span>
        <i style={{ color: '#888' }}>fx</i>
        <span style={{ fontFamily: 'monospace', fontSize: 17 }}>{formulaBar}</span>
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 16, marginLeft: 10 }}>
          <tbody>
            <tr>
              <td style={{ width: 40, background: '#f8f9fa', border: '1px solid #e3ddd0' }} />
              {Array.from({ length: cols }, (_, c) => (
                <td key={c} style={{ width: 150, background: '#f8f9fa', border: '1px solid #e3ddd0', textAlign: 'center', color: '#666', fontSize: 14 }}>
                  {String.fromCharCode(65 + c)}
                </td>
              ))}
            </tr>
            {visible.map((r, vi) => (
              <tr key={r} style={{ height: 32, boxShadow: st.freeze && vi === 0 ? '0 3px 0 #9aa0a6' : undefined }}>
                <td style={{ background: '#f8f9fa', border: '1px solid #e3ddd0', textAlign: 'center', color: '#666', fontSize: 14 }}>{vi + 1}</td>
                {Array.from({ length: cols }, (_, c) => {
                  const a = `${String.fromCharCode(65 + c)}${r}`;
                  const shownAddr = `${String.fromCharCode(65 + c)}${vi + 1}`;
                  const d = st.typing?.cell === shownAddr ? { text: st.typing.text, value: '' } : display(grid, a);
                  const num = typeof d.value === 'number';
                  const red = st.red && /not paid/i.test(String(d.value));
                  const hl = st.hl.includes(shownAddr);
                  const sel = st.sel === shownAddr || st.typing?.cell === shownAddr;
                  return (
                    <td key={c} style={{ border: '1px solid #e3ddd0', padding: '0 8px', textAlign: num ? 'right' : 'left', fontWeight: r === 1 ? 700 : 400, background: red ? '#fde2e1' : hl ? 'rgba(232,169,60,0.35)' : undefined, color: red ? '#c0392b' : C.ink, outline: sel ? '3px solid #1a73e8' : hl ? `3px solid ${C.gold}` : undefined, outlineOffset: -2, whiteSpace: 'nowrap', fontFamily: st.typing?.cell === shownAddr ? 'monospace' : F }}>
                      {num && st.money && r > 1 ? `KSh ${Number(d.value).toLocaleString('en-US')}` : d.text}
                      {r === 1 && st.filter && d.text && <span style={{ color: '#0f9d58', fontSize: 12, marginLeft: 6 }}>▼</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {st.chart && (
          <div style={{ width: 230, marginTop: 8, padding: 10, border: '1px solid #e3ddd0', borderRadius: 10, opacity: 1 }}>
            {st.chart === 'pie' ? (
              <svg viewBox="-1 -1 2 2" width="200" height="200" style={{ transform: 'rotate(-90deg)' }}>
                {(() => {
                  const total = chartData.reduce((s, d) => s + d[1], 0) || 1;
                  let acc = 0;
                  return chartData.map(([l, v], i) => {
                    const a0 = (acc / total) * 2 * Math.PI;
                    acc += v;
                    const a1 = (acc / total) * 2 * Math.PI;
                    return <path key={l} d={`M0 0 L${Math.cos(a0)} ${Math.sin(a0)} A1 1 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${Math.cos(a1)} ${Math.sin(a1)} Z`} fill={['#4285f4', '#ea4335', '#fbbc04', '#34a853', '#ff6d01'][i % 5]} />;
                  });
                })()}
              </svg>
            ) : (
              <div style={{ height: 190, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                {chartData.map(([l, v]) => (
                  <div key={l} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: '100%', height: (v / max) * 160, background: '#4285f4', borderRadius: '4px 4px 0 0' }} />
                    <span style={{ fontSize: 11, textAlign: 'center' }}>{l.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {st.pivot && (
          <div style={{ marginTop: 8, padding: 10, border: '2px solid #0f9d58', borderRadius: 10, fontSize: 15 }}>
            <b>Pivot table</b>
            {(() => {
              const tot = {};
              rows0.slice(1).forEach((r) => (tot[r[1]] = (tot[r[1]] ?? 0) + Number(r[2] || 0)));
              return Object.entries(tot).map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 20 }}>
                  <span>{k}</span>
                  <b>{v.toLocaleString('en-US')}</b>
                </div>
              ));
            })()}
          </div>
        )}
      </div>
    </Window>
  );
}

// ---------------------------------------------------------------- Docs
function DocsView({ text: own, prior, data, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const lines = (data?.text?.length ? data.text : ['']).map((t) => ({ text: String(t), style: 'normal', bold: false, bullet: false }));
  const st = { menu: null, comment: false, suggesting: false, table: false, image: false, pdf: false, saved: false };
  const targets = [];
  const pick = (s) => {
    const l = s.toLowerCase();
    return lines.find((x) => x.text && l.includes(x.text.toLowerCase())) ?? lines.find((x) => x.text && x.text.toLowerCase().split(' ').some((w) => w.length > 4 && l.includes(w))) ?? lines[0];
  };
  actions.forEach((a, k) => {
    const doneNow = k < tl.i || (k === tl.i && tl.p > 0.85);
    const active = k === tl.i;
    let target = { x: 400, y: 120 };
    const scope = text.slice(Math.max(0, a.at - 60), a.end + 40);
    if (a.kind === 'type' || a.kind === 'typed') {
      const val = a.a.replace(/^["“]|["”]$/g, '');
      const last = lines[lines.length - 1];
      const shown = active && !doneNow ? val.slice(0, Math.ceil(val.length * Math.min(1, tl.p * 1.3))) : val;
      if (doneNow || active) {
        if (!last.text || (active && last.text === shown.slice(0, last.text.length))) last.text = shown;
        else lines.push({ text: shown, style: 'normal', bold: false, bullet: false });
      }
      target = { x: 300, y: 60 + lines.length * 34 };
    } else if (a.kind === 'menu') {
      const m = a.a;
      target = { x: MENU_X[m] ?? 420, y: -18 };
      if (active) st.menu = m;
      if (doneNow) {
        if (/^Heading 1/.test(m)) Object.assign(pick(scope), { style: 'h1' });
        else if (/^Heading 2/.test(m)) lines.filter((x) => /^(about me|education|skills|experience)$/i.test(x.text)).forEach((x) => (x.style = 'h2'));
        else if (m === 'Bold') pick(scope).bold = true;
        else if (/^Bullet/.test(m)) lines.slice(-4).forEach((x) => (x.bullet = true));
        else if (m === 'Suggesting') st.suggesting = true;
        else if (m === 'Comment') st.comment = true;
        else if (m === 'Table') st.table = true;
        else if (m === 'Image') st.image = true;
        else if (m === 'Download') st.pdf = true;
        else if (m === 'Accept') st.suggesting = false;
      }
    } else if (a.kind === 'highlight' && (doneNow || active)) {
      if (/saved/i.test(a.a)) st.saved = true;
    }
    targets.push(target);
  });
  if (/saved to drive/i.test(text) && tl.i >= actions.length - 1) st.saved = true;
  const pointer = pointerAt(tl, targets.map((p) => ({ x: p.x, y: p.y + 86 })));
  const cur = tl.i >= tl.before ? actions[tl.i] : null;
  return (
    <Window
      app="docs"
      title={data?.document || 'Untitled document'}
      menus={['File', 'Edit', 'View', 'Insert', 'Format'].map((m) => ({ name: m, on: st.menu === m }))}
      toolbar={
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ color: st.saved ? '#188038' : '#888', fontWeight: st.saved ? 700 : 400, outline: st.saved ? `3px solid ${C.gold}` : undefined, borderRadius: 6, padding: '0 6px' }}>☁ Saved to Drive</span>
          <span style={{ padding: '2px 8px', borderRadius: 6, background: st.suggesting ? '#e6f4ea' : '#f1f3f4', color: st.suggesting ? '#137333' : '#444' }}>{st.suggesting ? '✍ Suggesting' : '✎ Editing'}</span>
        </span>
      }
      chip={cur && { text: chipText(cur, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }}
      pointer={pointer}
    >
      <div style={{ background: '#f8f9fa', position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', paddingTop: 12 }}>
        <div style={{ width: 640, background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.15)', padding: '20px 40px', overflow: 'hidden' }}>
          {lines.slice(0, 9).map((l, i) => (
            <div key={i} style={{ fontSize: l.style === 'h1' ? 30 : l.style === 'h2' ? 21 : 17, fontFamily: l.style === 'h1' ? 'Fraunces' : F, fontWeight: l.style !== 'normal' || l.bold ? 700 : 400, color: l.style === 'h2' ? '#174ea6' : C.ink, margin: '3px 0', display: 'flex', gap: 8 }}>
              {l.bullet && <span>•</span>}
              <span>{l.text || ' '}</span>
            </div>
          ))}
          {st.table && (
            <table style={{ borderCollapse: 'collapse', marginTop: 8, fontSize: 15 }}>
              <tbody>
                {[['Item', 'Price (KSh)'], ['Sugar 1kg', '180'], ['Maize flour 2kg', '200'], ['Soap', '70'], ['Cooking oil 1L', '350']].map((r, i) => (
                  <tr key={i}>{r.map((c) => <td key={c} style={{ border: '1px solid #9aa0a6', padding: '3px 14px', fontWeight: i === 0 ? 700 : 400 }}>{c}</td>)}</tr>
                ))}
              </tbody>
            </table>
          )}
          {st.image && <div style={{ marginTop: 8, height: 70, borderRadius: 8, background: 'linear-gradient(135deg,#f6e7c8,#e8a93c66)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>🖼 picture</div>}
        </div>
        {st.comment && <div style={{ position: 'absolute', right: 30, top: 60, width: 170, background: '#fef7e0', border: '2px solid #fbbc04', borderRadius: 10, padding: 10, fontSize: 14 }}>💬 Please add the date of the next meeting.</div>}
        {st.pdf && <div style={{ position: 'absolute', left: 30, bottom: 20, background: C.ink, color: '#fff', borderRadius: 10, padding: '8px 14px', fontSize: 15 }}>⬇ {data?.document || 'Document'}.pdf downloaded</div>}
      </div>
    </Window>
  );
}

// ---------------------------------------------------------------- Drive
function DriveView({ text: own, prior, data, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const items = [];
  for (const f of data?.folders ?? []) {
    if (typeof f === 'string') items.push({ name: f, kind: 'folder' });
    else {
      items.push({ name: f.name, kind: 'folder' });
    }
  }
  for (const f of data?.drive_files ?? []) items.push({ name: f, kind: 'doc' });
  const st = { menu: null, share: null, search: '', moved: [], newMenu: false };
  let pendingName = null;
  const targets = [];
  const posOf = (name) => {
    const i = items.findIndex((x) => x.name === name);
    return i < 0 ? { x: 500, y: 140 } : { x: 260 + (i % 4) * 180 + 60, y: 50 + Math.floor(i / 4) * 80 + 20 };
  };
  actions.forEach((a, k) => {
    const doneNow = k < tl.i || (k === tl.i && tl.p > 0.85);
    const active = k === tl.i;
    let target = { x: 500, y: 140 };
    if (a.kind === 'menu') {
      target = a.a === 'New' ? { x: 60, y: 20 } : a.a === 'Share' ? { x: 900, y: -55 } : { x: 120, y: 70 };
      if (active) st.menu = a.a;
      if (a.a === 'New' && (active || doneNow)) st.newMenu = true;
      if (['Folder', 'File upload'].includes(a.a) && doneNow) st.newMenu = false;
      if (a.a === 'Share' && (doneNow || active)) st.share = st.share ?? { email: /([\w.]+@example\.com)/.exec(text)?.[1] ?? 'mentor@example.com', role: /editor/i.test(own) ? 'Editor' : /commenter/i.test(own) ? 'Commenter' : 'Viewer' };
      if (a.a === 'Folder') pendingName = 'folder';
      if (a.a === 'Rename') pendingName = 'rename';
    } else if (a.kind === 'type' || a.kind === 'typed') {
      const val = a.a.replace(/^["“]|["”]$/g, '').replace(/\s+(appears?|disappears?|opens?|is typed|are typed)\b.*$/i, '');
      if (/@/.test(val)) {
        if (doneNow || active) st.share = { email: val, role: /editor/i.test(text) ? 'Editor' : 'Viewer' };
      } else if (/search/i.test(text.slice(Math.max(0, a.at - 40), a.at))) {
        if (doneNow || active) st.search = val;
      } else if (pendingName === 'rename' && doneNow) {
        const r = items.find((x) => /untitled/i.test(x.name)) ?? items[items.length - 1];
        if (r) r.name = val;
      } else if (doneNow && !items.some((x) => x.name === val)) items.push({ name: val, kind: pendingName === 'folder' || !/\./.test(val) ? 'folder' : 'file', fresh: true });
      target = posOf(val);
    } else if (a.kind === 'choose' && doneNow && /\.\w{3,4}$/.test(a.a)) {
      if (!items.some((x) => x.name === a.a)) items.push({ name: a.a, kind: 'file', fresh: true });
      target = posOf(a.a);
    } else if (a.kind === 'rightclick') {
      if (!items.some((x) => x.name === a.a)) items.push({ name: a.a, kind: 'doc' });
      target = posOf(a.a);
    } else if (a.kind === 'drag') {
      if (!items.some((x) => x.name === a.a)) items.push({ name: a.a, kind: 'file' });
      target = active && tl.p < 0.5 ? posOf(a.a) : posOf(a.b);
      if (doneNow) st.moved.push(a.a);
    } else if (a.kind === 'email' && (doneNow || active)) st.share = { email: a.a, role: /editor/i.test(text) ? 'Editor' : 'Viewer' };
    targets.push(target);
  });
  // "three folders appear: A, B, C"
  const appear = /appear[s]?:\s*(.+)$/i.exec(text);
  if (appear && tl.i >= actions.length - 1) appear[1].split(/,\s*/).forEach((n) => !items.some((x) => x.name === n.trim()) && items.push({ name: n.trim(), kind: 'folder', fresh: true }));
  const shown = items.filter((x) => !st.moved.includes(x.name) && (!st.search || x.name.toLowerCase().includes(st.search.toLowerCase())));
  const pointer = pointerAt(tl, targets.map((p) => ({ x: p.x, y: p.y + 86 })));
  const cur = tl.i >= tl.before ? actions[tl.i] : null;
  const icon = (kind) => ({ folder: ['#c97a2b', '▰'], doc: ['#4285f4', '≡'], file: ['#5f6368', '▤'] })[kind] ?? ['#4285f4', '≡'];
  return (
    <Window app="drive" title="My Drive" menus={[]} toolbar={<span style={{ background: '#f1f3f4', borderRadius: 20, padding: '4px 16px', minWidth: 260, color: st.search ? C.ink : '#888' }}>🔍 {st.search || 'Search in Drive'}</span>} chip={cur && { text: chipText(cur, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }} pointer={pointer}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 200, borderRight: '1px solid #eee7da', padding: 14 }}>
        <div style={{ display: 'inline-block', padding: '10px 20px', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.25)', fontWeight: 700, background: st.menu === 'New' ? '#e8f0fe' : '#fff' }}>＋ New</div>
        <div style={{ marginTop: 16, background: '#e8f0fe', color: '#1967d2', borderRadius: 16, padding: '6px 12px', fontWeight: 700 }}>My Drive</div>
        {st.newMenu && (
          <div style={{ position: 'absolute', left: 20, top: 58, width: 190, background: '#fff', borderRadius: 10, boxShadow: '0 6px 20px rgba(0,0,0,0.2)', padding: 6, zIndex: 5 }}>
            {['New folder', 'File upload', 'Google Docs', 'Google Sheets', 'Google Slides', 'Google Forms'].map((m) => (
              <div key={m} style={{ padding: '6px 10px', borderRadius: 6, background: (st.menu === 'Folder' && m === 'New folder') || (st.menu === 'File upload' && m === m) && m === 'File upload' ? '#e8f0fe' : undefined }}>{m}</div>
            ))}
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', left: 220, top: 14, right: 14, display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {shown.map((x) => {
          const [bg, ch] = icon(x.kind);
          return (
            <div key={x.name} style={{ width: 164, border: x.fresh ? `3px solid ${C.gold}` : '1px solid #e3ddd0', borderRadius: 12, padding: '12px 10px', display: 'flex', gap: 8, alignItems: 'center', fontSize: 15, background: '#fff' }}>
              <span style={{ width: 24, height: 24, borderRadius: 5, background: bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{ch}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name}</span>
            </div>
          );
        })}
      </div>
      {st.share && (
        <div style={{ position: 'absolute', left: 300, top: 60, width: 420, background: '#fff', borderRadius: 16, boxShadow: '0 12px 40px rgba(0,0,0,0.3)', padding: 18, fontSize: 16, zIndex: 6 }}>
          <b style={{ fontSize: 19 }}>Share</b>
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            <span style={{ flex: 1, border: '2px solid #1a73e8', borderRadius: 8, padding: '6px 10px' }}>{st.share.email}</span>
            <span style={{ border: '1px solid #ccc', borderRadius: 8, padding: '6px 10px', fontWeight: 700 }}>{st.share.role} ▾</span>
          </div>
          <div style={{ marginTop: 12, color: '#444' }}>General access: <b>{/to Restricted|Restricted/i.test(own) && tl.i >= actions.length - 1 ? 'Restricted' : /anyone/i.test(own) ? 'Anyone with the link' : 'Restricted'}</b></div>
        </div>
      )}
    </Window>
  );
}

// ---------------------------------------------------------------- Slides, Forms, Calendar, Gmail (lighter)
function SlidesView({ text: own, prior, data, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const slides = (data?.slides?.length ? data.slides : [data?.presentation ? data.presentation : '']).map((s) => ({ title: s, body: [] }));
  let cur = 0;
  const st = { menu: null, theme: false, notes: '', present: false, layout: false };
  const targets = [];
  actions.forEach((a, k) => {
    const doneNow = k < tl.i || (k === tl.i && tl.p > 0.85);
    const active = k === tl.i;
    let target = { x: 560, y: 120 };
    if (a.kind === 'plus') {
      target = { x: 40, y: -18 };
      if (doneNow) for (let i = 0; i < 3; i++) slides.push({ title: '', body: [] });
    } else if (a.kind === 'type' || a.kind === 'typed') {
      const val = a.a.replace(/^["“]|["”]$/g, '');
      if (doneNow || active) slides[cur].title = active && !doneNow ? val.slice(0, Math.ceil(val.length * Math.min(1, tl.p * 1.3))) : val;
    } else if (a.kind === 'menu') {
      target = { x: MENU_X[a.a] ?? 300, y: -18 };
      if (active) st.menu = a.a;
      if (doneNow && a.a === 'Theme') st.theme = true;
      if (doneNow && a.a === 'Layout') st.layout = true;
      if (doneNow && /Present|Slideshow/.test(a.a)) st.present = true;
    }
    targets.push(target);
  });
  const points = /points?:\s*(.+)$/i.exec(text);
  const slideNo = /slide (\d)/i.exec(text);
  if (slideNo) cur = Math.min(slides.length - 1, Number(slideNo[1]) - 1);
  const named = /slide (\d) ([A-Z][\w ]+?) with/.exec(text);
  if (named) {
    while (slides.length < Number(named[1])) slides.push({ title: '', body: [] });
    slides[Number(named[1]) - 1].title = named[2];
  }
  if (points && tl.i >= actions.length - 1) slides[Math.max(0, cur)].body = points[1].split(/,\s*|\s+and\s+/);
  const bg = st.theme ? '#fbf6ec' : '#fff';
  const pointer = pointerAt(tl, targets.map((p) => ({ x: p.x, y: p.y + 86 })));
  const ca = tl.i >= tl.before ? actions[tl.i] : null;
  const s = slides[cur] ?? slides[0];
  return (
    <Window app="slides" title={data?.presentation || 'Our Youth Group'} menus={['＋', 'File', 'Insert', 'Layout', 'Theme', 'Slideshow'].map((m) => ({ name: m, on: st.menu === m }))} chip={ca && { text: chipText(ca, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }} pointer={pointer}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 150, borderRight: '1px solid #e3ddd0', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {slides.slice(0, 5).map((x, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, fontSize: 12 }}>
            <span>{i + 1}</span>
            <div style={{ flex: 1, height: 52, border: `2px solid ${i === cur ? '#f4b400' : '#e3ddd0'}`, borderRadius: 4, background: bg, padding: 4, fontWeight: 700, overflow: 'hidden' }}>{x.title}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 190, top: 16, width: 620, height: 270, background: st.present ? C.ink : bg, color: st.present ? '#fff' : C.ink, boxShadow: '0 2px 8px rgba(0,0,0,0.2)', padding: 26 }}>
        <div style={{ fontSize: 34, fontWeight: 700, borderBottom: st.theme ? `4px solid ${C.amber}` : 'none', paddingBottom: 6, color: s.title ? undefined : '#aaa' }}>{s.title || 'Click to add title'}</div>
        <ul style={{ marginTop: 14, fontSize: 22 }}>
          {s.body.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </div>
    </Window>
  );
}

function FormsView({ text: own, prior, data, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const st = { title: data?.form || '', qs: data?.form ? ['Your first name', 'Which activity do you like most?', 'Which day suits you best?'] : [], required: false, responses: false, menu: null, link: false };
  const targets = [];
  actions.forEach((a, k) => {
    const doneNow = k < tl.i || (k === tl.i && tl.p > 0.85);
    const active = k === tl.i;
    let target = { x: 500, y: 140 };
    if (a.kind === 'type' || a.kind === 'typed') {
      const val = a.a.replace(/^["“]|["”]$/g, '');
      const v = active && !doneNow ? val.slice(0, Math.ceil(val.length * Math.min(1, tl.p * 1.3))) : val;
      if (doneNow || active) {
        if (!st.title && /title/i.test(text.slice(Math.max(0, a.at - 30), a.at + 5))) st.title = v;
        else if (!st.title && st.qs.length === 0 && /survey|form/i.test(val)) st.title = v;
        else if (doneNow || active) st.qs[st.qs.length && !doneNow ? st.qs.length - 1 : st.qs.length] = v;
      }
      target = { x: 400, y: 90 + st.qs.length * 60 };
    } else if (a.kind === 'menu') {
      if (active) st.menu = a.a;
      if (doneNow && a.a === 'Required') st.required = true;
      if (doneNow && a.a === 'Responses') st.responses = true;
      if (doneNow && /Copy|Shorten|Send/.test(a.a)) st.link = true;
      target = a.a === 'Responses' ? { x: 560, y: -18 } : a.a === 'Required' ? { x: 820, y: 200 } : { x: 900, y: -55 };
    }
    targets.push(target);
  });
  const pointer = pointerAt(tl, targets.map((p) => ({ x: p.x, y: p.y + 86 })));
  const ca = tl.i >= tl.before ? actions[tl.i] : null;
  const resp = (data?.responses ?? []).map((r) => r[1]);
  const counts = [...new Set(resp)].map((v) => [v, resp.filter((x) => x === v).length]).sort((a, b) => b[1] - a[1]);
  return (
    <Window app="forms" title={st.title || 'Untitled form'} menus={[{ name: 'Questions', on: !st.responses }, { name: `Responses (${resp.length})`, on: st.responses }]} chip={ca && { text: chipText(ca, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }} pointer={pointer}>
      <div style={{ position: 'absolute', inset: 0, background: '#f0ebf8', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, paddingTop: 12 }}>
        {st.responses && counts.length ? (
          <div style={{ width: 600, background: '#fff', borderRadius: 12, padding: 18 }}>
            <b>Which activity do you like most?</b>
            {counts.map(([v, n]) => (
              <div key={v} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                <span style={{ width: 130 }}>{v}</span>
                <span style={{ height: 18, width: n * 70, background: '#7248b9', borderRadius: 4 }} />
                <span>{n}</span>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div style={{ width: 600, background: '#fff', borderRadius: 12, borderTop: '8px solid #7248b9', padding: '12px 18px', fontSize: 24 }}>{st.title || 'Untitled form'}</div>
            {st.qs.slice(0, 3).map((q, i) => (
              <div key={i} style={{ width: 600, background: '#fff', borderRadius: 12, padding: '12px 18px', fontSize: 18 }}>
                {q} {st.required && i === 1 && <span style={{ color: '#d93025' }}>*</span>}
                <div style={{ fontSize: 14, color: '#888', marginTop: 4 }}>{i === 0 ? 'Short answer text' : '○ Option'}</div>
              </div>
            ))}
          </>
        )}
        {st.link && <div style={{ position: 'absolute', right: 30, top: 20, background: '#fff', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.2)', padding: 14, fontFamily: 'monospace' }}>🔗 forms.gle/Jua27xYz ✓ copied</div>}
      </div>
    </Window>
  );
}

function CalendarView({ text: own, prior, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const title = /(Chama meeting|Market clean-up day|Tree planting day|[A-Z][\w -]+ (?:meeting|day))/.exec(text)?.[1] ?? 'Chama meeting';
  const show = Math.max(0, tl.i) / Math.max(1, actions.length - 1);
  const fields = [
    ['Title', title],
    ['When', /(\d{1,2} \w+ \d{4}|Saturday[^,]*)/.exec(text)?.[1] ?? 'Saturday 5 December 2026, 2pm to 4pm'],
    ['Where', /location ([^,]+)/i.exec(text)?.[1] ?? 'Ogwedhi Primary School hall'],
    ['Guests', /([\w.]+@example\.com)/.exec(text)?.[1] ?? 'members@example.com'],
    ['Reminder', '1 day before'],
    ['Repeat', /monthly/i.test(text) ? 'Monthly' : 'Does not repeat'],
  ];
  const pointer = pointerAt(tl, actions.map((_, i) => ({ x: 560, y: 130 + (i % 6) * 40 })));
  const ca = tl.i >= tl.before ? actions[tl.i] : null;
  return (
    <Window app="calendar" title="Calendar · December 2026" menus={[{ name: '＋ Create', on: tl.i === 0 }]} chip={ca && { text: chipText(ca, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }} pointer={pointer}>
      <div style={{ position: 'absolute', left: 16, top: 12, display: 'grid', gridTemplateColumns: 'repeat(7, 56px)', gap: 2, fontSize: 13 }}>
        {Array.from({ length: 35 }, (_, i) => {
          const day = i - 0;
          const n = day >= 1 && day <= 31 ? day : '';
          const ev = n === 5 && show > 0.8;
          return (
            <div key={i} style={{ height: 52, background: '#fff', border: '1px solid #eee', padding: 2 }}>
              {n}
              {ev && <div style={{ background: '#1a73e8', color: '#fff', borderRadius: 3, fontSize: 9, padding: 1 }}>{title.split(' ')[0]}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 440, top: 14, width: 520, background: '#fff', borderRadius: 14, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', padding: 16, opacity: interpolate(tl.t, [0.4, 0.9], [0, 1], clamp) }}>
        {fields.map(([k, v], i) => (
          <div key={k} style={{ display: 'flex', gap: 10, fontSize: 17, padding: '5px 0', opacity: i <= Math.round(show * (fields.length - 1)) ? 1 : 0.25 }}>
            <b style={{ width: 90, color: '#5f6368' }}>{k}</b>
            <span>{v}</span>
          </div>
        ))}
      </div>
    </Window>
  );
}

function GmailView({ text: own, prior, data, D }) {
  const { full: text, actions, tl } = useScript(own, prior, D);
  const inbox = data?.inbox ?? [{ from: 'secretary@example.com', subject: 'Chama meeting on Saturday' }, { from: 'treasurer@example.com', subject: 'Chama contributions November' }, { from: 'jobs@example.com', subject: 'Thank you for your CV' }];
  const st = { search: '', label: false, compose: false, attach: false };
  actions.forEach((a, k) => {
    const doneNow = k < tl.i || (k === tl.i && tl.p > 0.85);
    if (!doneNow) return;
    if ((a.kind === 'type' || a.kind === 'typed') && /search/i.test(text)) st.search = a.a;
    if (a.kind === 'menu' && a.a === 'Label') st.label = true;
    if (a.kind === 'menu' && /Reply|Compose/.test(a.a)) st.compose = true;
    if (/drive/i.test(a.raw)) st.attach = true;
  });
  if (/label/i.test(text) && tl.i >= actions.length - 1) st.label = true;
  const list = inbox.filter((m) => !st.search || `${m.subject} ${m.from}`.toLowerCase().includes(st.search.toLowerCase()));
  const pointer = pointerAt(tl, actions.map((_, i) => ({ x: 300 + (i % 3) * 200, y: 120 + (i % 4) * 40 })));
  const ca = tl.i >= tl.before ? actions[tl.i] : null;
  return (
    <Window app="gmail" title="Inbox" menus={[]} toolbar={<span style={{ background: '#f1f3f4', borderRadius: 20, padding: '4px 16px', minWidth: 300 }}>🔍 {st.search || 'Search mail'}</span>} chip={ca && { text: chipText(ca, text, actions[tl.i + 1]), v: Math.min(1, tl.p * 3) }} pointer={pointer}>
      <div style={{ position: 'absolute', inset: 0 }}>
        {list.map((m) => (
          <div key={m.subject} style={{ display: 'flex', gap: 16, padding: '12px 20px', borderBottom: '1px solid #f1ece2', fontSize: 17 }}>
            <b style={{ width: 230 }}>{m.from}</b>
            {st.label && /chama/i.test(m.subject) && <span style={{ background: '#e8f0fe', borderRadius: 4, padding: '0 6px', fontSize: 14 }}>Chama</span>}
            <span>{m.subject}</span>
          </div>
        ))}
        {st.compose && (
          <div style={{ position: 'absolute', right: 20, bottom: 10, width: 420, background: '#fff', borderRadius: 12, boxShadow: '0 10px 30px rgba(0,0,0,0.25)', padding: 14, fontSize: 15 }}>
            <b>Reply all</b>
            <p style={{ margin: '6px 0' }}>Dear members, I will attend on Saturday. Kind regards, Achieng</p>
            {st.attach && <span style={{ background: '#e6f4ea', borderRadius: 6, padding: '2px 8px' }}>▲ Chama contributions 2026</span>}
          </div>
        )}
      </div>
    </Window>
  );
}

export function GwsScene({ visual, D }) {
  const props = { text: visual.text ?? '', prior: visual.prior ?? '', data: visual.data ?? {}, D };
  const banner = visual.practice;
  const body = (() => {
    switch (visual.app) {
      case 'sheets':
        return <SheetsView {...props} />;
      case 'docs':
        return <DocsView {...props} />;
      case 'drive':
        return <DriveView {...props} />;
      case 'slides':
        return <SlidesView {...props} />;
      case 'forms':
        return <FormsView {...props} />;
      case 'calendar':
        return <CalendarView {...props} />;
      default:
        return <GmailView {...props} />;
    }
  })();
  return (
    <div style={{ position: 'relative', width: 1280, height: 420 }}>
      {body}
      {banner && <PracticeBanner />}
    </div>
  );
}

function PracticeBanner() {
  const t = useT();
  const v = interpolate(t, [0.3, 0.8], [0, 1], clamp);
  return <div style={{ position: 'absolute', left: 140 + 20, top: 20, background: C.gold, color: C.ink, borderRadius: 999, padding: '8px 18px', fontFamily: F, fontWeight: 800, fontSize: 20, opacity: v, transform: `scale(${0.9 + 0.1 * v})` }}>Your turn: try it in the lesson ↓</div>;
}

