/**
 * The workbook behind the Data Analytics sheet practice (sim "sheet-sim"): tabs, cells, sorting,
 * filters, formats, validation, conditional formatting, duplicates, find and replace, pivot tables
 * and charts, plus `check()` for each task's check string in content/courses/data-*.
 * Pure logic (no React), so it can be tested on its own.
 */
import { colIndex, colName, display, shiftFormula, type EvalCtx, type Grid, type Value } from '../workspace/formula';

export type Filter = { col: number; values?: string[]; op?: '>' | '<' | '>=' | '<=' | '='; num?: number };
export type ChartType = 'column' | 'bar' | 'line' | 'pie';
export type Chart = { id: string; type: ChartType; title: string; range: string };
export type Agg = 'COUNTA' | 'SUM' | 'AVERAGE';
export type Pivot = { source: string; rows: string; cols: string; values: string; agg: Agg };
export type Tab = {
  name: string;
  grid: Grid;
  bold: string[];
  fmt: Record<string, string>; // column letter → '#,##0' | 'd mmm yyyy' | '0%'
  cellFmt: Record<string, string>; // cell → '0%' (typed as 10%)
  frozen: number;
  filter: Filter | null;
  validation: Record<string, string>; // column letter → 'list' | 'integer_between_1_200_reject'
  cond: Record<string, string>; // column letter → 'lt50' | 'gt50' | 'color_scale'
  charts: Chart[];
  pivot: Pivot | null;
};
export type Book = { tabs: Tab[]; active: number; undoUsed: boolean; duplicated: boolean; dupRemoved: number; notes: string };

export const newTab = (name: string, grid: Grid = {}): Tab => ({ name, grid, bold: [], fmt: {}, cellFmt: {}, frozen: 0, filter: null, validation: {}, cond: {}, charts: [], pivot: null });

/** A CSV file (simple: no quoted commas in the Jua datasets) as a grid. */
export function csvGrid(text: string): Grid {
  const g: Grid = {};
  text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((l) => l.length)
    .forEach((line, r) => line.split(',').forEach((v, c) => v !== '' && (g[`${colName(c)}${r + 1}`] = v)));
  return g;
}
export function rowsGrid(rows: (string | number)[][]): Grid {
  const g: Grid = {};
  rows.forEach((r, ri) => r.forEach((v, ci) => v !== '' && v != null && (g[`${colName(ci)}${ri + 1}`] = String(v))));
  return g;
}

export const ctxOf = (b: Book): EvalCtx => ({ sheets: Object.fromEntries(b.tabs.map((t) => [t.name, t.grid])) });
export function dims(g: Grid) {
  let rows = 0, cols = 0;
  for (const k of Object.keys(g)) {
    if (g[k] === '') continue;
    const m = /^([A-Z])(\d+)$/.exec(k);
    if (!m) continue;
    rows = Math.max(rows, Number(m[2]));
    cols = Math.max(cols, colIndex(m[1]) + 1);
  }
  return { rows, cols };
}
export const val = (b: Book, t: Tab, cell: string): Value => display(t.grid, cell, ctxOf(b)).value;
const norm = (s: string) => s.trim().toLowerCase();
/** The column whose header (row 1) is this name: exact first, then one that starts with it ("Product (clean)"). */
export function headerCol(t: Tab, name: string, loose = false): number {
  const { cols } = dims(t.grid);
  for (let c = 0; c < cols; c++) if (norm(t.grid[`${colName(c)}1`] ?? '') === norm(name)) return c;
  if (loose) for (let c = 0; c < cols; c++) if (norm(t.grid[`${colName(c)}1`] ?? '').startsWith(norm(name))) return c;
  return -1;
}
const headerCols = (t: Tab, name: string) => {
  const { cols } = dims(t.grid);
  const out: number[] = [];
  for (let c = 0; c < cols; c++) if (norm(t.grid[`${colName(c)}1`] ?? '').startsWith(norm(name))) out.push(c);
  return out;
};
/** Data rows: 2 to the last row with anything in it. */
export function dataRows(t: Tab): number[] {
  const { rows, cols } = dims(t.grid);
  const out: number[] = [];
  for (let r = 2; r <= rows; r++) if (Array.from({ length: cols }, (_, c) => t.grid[`${colName(c)}${r}`]).some((v) => v != null && v !== '')) out.push(r);
  return out;
}
export function rowVisible(b: Book, t: Tab, r: number) {
  const f = t.filter;
  if (!f || r === 1) return true;
  const v = val(b, t, `${colName(f.col)}${r}`);
  if (f.values) return f.values.includes(String(v));
  const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''));
  if (isNaN(n) || f.num == null) return false;
  return f.op === '>' ? n > f.num : f.op === '<' ? n < f.num : f.op === '>=' ? n >= f.num : f.op === '<=' ? n <= f.num : n === f.num;
}

const cmp = (a: Value, b: Value) => {
  const na = typeof a === 'number' ? a : Number(String(a).replace(/,/g, ''));
  const nb = typeof b === 'number' ? b : Number(String(b).replace(/,/g, ''));
  if (String(a) === '' && String(b) !== '') return 1;
  if (String(b) === '' && String(a) !== '') return -1;
  if (!isNaN(na) && !isNaN(nb) && String(a) !== '' && String(b) !== '') return na - nb;
  return String(a).localeCompare(String(b));
};

/** Move whole rows (or the cells of some columns) into a new order; formulas keep pointing at their own row. */
function reorder(t: Tab, rows: number[], order: number[], c0: number, c1: number) {
  const old = { ...t.grid };
  const boldOld = new Set(t.bold);
  rows.forEach((to, i) => {
    const from = order[i];
    for (let c = c0; c <= c1; c++) {
      const a = `${colName(c)}${to}`;
      const raw = old[`${colName(c)}${from}`];
      if (raw == null || raw === '') delete t.grid[a];
      else t.grid[a] = shiftFormula(raw, to - from, 0);
      if (boldOld.has(`${colName(c)}${from}`)) t.bold = [...new Set([...t.bold.filter((x) => x !== a), a])];
      else t.bold = t.bold.filter((x) => x !== a);
    }
  });
}
/** Sort the data (all rows below the header) or a range (r0..r1, c0..c1) by one column. */
export function sortBy(b: Book, t: Tab, col: number, dir: 'asc' | 'desc', range?: { r0: number; r1: number; c0: number; c1: number }) {
  const rows = range ? Array.from({ length: range.r1 - range.r0 + 1 }, (_, i) => range.r0 + i) : dataRows(t);
  const keyed = rows.map((r) => ({ r, v: val(b, t, `${colName(col)}${r}`) }));
  keyed.sort((x, y) => (dir === 'asc' ? cmp(x.v, y.v) : -cmp(x.v, y.v)) || x.r - y.r);
  const { cols } = dims(t.grid);
  reorder(t, rows, keyed.map((k) => k.r), range ? range.c0 : 0, range ? range.c1 : Math.max(cols - 1, col));
}
/** Remove rows that repeat an earlier row exactly. Returns how many were removed. */
export function removeDuplicates(t: Tab): number {
  const { cols } = dims(t.grid);
  const rows = dataRows(t);
  const seen = new Set<string>();
  const keep: number[] = [];
  for (const r of rows) {
    const key = Array.from({ length: cols }, (_, c) => (t.grid[`${colName(c)}${r}`] ?? '').trim()).join('\u0001');
    if (seen.has(key)) continue;
    seen.add(key);
    keep.push(r);
  }
  const removed = rows.length - keep.length;
  if (!removed) return 0;
  const target = keep.map((_, i) => i + 2);
  const old = { ...t.grid };
  for (const r of rows) for (let c = 0; c < cols; c++) delete t.grid[`${colName(c)}${r}`];
  target.forEach((to, i) => {
    for (let c = 0; c < cols; c++) {
      const raw = old[`${colName(c)}${keep[i]}`];
      if (raw != null && raw !== '') t.grid[`${colName(c)}${to}`] = shiftFormula(raw, to - keep[i], 0);
    }
  });
  return removed;
}
/** Find and replace in typed text (not formulas). Returns how many cells changed. */
export function findReplace(t: Tab, find: string, replace: string, opts: { matchCase: boolean; whole: boolean; col?: number }) {
  if (!find) return 0;
  let n = 0;
  for (const [a, raw] of Object.entries(t.grid)) {
    if (raw.startsWith('=')) continue;
    if (opts.col != null && colIndex(a[0]) !== opts.col) continue;
    let next = raw;
    if (opts.whole) {
      if (opts.matchCase ? raw === find : norm(raw) === norm(find)) next = replace;
    } else {
      const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), opts.matchCase ? 'g' : 'gi');
      next = raw.replace(re, replace);
    }
    if (next !== raw) {
      n++;
      if (next === '') delete t.grid[a];
      else t.grid[a] = next;
    }
  }
  return n;
}

/** Fill a formula down: from the top cell to row `to`, shifting relative references. */
export function fillDown(t: Tab, cell: string, to: number) {
  const m = /^([A-Z])(\d+)$/.exec(cell);
  if (!m) return 0;
  const raw = t.grid[cell];
  if (!raw) return 0;
  const r0 = Number(m[2]);
  for (let r = r0 + 1; r <= to; r++) t.grid[`${m[1]}${r}`] = shiftFormula(raw, r - r0, 0);
  return Math.max(0, to - r0);
}

/** Build a pivot table's cells from a tab's data. */
export function pivotGrid(b: Book, src: Tab, p: Pivot): Grid {
  const rc = headerCol(src, p.rows);
  const cc = p.cols ? headerCol(src, p.cols) : -1;
  const vc = p.values ? headerCol(src, p.values) : -1;
  const rows = dataRows(src);
  const key = (c: number, r: number) => String(val(b, src, `${colName(c)}${r}`));
  const rowKeys = [...new Set(rows.map((r) => key(rc, r)).filter((k) => k !== ''))].sort((a, z) => cmp(a, z));
  const colKeys = cc >= 0 ? [...new Set(rows.map((r) => key(cc, r)).filter((k) => k !== ''))].sort((a, z) => cmp(a, z)) : [];
  const cellsFor = (rk: string | null, ck: string | null) =>
    rows.filter((r) => (rk == null || key(rc, r) === rk) && (ck == null || key(cc, r) === ck));
  const agg = (rs: number[]): string => {
    if (p.agg === 'COUNTA' || vc < 0) return String(rs.length);
    const nums = rs.map((r) => Number(String(val(b, src, `${colName(vc)}${r}`)).replace(/,/g, ''))).filter((n) => !isNaN(n));
    if (!nums.length) return '';
    const s = nums.reduce((t, x) => t + x, 0);
    const v = p.agg === 'SUM' ? s : s / nums.length;
    return String(Math.round(v * 100) / 100);
  };
  const label = `${p.agg === 'COUNTA' || vc < 0 ? 'COUNTA' : p.agg} of ${vc >= 0 ? src.grid[`${colName(vc)}1`] : p.rows}`;
  const out: (string | number)[][] = [];
  if (colKeys.length) {
    out.push([label, p.cols]);
    out.push([p.rows, ...colKeys, 'Grand total']);
    for (const rk of rowKeys) out.push([rk, ...colKeys.map((ck) => agg(cellsFor(rk, ck))), agg(cellsFor(rk, null))]);
    out.push(['Grand total', ...colKeys.map((ck) => agg(cellsFor(null, ck))), agg(cellsFor(null, null))]);
  } else {
    out.push([p.rows, label]);
    for (const rk of rowKeys) out.push([rk, agg(cellsFor(rk, null))]);
    out.push(['Grand total', agg(cellsFor(null, null))]);
  }
  return rowsGrid(out);
}

/** The labels and numbers a chart shows: first column of the range = labels, the numeric columns = series. */
export function chartData(b: Book, t: Tab, range: string) {
  const m = /^([A-Z])(\d+):([A-Z])(\d+)$/.exec(range.toUpperCase().replace(/\$/g, ''));
  if (!m) return null;
  const c0 = colIndex(m[1]), r0 = Number(m[2]), c1 = colIndex(m[3]), r1 = Number(m[4]);
  const hasHeader = isNaN(Number(String(val(b, t, `${colName(c1)}${r0}`)).replace(/,/g, ''))) || String(val(b, t, `${colName(c1)}${r0}`)) === '';
  const first = hasHeader ? r0 + 1 : r0;
  const rows = Array.from({ length: Math.max(0, r1 - first + 1) }, (_, i) => first + i).filter((r) => rowVisible(b, t, r) && String(val(b, t, `${colName(c0)}${r}`)) !== '');
  const series: { name: string; values: number[] }[] = [];
  for (let c = c0 + 1; c <= c1; c++) {
    const values = rows.map((r) => Number(String(val(b, t, `${colName(c)}${r}`)).replace(/,/g, '')));
    if (values.some((v) => !isNaN(v))) series.push({ name: hasHeader ? String(val(b, t, `${colName(c)}${r0}`)) : `Series ${series.length + 1}`, values: values.map((v) => (isNaN(v) ? 0 : v)) });
  }
  let labels = rows.map((r) => String(val(b, t, `${colName(c0)}${r}`)));
  // Long data with a text column in the middle (Month, Market, Price): one line per Market.
  if (c1 - c0 === 2 && series.length === 1 && new Set(labels).size < labels.length) {
    const groupCol = c0 + 1;
    const groups = [...new Set(rows.map((r) => String(val(b, t, `${colName(groupCol)}${r}`))))];
    const xs = [...new Set(labels)];
    const grouped = groups.map((g) => ({ name: g, values: xs.map((x) => { const r = rows.find((rr) => String(val(b, t, `${colName(c0)}${rr}`)) === x && String(val(b, t, `${colName(groupCol)}${rr}`)) === g); return r ? Number(String(val(b, t, `${colName(c1)}${r}`)).replace(/,/g, '')) || 0 : 0; }) }));
    labels = xs;
    return { labels, series: grouped };
  }
  return { labels, series };
}

// ---------------------------------------------------------------- checks

const numOf = (s: string) => {
  const n = Number(s.replace(/[,\s]|kes|ksh|shillings?/gi, '').replace(/%$/, ''));
  return isNaN(n) ? null : n;
};
/** An answer matches: same text (ignoring case, spaces and quotes) or the same number (to about 1 decimal). */
export function answerMatches(given: string, expected: string) {
  const g = given.trim().replace(/^["']|["'.]$/g, '');
  if (!g) return false;
  const a = numOf(g), e = numOf(expected);
  if (a != null && e != null) return Math.abs(a - e) <= Math.max(0.051, Math.abs(e) * 0.0005);
  const clean = (s: string) => s.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  return clean(g) === clean(expected);
}

const tabNamed = (b: Book, name: string) => b.tabs.find((t) => norm(t.name) === norm(name));
const cellsOf = (b: Book) => b.tabs.flatMap((t) => Object.entries(t.grid).map(([a, raw]) => ({ t, a, raw })));
const letterFor = (b: Book, ref: string) => {
  if (/^[A-Z]$/.test(ref)) return ref;
  for (const t of b.tabs) {
    const c = headerCol(t, ref);
    if (c >= 0) return colName(c);
  }
  return ref;
};
const opTest = (n: number, op: string | undefined, v: number) => (op === '>=' ? n >= v : op === '<=' ? n <= v : op === '>' ? n > v : op === '<' ? n < v : n === v);
const sameFormula = (a: string, e: string) => {
  const c = (s: string) => s.replace(/\s|\$/g, '').toUpperCase().replace(/^=?/, '=');
  if (c(a) === c(e)) return true;
  const m = /^=([A-Z]\d+)\*([A-Z]\d+)$/.exec(c(e));
  return Boolean(m && c(a) === `=${m[2]}*${m[1]}`);
};

/** One check (no ';'). `answer` is what the learner typed for this task. */
function one(b: Book, raw: string, answer: string): boolean {
  const m = /^([a-z_]+)(?::(.*?))?(?:(>=|<=)(\d+(?:\.\d+)?))?$/.exec(raw.trim());
  if (!m) return false;
  const [, name, arg = '', op, num] = m;
  const tabs = b.tabs;
  switch (name) {
    case 'answer_equals':
      return answerMatches(answer, arg);
    case 'answer_contains':
      return answer.toLowerCase().includes(arg.toLowerCase());
    case 'answer_given':
      return answer.trim().split(/\s+/).filter(Boolean).length >= 2 || answer.trim().length >= 3;
    case 'notes_written':
      return b.notes.split(/\n/).filter((l) => l.trim().length >= 3).length >= 3 || b.notes.trim().length >= 80;
    case 'undo_used':
      return b.undoUsed;
    case 'cell_not_empty':
      return tabs.some((t) => (t.grid[arg] ?? '').trim() !== '');
    case 'cell_value': {
      const [cell, want] = arg.split('=');
      return tabs.some((t) => answerMatches(String(val(b, t, cell)), want));
    }
    case 'cell_formula': {
      const [cell, want] = arg.split('=');
      return tabs.some((t) => (t.grid[cell] ?? '').startsWith('=') && sameFormula(t.grid[cell], `=${want}`));
    }
    case 'cell_formula_uses_absolute': {
      const [cell, want] = arg.split('=');
      return tabs.some((t) => (t.grid[cell] ?? '').startsWith('=') && t.grid[cell].replace(/\s/g, '').toUpperCase().includes(want.toUpperCase()));
    }
    case 'cell_contains_text':
      return tabs.slice(1).some((t) => Object.keys(t.grid).some((a) => String(val(b, t, a)).includes(arg))) || Boolean(tabNamed(b, 'Dashboard') && Object.keys(tabNamed(b, 'Dashboard')!.grid).some((a) => String(val(b, tabNamed(b, 'Dashboard')!, a)).includes(arg)));
    case 'formula_used': {
      const fns = arg.split('|').map((f) => f.toUpperCase());
      return cellsOf(b).some(({ raw: r }) => r.startsWith('=') && fns.some((f) => new RegExp(`\\b${f}\\s*\\(`, 'i').test(r)));
    }
    case 'formula_filled': {
      const [a, z] = arg.split(':');
      const col = a[0];
      const r0 = Number(a.slice(1)), r1 = Number(z.slice(1));
      return tabs.some((t) => Array.from({ length: r1 - r0 + 1 }, (_, i) => t.grid[`${col}${r0 + i}`] ?? '').every((x) => x.startsWith('=')));
    }
    case 'headers_equal': {
      const want = arg.split('|');
      return tabs.some((t) => want.every((h, i) => norm(t.grid[`${colName(i)}1`] ?? '') === norm(h)));
    }
    case 'row_count':
      return tabs.some((t) => dataRows(t).length === Number(arg));
    case 'row_count_in_tab': {
      const t = tabNamed(b, arg);
      return Boolean(t && opTest(dataRows(t).length, op, Number(num)));
    }
    case 'column_numeric':
      return tabs.some((t) =>
        arg.split(',').every((h) => {
          const cs = headerCols(t, h);
          return cs.length > 0 && cs.some((c) => dataRows(t).every((r) => { const v = val(b, t, `${colName(c)}${r}`); return v === '' || typeof v === 'number'; }));
        }),
      );
    case 'column_values_in': {
      const [h, list] = arg.split('=');
      const ok = list.split('|');
      return tabs.some((t) => headerCols(t, h).some((c) => { const vs = dataRows(t).map((r) => String(val(b, t, `${colName(c)}${r}`))).filter((v) => v !== ''); return vs.length > 0 && vs.every((v) => ok.includes(v)); }));
    }
    case 'sorted_by': {
      const [h, dir] = arg.split(':');
      return tabs.some((t) => {
        const c = headerCol(t, h);
        if (c < 0) return false;
        const vs = dataRows(t).map((r) => val(b, t, `${colName(c)}${r}`));
        return vs.length > 1 && vs.every((v, i) => i === 0 || (dir === 'desc' ? cmp(vs[i - 1], v) >= 0 : cmp(vs[i - 1], v) <= 0));
      });
    }
    case 'filter_applied': {
      const fm = /^(.*?)(>=|<=|>|<|=)(.*)$/.exec(arg);
      if (!fm) return false;
      const [, h, fop, v] = fm;
      return tabs.some((t) => {
        const f = t.filter;
        if (!f || f.col !== headerCol(t, h)) return false;
        if (fop === '=' && f.values) return f.values.length === 1 && norm(f.values[0]) === norm(v);
        return f.op === fop && f.num === Number(v);
      });
    }
    case 'no_filters':
      return tabs.every((t) => !t.filter);
    case 'frozen_rows':
      return tabs.some((t) => t.frozen === Number(arg));
    case 'header_bold':
      return tabs.some((t) => {
        // The table's own headers: A1 to the first empty cell in row 1.
        const heads: string[] = [];
        for (let c = 0; c < 26 && (t.grid[`${colName(c)}1`] ?? '') !== ''; c++) heads.push(`${colName(c)}1`);
        return heads.length > 0 && heads.every((a) => t.bold.includes(a));
      });
    case 'number_format': {
      const [h, f] = arg.split('=');
      return tabs.some((t) => { const c = headerCol(t, h); return c >= 0 && t.fmt[colName(c)] === f; });
    }
    case 'tab_duplicated':
      return b.duplicated;
    case 'tab_exists':
      return Boolean(tabNamed(b, arg));
    case 'tabs_named':
      return arg.split(',').every((n) => tabNamed(b, n));
    case 'duplicates_removed':
      return b.dupRemoved === Number(arg);
    case 'validation_added': {
      const [h, rule] = arg.split('=');
      const L = letterFor(b, h);
      return tabs.some((t) => t.validation[L] === rule);
    }
    case 'conditional_format_added': {
      const [h, rule] = arg.split('=');
      const L = letterFor(b, h);
      return tabs.some((t) => t.cond[L] === rule);
    }
    case 'pivot_created': {
      const want = Object.fromEntries(arg.split(',').map((p) => p.split('=')));
      return tabs.some((t) => t.pivot && norm(t.pivot.rows) === norm(want.rows ?? '') && (!want.cols || norm(t.pivot.cols) === norm(want.cols)));
    }
    case 'chart_created':
      return tabs.some((t) => t.charts.some((c) => c.type === arg));
    case 'chart_title_contains':
      return tabs.some((t) => t.charts.some((c) => c.title.toLowerCase().includes(arg.toLowerCase())));
    case 'summary_table_sorted':
      return tabs.some((t) => summarySorted(b, t, arg === 'asc' ? 'asc' : 'desc'));
    default:
      return false;
  }
}

/** A small table (3 to 15 rows of name + number, names all different) sorted by the number. */
function summarySorted(b: Book, t: Tab, dir: 'asc' | 'desc') {
  if (t.pivot) {
    const rows = dataRows(t).map((r) => [String(val(b, t, `A${r}`)), val(b, t, `B${r}`)] as const).filter(([k]) => k !== 'Grand total');
    if (rows.length >= 3 && rows.every(([, v], i) => i === 0 || (dir === 'desc' ? cmp(rows[i - 1][1], v) >= 0 : cmp(rows[i - 1][1], v) <= 0))) return true;
  }
  const { rows: R, cols: C } = dims(t.grid);
  for (let c = 0; c < C - 1; c++) {
    let run: { k: string; v: number }[] = [];
    const ok = () => run.length >= 3 && run.length <= 15 && new Set(run.map((x) => x.k)).size === run.length && run.every((x, i) => i === 0 || (dir === 'desc' ? run[i - 1].v >= x.v : run[i - 1].v <= x.v));
    for (let r = 1; r <= R + 1; r++) {
      const k = String(val(b, t, `${colName(c)}${r}`));
      const v = val(b, t, `${colName(c + 1)}${r}`);
      if (k !== '' && isNaN(Number(k)) && typeof v === 'number') run.push({ k, v });
      else {
        if (ok()) return true;
        run = [];
      }
    }
  }
  return false;
}

/** A task's check: parts joined by ';' must all pass. */
export function check(b: Book, raw: string, answer = ''): boolean {
  return raw.split(';').every((part) => one(b, part, answer));
}
export const needsAnswer = (raw: string) => /answer_(equals|contains|given)/.test(raw);
