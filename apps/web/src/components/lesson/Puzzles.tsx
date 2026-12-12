'use client';

import { useMemo, useState } from 'react';
import type { Puzzle } from '@/lib/learn/blocks';

/** Learning games in a lesson: word search, crossword, put in order, match pairs, fill the gaps. */

// A random sequence fixed by the puzzle's own words, so the board is the same on every visit.
function seeded(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
function shuffle<T>(list: T[], rnd: () => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const clean = (w: string) => w.toUpperCase().replace(/[^A-Z]/g, '');
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

function Frame({ title, instructions, done, children, label }: { title?: string; instructions?: string; done: boolean; children: React.ReactNode; label: string }) {
  return (
    <section className="not-prose my-10 overflow-hidden rounded-[2rem] border-2 border-gold/60 bg-white">
      <div className="flex items-center gap-3 border-b border-border bg-gold/10 px-5 py-4 sm:px-7">
        <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-lg">
          🧩
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Puzzle · {label}</p>
          <p className="font-serif text-lg font-semibold leading-tight text-ink">{title || label}</p>
        </div>
        {done && <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Solved</span>}
      </div>
      {instructions && <p className="px-5 pt-5 text-[1.02rem] text-ink/80 sm:px-7">{instructions}</p>}
      <div className="p-5 sm:p-7">{children}</div>
    </section>
  );
}

// ------------------------------------------------------------------ word search
function WordSearch({ p }: { p: Extract<Puzzle, { kind: 'wordsearch' }> }) {
  const words = useMemo(() => p.words.map(clean).filter((w) => w.length > 1).slice(0, 14), [p.words]);
  const board = useMemo(() => {
    const rnd = seeded(words.join());
    const size = Math.min(14, Math.max(8, ...words.map((w) => w.length + 2)));
    const g: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
    const dirs = [
      [0, 1],
      [1, 0],
      [1, 1],
      [-1, 1],
    ];
    const placed: string[] = [];
    for (const w of [...words].sort((a, b) => b.length - a.length)) {
      for (let tries = 0; tries < 300; tries++) {
        const [dr, dc] = dirs[Math.floor(rnd() * dirs.length)];
        const r0 = Math.floor(rnd() * size);
        const c0 = Math.floor(rnd() * size);
        const cells = [...w].map((_, k) => [r0 + dr * k, c0 + dc * k]);
        if (cells.every(([r, c], k) => r >= 0 && c >= 0 && r < size && c < size && (!g[r][c] || g[r][c] === w[k]))) {
          cells.forEach(([r, c], k) => (g[r][c] = w[k]));
          placed.push(w);
          break;
        }
      }
    }
    const abc = 'ABCDEFGHIJKLMNOPRSTUWY';
    for (const row of g) for (let c = 0; c < size; c++) if (!row[c]) row[c] = abc[Math.floor(rnd() * abc.length)];
    return { g, size, placed };
  }, [words]);
  const [start, setStart] = useState<[number, number] | null>(null);
  const [found, setFound] = useState<{ w: string; cells: string[] }[]>([]);
  const [msg, setMsg] = useState('');
  const foundCells = new Set(found.flatMap((f) => f.cells));
  const tap = (r: number, c: number) => {
    if (!start) return setStart([r, c]);
    const [r0, c0] = start;
    setStart(null);
    const dr = Math.sign(r - r0);
    const dc = Math.sign(c - c0);
    const len = Math.max(Math.abs(r - r0), Math.abs(c - c0)) + 1;
    if (!(r0 === r || c0 === c || Math.abs(r - r0) === Math.abs(c - c0))) return setMsg('Choose the first and last letter of a word in a straight line.');
    const cells = Array.from({ length: len }, (_, k) => [r0 + dr * k, c0 + dc * k]);
    const letters = cells.map(([x, y]) => board.g[x][y]).join('');
    const hit = board.placed.find((w) => (w === letters || w === [...letters].reverse().join('')) && !found.some((f) => f.w === w));
    if (hit) {
      setFound([...found, { w: hit, cells: cells.map(([x, y]) => `${x},${y}`) }]);
      setMsg(`Found ${hit}!`);
    } else setMsg('Not a word from the list. Try again.');
  };
  const done = found.length === board.placed.length && board.placed.length > 0;
  return (
    <Frame title={p.title} instructions={p.instructions ?? 'Tap the first letter of a word, then its last letter.'} done={done} label="Word search">
      <div className="grid gap-5 md:grid-cols-[auto_1fr]">
        <div className="inline-grid w-fit select-none gap-0.5 rounded-xl bg-card p-2" style={{ gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))` }}>
          {board.g.flatMap((row, r) =>
            row.map((ch, c) => {
              const on = foundCells.has(`${r},${c}`);
              const sel = start && start[0] === r && start[1] === c;
              return (
                <button key={`${r},${c}`} type="button" onClick={() => tap(r, c)} className={`flex h-7 w-7 items-center justify-center rounded-md font-mono text-sm font-bold sm:h-8 sm:w-8 ${sel ? 'bg-ink text-gold' : on ? 'bg-gold text-ink' : 'bg-white text-ink hover:bg-gold/30'}`}>
                  {ch}
                </button>
              );
            }),
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Find these words</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {board.placed.map((w) => (
              <li key={w} className={`rounded-full px-3 py-1 text-sm font-semibold ${found.some((f) => f.w === w) ? 'bg-emerald-600 text-white line-through' : 'bg-card text-ink ring-1 ring-border'}`}>
                {w}
              </li>
            ))}
          </ul>
          {msg && <p className="mt-3 text-sm text-ink/70">{msg}</p>}
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ crossword
type Placed = { answer: string; clue: string; r: number; c: number; down: boolean; n: number };
function layout(entries: { answer: string; clue: string }[]) {
  const list = entries.map((e) => ({ ...e, answer: clean(e.answer) })).filter((e) => e.answer.length > 1).sort((a, b) => b.answer.length - a.answer.length);
  const cells = new Map<string, string>();
  const placed: Omit<Placed, 'n'>[] = [];
  const at = (r: number, c: number) => cells.get(`${r},${c}`);
  const fits = (w: string, r: number, c: number, down: boolean) => {
    const [dr, dc] = down ? [1, 0] : [0, 1];
    if (at(r - dr, c - dc) || at(r + dr * w.length, c + dc * w.length)) return false;
    let crosses = 0;
    for (let k = 0; k < w.length; k++) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      const cur = at(rr, cc);
      if (cur) {
        if (cur !== w[k]) return false;
        crosses++;
      } else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return false;
    }
    return crosses > 0;
  };
  const put = (w: (typeof list)[number], r: number, c: number, down: boolean) => {
    [...w.answer].forEach((ch, k) => cells.set(`${r + (down ? k : 0)},${c + (down ? 0 : k)}`, ch));
    placed.push({ answer: w.answer, clue: w.clue, r, c, down });
  };
  list.forEach((w, i) => {
    if (i === 0) return put(w, 0, 0, false);
    for (const p of placed)
      for (let a = 0; a < p.answer.length; a++)
        for (let b = 0; b < w.answer.length; b++) {
          if (p.answer[a] !== w.answer[b]) continue;
          const down = !p.down;
          const r = p.down ? p.r + a : p.r - b;
          const c = p.down ? p.c - b : p.c + a;
          if (fits(w.answer, r, c, down)) return put(w, r, c, down);
        }
    // No crossing found: on its own line below.
    const maxR = Math.max(...[...cells.keys()].map((k) => Number(k.split(',')[0])));
    const minC = Math.min(...[...cells.keys()].map((k) => Number(k.split(',')[1])));
    put(w, maxR + 2, minC, false);
  });
  const rs = [...cells.keys()].map((k) => Number(k.split(',')[0]));
  const cs = [...cells.keys()].map((k) => Number(k.split(',')[1]));
  const r0 = Math.min(...rs);
  const c0 = Math.min(...cs);
  const starts = [...new Set(placed.map((p) => `${p.r - r0},${p.c - c0}`))].sort((x, y) => {
    const [a, b] = x.split(',').map(Number);
    const [c, d] = y.split(',').map(Number);
    return a - c || b - d;
  });
  const words: Placed[] = placed.map((p) => ({ ...p, r: p.r - r0, c: p.c - c0, n: starts.indexOf(`${p.r - r0},${p.c - c0}`) + 1 }));
  const grid = new Map<string, string>();
  for (const [k, v] of cells) {
    const [r, c] = k.split(',').map(Number);
    grid.set(`${r - r0},${c - c0}`, v);
  }
  return { words, grid, rows: Math.max(...rs) - r0 + 1, cols: Math.max(...cs) - c0 + 1 };
}
function Crossword({ p }: { p: Extract<Puzzle, { kind: 'crossword' }> }) {
  const L = useMemo(() => layout(p.entries), [p.entries]);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const numberAt = new Map(L.words.map((w) => [`${w.r},${w.c}`, w.n]));
  const done = [...L.grid].every(([k, v]) => (vals[k] ?? '').toUpperCase() === v);
  return (
    <Frame title={p.title} instructions={p.instructions ?? 'Read the clues, then type one letter in each box.'} done={done} label="Crossword">
      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="overflow-x-auto">
          <div className="inline-grid gap-0.5" style={{ gridTemplateColumns: `repeat(${L.cols}, 2.1rem)` }}>
            {Array.from({ length: L.rows * L.cols }, (_, i) => {
              const k = `${Math.floor(i / L.cols)},${i % L.cols}`;
              const ans = L.grid.get(k);
              if (!ans) return <span key={k} className="h-[2.1rem] w-[2.1rem]" />;
              const v = vals[k] ?? '';
              const wrong = checked && v && v.toUpperCase() !== ans;
              return (
                <span key={k} className="relative">
                  {numberAt.has(k) && <span className="absolute left-0.5 top-0 text-[0.55rem] font-bold text-ink/60">{numberAt.get(k)}</span>}
                  <input
                    value={v}
                    maxLength={1}
                    aria-label={`Letter ${k}`}
                    onChange={(e) => setVals({ ...vals, [k]: e.target.value.slice(-1).toUpperCase() })}
                    className={`h-[2.1rem] w-[2.1rem] rounded-md border-2 text-center font-mono text-lg font-bold uppercase outline-none focus:border-gold ${wrong ? 'border-red-400 bg-red-50' : v && done ? 'border-emerald-400 bg-emerald-50' : 'border-ink/70 bg-white'}`}
                  />
                </span>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {(['Across', 'Down'] as const).map((dir) => (
            <div key={dir}>
              <p className="text-sm font-bold uppercase tracking-wide text-tan">{dir}</p>
              <ol className="mt-1 space-y-1 text-sm text-ink/85">
                {L.words
                  .filter((w) => w.down === (dir === 'Down'))
                  .sort((a, b) => a.n - b.n)
                  .map((w) => (
                    <li key={`${dir}${w.n}`}>
                      <b>{w.n}.</b> {w.clue} <span className="text-ink/45">({w.answer.length})</span>
                    </li>
                  ))}
              </ol>
            </div>
          ))}
          <button type="button" onClick={() => setChecked(true)} className="w-fit rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
            Check my letters
          </button>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ put in order
function Order({ p }: { p: Extract<Puzzle, { kind: 'order' }> }) {
  const [list, setList] = useState(() => {
    const s = shuffle(p.items, seeded(p.items.join()));
    return s.join() === p.items.join() && s.length > 1 ? [...s.slice(1), s[0]] : s;
  });
  const [checked, setChecked] = useState(false);
  const done = list.join('\u0001') === p.items.join('\u0001');
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const n = [...list];
    [n[i], n[j]] = [n[j], n[i]];
    setList(n);
    setChecked(false);
  };
  return (
    <Frame title={p.title} instructions={p.instructions ?? 'Put these in the right order with the arrows.'} done={done && checked} label="Put in order">
      <ol className="space-y-2">
        {list.map((it, i) => (
          <li key={it} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${checked ? (p.items[i] === it ? 'border-emerald-400 bg-emerald-50' : 'border-red-300 bg-red-50') : 'border-border bg-white'}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-gold">{i + 1}</span>
            <span className="flex-1 text-ink">{it}</span>
            <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="rounded-lg px-2 py-1 text-lg hover:bg-card">
              ↑
            </button>
            <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="rounded-lg px-2 py-1 text-lg hover:bg-card">
              ↓
            </button>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setChecked(true)} className="mt-4 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
        Check the order
      </button>
      {checked && <p className={`mt-3 text-sm font-semibold ${done ? 'text-emerald-700' : 'text-red-700'}`}>{done ? 'Perfect order!' : 'Not yet: the red ones are in the wrong place.'}</p>}
    </Frame>
  );
}

// ------------------------------------------------------------------ match pairs
function Match({ p }: { p: Extract<Puzzle, { kind: 'match' }> }) {
  const right = useMemo(() => shuffle(p.pairs.map((x) => x[1]), seeded(p.pairs.flat().join())), [p.pairs]);
  const [pick, setPick] = useState<number | null>(null);
  const [made, setMade] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');
  const done = p.pairs.every((x, i) => made[i] === x[1]);
  const usedRight = new Set(Object.values(made));
  return (
    <Frame title={p.title} instructions={p.instructions ?? 'Tap a word on the left, then its match on the right.'} done={done} label="Match the pairs">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {p.pairs.map(([l], i) => (
            <button key={l} type="button" onClick={() => setPick(i)} className={`block w-full rounded-2xl border-2 px-3 py-2 text-left text-sm font-semibold ${made[i] ? 'border-emerald-400 bg-emerald-50 text-emerald-900' : pick === i ? 'border-gold bg-gold/15 text-ink' : 'border-border bg-white text-ink'}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {right.map((r) => (
            <button
              key={r}
              type="button"
              disabled={usedRight.has(r)}
              onClick={() => {
                if (pick === null) return setMsg('First tap a word on the left.');
                if (p.pairs[pick][1] === r) {
                  setMade({ ...made, [pick]: r });
                  setMsg('A match!');
                } else setMsg('Not a match. Try another.');
                setPick(null);
              }}
              className={`block w-full rounded-2xl border-2 px-3 py-2 text-left text-sm ${usedRight.has(r) ? 'border-emerald-400 bg-emerald-50 text-emerald-900' : 'border-border bg-white text-ink hover:border-gold'}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      {msg && <p className="mt-3 text-sm text-ink/70">{msg}</p>}
    </Frame>
  );
}

// ------------------------------------------------------------------ fill the gaps
function Gaps({ p }: { p: Extract<Puzzle, { kind: 'gaps' }> }) {
  const parts = useMemo(() => p.text.split(/(\[[^\]]+\])/g), [p.text]);
  const answers = parts.filter((x) => /^\[.*\]$/.test(x)).map((x) => x.slice(1, -1).split('|').map(norm));
  const [vals, setVals] = useState<string[]>(() => answers.map(() => ''));
  const [checked, setChecked] = useState(false);
  const ok = (i: number) => answers[i].includes(norm(vals[i] ?? ''));
  const done = answers.length > 0 && answers.every((_, i) => ok(i));
  let g = -1;
  return (
    <Frame title={p.title} instructions={p.instructions ?? 'Type the missing word in each gap.'} done={done && checked} label="Fill the gaps">
      <p className="text-[1.05rem] leading-[2.4] text-ink">
        {parts.map((x, i) => {
          if (!/^\[.*\]$/.test(x)) return <span key={i}>{x}</span>;
          g++;
          const k = g;
          return (
            <input
              key={i}
              value={vals[k]}
              aria-label={`Gap ${k + 1}`}
              onChange={(e) => {
                const n = [...vals];
                n[k] = e.target.value;
                setVals(n);
                setChecked(false);
              }}
              style={{ width: `${Math.max(5, answers[k][0].length + 2)}ch` }}
              className={`mx-1 rounded-lg border-b-2 bg-card px-2 py-0.5 text-center font-semibold outline-none focus:border-gold ${checked ? (ok(k) ? 'border-emerald-500 text-emerald-800' : 'border-red-400 text-red-700') : 'border-ink/50'}`}
            />
          );
        })}
      </p>
      <button type="button" onClick={() => setChecked(true)} className="mt-4 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
        Check my answers
      </button>
      {checked && <p className={`mt-3 text-sm font-semibold ${done ? 'text-emerald-700' : 'text-red-700'}`}>{done ? 'All correct!' : 'Some gaps are not right yet.'}</p>}
    </Frame>
  );
}

export function PuzzleBlock({ puzzle }: { puzzle: Puzzle }) {
  switch (puzzle.kind) {
    case 'wordsearch':
      return <WordSearch p={puzzle} />;
    case 'crossword':
      return <Crossword p={puzzle} />;
    case 'order':
      return <Order p={puzzle} />;
    case 'match':
      return <Match p={puzzle} />;
    case 'gaps':
      return <Gaps p={puzzle} />;
    default:
      return null;
  }
}
