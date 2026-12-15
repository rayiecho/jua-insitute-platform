/**
 * A small spreadsheet formula engine for the Sheets practice: numbers, text, cell references,
 * ranges, + - * / and comparisons, and SUM AVERAGE MIN MAX COUNT COUNTA COUNTIF SUMIF IF ROUND.
 * Mirrored (same logic) in apps/video/src/hub/formula.mjs for the lesson videos.
 * For the Data Analytics sheet practice (DataSheetSim) it also reads other tabs (Villages!A2:B5),
 * whole columns (F:F), TRUE/FALSE, and VLOOKUP XLOOKUP IFERROR AVERAGEIF TRIM PROPER UPPER LOWER LEN
 * VALUE SUBSTITUTE; those need the optional `ctx` and leave the Workspace practice unchanged.
 */

/** A lookup that finds nothing: shows #N/A, and IFERROR can catch it. */
export class NotFound extends Error {
  constructor() {
    super('Not found: the value is not in the lookup range');
  }
}
export type EvalCtx = { sheets?: Record<string, Grid> };
type Vals = Value[] & { cols?: number };
const maxRow = (g: Grid) => Object.keys(g).reduce((m, k) => Math.max(m, Number(/\d+$/.exec(k)?.[0] ?? 0)), 0);
const lastRowFor = (g: Grid) => Math.max(1, maxRow(g));

export type Value = number | string;
export type Grid = Record<string, string>; // A1 → what the learner typed (raw)

export const colName = (i: number) => String.fromCharCode(65 + i);
export const colIndex = (c: string) => c.toUpperCase().charCodeAt(0) - 65;
export const addr = (col: number, row: number) => `${colName(col)}${row}`;
export function parseAddr(a: string): [number, number] | null {
  const m = /^\$?([A-Z])\$?(\d+)$/i.exec(a.trim());
  return m ? [colIndex(m[1]), Number(m[2])] : null;
}
export function rangeCells(range: string): string[] {
  const [a, b] = range.split(':');
  const p = parseAddr(a);
  const q = parseAddr(b ?? a);
  if (!p || !q) return [];
  const out: string[] = [];
  for (let r = Math.min(p[1], q[1]); r <= Math.max(p[1], q[1]); r++)
    for (let c = Math.min(p[0], q[0]); c <= Math.max(p[0], q[0]); c++) out.push(addr(c, r));
  return out;
}

type Tok = { t: 'num' | 'str' | 'ref' | 'range' | 'fn' | 'op' | '(' | ')' | ','; v: string; sheet?: string };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === '“' || ch === '”') {
      let j = i + 1;
      while (j < src.length && !['"', '“', '”'].includes(src[j])) j++;
      out.push({ t: 'str', v: src.slice(i + 1, j) });
      i = j + 1;
      continue;
    }
    // Another tab: Villages!A2:B5, 'Raw data'!A:A, Villages!B3.
    const other = /^(?:'([^']+)'|([A-Za-z_][\w]*))!(\$?[A-Z]\$?\d*(?::\$?[A-Z]\$?\d*)?)/i.exec(src.slice(i));
    if (other) {
      const ref = other[3].toUpperCase();
      out.push({ t: ref.includes(':') ? 'range' : 'ref', v: ref, sheet: other[1] ?? other[2] });
      i += other[0].length;
      continue;
    }
    // Whole columns: F:F, A:C.
    const cols = /^\$?[A-Z]:\$?[A-Z](?![\d])/i.exec(src.slice(i));
    if (cols) {
      out.push({ t: 'range', v: cols[0].toUpperCase() });
      i += cols[0].length;
      continue;
    }
    const bool = /^(TRUE|FALSE)(?![\w(])/i.exec(src.slice(i));
    if (bool) {
      out.push({ t: 'num', v: bool[1].toUpperCase() === 'TRUE' ? '1' : '0' });
      i += bool[0].length;
      continue;
    }
    const num = /^\d+(\.\d+)?/.exec(src.slice(i));
    if (num) {
      out.push({ t: 'num', v: num[0] });
      i += num[0].length;
      continue;
    }
    const range = /^\$?[A-Z]\$?\d+:\$?[A-Z]\$?\d+/i.exec(src.slice(i));
    if (range) {
      out.push({ t: 'range', v: range[0].toUpperCase() });
      i += range[0].length;
      continue;
    }
    const ref = /^\$?[A-Z]\$?\d+(?![A-Z(])/i.exec(src.slice(i));
    if (ref) {
      out.push({ t: 'ref', v: ref[0].toUpperCase() });
      i += ref[0].length;
      continue;
    }
    const fn = /^[A-Z]+(?=\s*\()/i.exec(src.slice(i));
    if (fn) {
      out.push({ t: 'fn', v: fn[0].toUpperCase() });
      i += fn[0].length;
      continue;
    }
    const op = /^(>=|<=|<>|[+\-*/=<>&])/.exec(src.slice(i));
    if (op) {
      out.push({ t: 'op', v: op[0] });
      i += op[0].length;
      continue;
    }
    if (ch === '(' || ch === ')' || ch === ',' || ch === ';') {
      out.push({ t: ch === ';' ? ',' : (ch as '(' | ')' | ','), v: ch });
      i++;
      continue;
    }
    throw new Error(`I don't understand "${ch}"`);
  }
  return out;
}

const ERR = '\u0000#ERR';
const toNum = (v: Value) => (typeof v === 'number' ? v : v.trim() === '' ? 0 : Number(v.replace(/,/g, '')));
const isNum = (v: Value) => typeof v === 'number' || (v.trim() !== '' && !isNaN(Number(v.replace(/,/g, ''))));

function matches(v: Value, crit: Value) {
  const c = String(crit).trim();
  const m = /^(>=|<=|<>|>|<|=)?(.*)$/.exec(c)!;
  const op = m[1] ?? '=';
  const rhs = m[2];
  if (isNum(rhs) && isNum(v)) {
    const a = toNum(v), b = toNum(rhs);
    return op === '>=' ? a >= b : op === '<=' ? a <= b : op === '>' ? a > b : op === '<' ? a < b : op === '<>' ? a !== b : a === b;
  }
  const eq = String(v).trim().toLowerCase() === rhs.toLowerCase();
  return op === '<>' ? !eq : op === '=' ? eq : false;
}

export function evaluate(grid: Grid, cell: string, seen: Set<string> = new Set(), ctx: EvalCtx = {}): Value {
  const raw = (grid[cell] ?? '').trim();
  if (!raw.startsWith('=')) return isNum(raw) && raw !== '' ? toNum(raw) : raw;
  if (seen.has(cell)) throw new Error('A formula points back to itself');
  const next = new Set(seen).add(cell);
  const toks = tokenize(raw.slice(1));
  let p = 0;
  const peek = () => toks[p];
  const take = () => toks[p++];
  const gridOf = (sheet?: string) => {
    if (!sheet) return grid;
    const g = ctx.sheets?.[sheet] ?? Object.entries(ctx.sheets ?? {}).find(([k]) => k.toLowerCase() === sheet.toLowerCase())?.[1];
    if (!g) throw new Error(`There is no tab called ${sheet}`);
    return g;
  };
  const cellVal = (a: string, sheet?: string) => (sheet ? evaluate(gridOf(sheet), a.replace(/\$/g, ''), new Set(), ctx) : evaluate(grid, a.replace(/\$/g, ''), next, ctx));
  const rangeVals = (r: string, sheet?: string): Vals => {
    const g = gridOf(sheet);
    let [a, b] = r.replace(/\$/g, '').split(':');
    if (!/\d/.test(a)) a = `${a}1`;
    if (!/\d/.test(b ?? '')) b = `${b ?? a.replace(/\d+/, '')}${lastRowFor(g)}`;
    const p = parseAddr(a), q = parseAddr(b);
    const vals: Vals = rangeCells(`${a}:${b}`).map((c) => cellVal(c, sheet));
    vals.cols = p && q ? Math.abs(q[0] - p[0]) + 1 : 1;
    return vals;
  };

  let name = '';
  function args(): (Value | Value[])[] {
    const out: (Value | Value[])[] = [];
    if (take()?.t !== '(') throw new Error('Missing (');
    if (peek()?.t === ')') {
      take();
      return out;
    }
    for (;;) {
      if (peek()?.t === 'range') {
        const t = take();
        out.push(rangeVals(t.v, t.sheet));
      } else if (name === 'IFERROR' && out.length === 0) {
        // IFERROR's first argument may fail: keep the error as a marker instead of stopping.
        try {
          out.push(compare());
        } catch {
          out.push(ERR);
          let depth = 0;
          while (peek() && !(depth === 0 && (peek().t === ',' || peek().t === ')'))) {
            const t = take();
            if (t.t === '(') depth++;
            if (t.t === ')') depth--;
          }
        }
      } else out.push(compare());
      const t = take();
      if (t?.t === ')') return out;
      if (t?.t !== ',') throw new Error('Missing ) or ,');
    }
  }
  const flat = (a: (Value | Value[])[]) => a.flat();
  const nums = (a: (Value | Value[])[]) => flat(a).filter((v) => isNum(v) && String(v).trim() !== '').map(toNum);

  function call(fn: string): Value {
    name = fn;
    const a = args();
    name = '';
    const s = (i: number) => String(a[i] ?? '');
    switch (fn) {
      case 'SUM':
        return nums(a).reduce((s, n) => s + n, 0);
      case 'AVERAGE': {
        const n = nums(a);
        if (!n.length) throw new Error('AVERAGE of nothing');
        return n.reduce((s, x) => s + x, 0) / n.length;
      }
      case 'MIN':
        return nums(a).length ? Math.min(...nums(a)) : 0;
      case 'MAX':
        return nums(a).length ? Math.max(...nums(a)) : 0;
      case 'COUNT':
        return nums(a).length;
      case 'COUNTA':
        return flat(a).filter((v) => String(v).trim() !== '').length;
      case 'COUNTIF': {
        const [r, c] = a;
        return (Array.isArray(r) ? r : [r]).filter((v) => matches(v, c as Value)).length;
      }
      case 'SUMIF': {
        const [r, c, s] = a;
        const rr = Array.isArray(r) ? r : [r];
        const ss = Array.isArray(s) ? s : s === undefined ? rr : [s];
        return rr.reduce<number>((t, v, i) => (matches(v, c as Value) ? t + toNum(ss[i] ?? 0) : t), 0);
      }
      case 'IF': {
        const [cond, yes, no] = a;
        const truthy = typeof cond === 'string' ? cond.toUpperCase() === 'TRUE' : toNum(cond as Value) !== 0;
        return truthy ? ((yes as Value | undefined) ?? 1) : ((no as Value | undefined) ?? 0);
      }
      case 'ROUND': {
        const [v, d] = a;
        const k = 10 ** toNum((d as Value) ?? 0);
        return Math.round(toNum(v as Value) * k) / k;
      }
      case 'IFERROR':
        return a[0] === ERR ? ((a[1] as Value | undefined) ?? '') : (a[0] as Value);
      case 'AVERAGEIF': {
        const [r, c, s2] = a;
        const rr = Array.isArray(r) ? r : [r];
        const ss = Array.isArray(s2) ? s2 : s2 === undefined ? rr : [s2];
        const hit = rr.map((v, i) => (matches(v, c as Value) ? ss[i] : null)).filter((v): v is Value => v !== null && isNum(v)).map(toNum);
        if (!hit.length) throw new Error('AVERAGEIF found nothing to average');
        return hit.reduce((t, x) => t + x, 0) / hit.length;
      }
      case 'VLOOKUP': {
        const [key, table, col, exact] = a;
        const t = table as Vals;
        const w = t.cols ?? 1;
        const k = Math.round(toNum(col as Value));
        if (!Array.isArray(t) || k < 1 || k > w) throw new Error('VLOOKUP: the column number is outside the range');
        const approx = exact !== undefined && toNum(exact as Value) !== 0;
        for (let r = 0; r * w < t.length; r++) if (!approx && String(t[r * w]).trim().toLowerCase() === String(key).trim().toLowerCase()) return t[r * w + k - 1];
        throw new NotFound();
      }
      case 'XLOOKUP': {
        const [key, look, ret, missing] = a;
        const l = Array.isArray(look) ? look : [look];
        const r = Array.isArray(ret) ? ret : [ret];
        const i = l.findIndex((v) => String(v).trim().toLowerCase() === String(key).trim().toLowerCase());
        if (i >= 0) return r[i] ?? '';
        if (missing !== undefined) return missing as Value;
        throw new NotFound();
      }
      case 'TRIM':
        return s(0).trim().replace(/\s+/g, ' ');
      case 'PROPER':
        return s(0).toLowerCase().replace(/(^|[^a-z'])([a-z])/g, (_m, b, c) => b + c.toUpperCase());
      case 'UPPER':
        return s(0).toUpperCase();
      case 'LOWER':
        return s(0).toLowerCase();
      case 'LEN':
        return s(0).length;
      case 'VALUE': {
        const v = s(0).replace(/[^\d.\-]/g, '');
        if (!v || isNaN(Number(v))) throw new Error('VALUE: that is not a number');
        return Number(v);
      }
      case 'SUBSTITUTE':
        return s(0).split(s(1)).join(s(2));
      default:
        throw new Error(`Unknown function ${fn}`);
    }
  }

  function atom(): Value {
    const t = take();
    if (!t) throw new Error('The formula ends too early');
    if (t.t === 'num') return Number(t.v);
    if (t.t === 'str') return t.v;
    if (t.t === 'ref') return cellVal(t.v, t.sheet);
    if (t.t === 'fn') return call(t.v);
    if (t.t === 'op' && t.v === '-') return -toNum(atom());
    if (t.t === '(') {
      const v = compare();
      if (take()?.t !== ')') throw new Error('Missing )');
      return v;
    }
    throw new Error(`Unexpected "${t.v}"`);
  }
  function term(): Value {
    let v = atom();
    while (peek()?.t === 'op' && ['*', '/'].includes(peek().v)) {
      const op = take().v;
      const r = toNum(atom());
      v = op === '*' ? toNum(v) * r : toNum(v) / r;
    }
    return v;
  }
  function sum(): Value {
    let v = term();
    while (peek()?.t === 'op' && ['+', '-', '&'].includes(peek().v)) {
      const op = take().v;
      const r = term();
      v = op === '&' ? `${v}${r}` : op === '+' ? toNum(v) + toNum(r) : toNum(v) - toNum(r);
    }
    return v;
  }
  function compare(): Value {
    const l = sum();
    if (peek()?.t === 'op' && ['>=', '<=', '<>', '=', '>', '<'].includes(peek().v)) {
      const op = take().v;
      const r = sum();
      if (isNum(l) && isNum(r)) {
        const a = toNum(l), b = toNum(r);
        return Number(op === '>=' ? a >= b : op === '<=' ? a <= b : op === '<>' ? a !== b : op === '=' ? a === b : op === '>' ? a > b : a < b);
      }
      const eq = String(l).toLowerCase() === String(r).toLowerCase();
      return Number(op === '<>' ? !eq : op === '=' ? eq : false);
    }
    return l;
  }
  const v = compare();
  if (p < toks.length) throw new Error(`Unexpected "${toks[p].v}"`);
  return v;
}

/** What a cell shows: the value, or #ERROR with the reason kept for a tooltip. */
export function display(grid: Grid, cell: string, ctx: EvalCtx = {}): { text: string; value: Value; error?: string } {
  try {
    const v = evaluate(grid, cell, new Set(), ctx);
    if (typeof v === 'number') {
      const r = Math.round(v * 100) / 100;
      return { text: Number.isInteger(r) ? r.toLocaleString('en-US') : r.toLocaleString('en-US', { maximumFractionDigits: 2 }), value: r };
    }
    return { text: v, value: v };
  } catch (e) {
    if (e instanceof NotFound) return { text: '#N/A', value: '#N/A', error: e.message };
    return { text: '#ERROR', value: '#ERROR', error: (e as Error).message };
  }
}

/** Copy a formula down/across: shift relative references (not $-locked ones). */
export function shiftFormula(raw: string, dRow: number, dCol: number) {
  if (!raw.startsWith('=')) return raw;
  return raw.replace(/("[^"]*")|(\$?)([A-Z])(\$?)(\d+)/gi, (m, str, cAbs, c, rAbs, r) => {
    if (str) return str;
    const col = cAbs ? c : colName(colIndex(c) + dCol);
    const row = rAbs ? r : String(Number(r) + dRow);
    return `${cAbs}${col}${rAbs}${row}`;
  });
}
