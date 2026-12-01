// GENERATED from apps/web/src/components/lesson/try/workspace/formula.ts (esbuild): the same
// formula engine as the Sheets practice, so the videos compute exactly what learners see.
const colName = (i) => String.fromCharCode(65 + i);
const colIndex = (c) => c.toUpperCase().charCodeAt(0) - 65;
const addr = (col, row) => `${colName(col)}${row}`;
function parseAddr(a) {
  const m = /^\$?([A-Z])\$?(\d+)$/i.exec(a.trim());
  return m ? [colIndex(m[1]), Number(m[2])] : null;
}
function rangeCells(range) {
  const [a, b] = range.split(":");
  const p = parseAddr(a);
  const q = parseAddr(b ?? a);
  if (!p || !q) return [];
  const out = [];
  for (let r = Math.min(p[1], q[1]); r <= Math.max(p[1], q[1]); r++)
    for (let c = Math.min(p[0], q[0]); c <= Math.max(p[0], q[0]); c++) out.push(addr(c, r));
  return out;
}
function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === "\u201C" || ch === "\u201D") {
      let j = i + 1;
      while (j < src.length && !['"', "\u201C", "\u201D"].includes(src[j])) j++;
      out.push({ t: "str", v: src.slice(i + 1, j) });
      i = j + 1;
      continue;
    }
    const num = /^\d+(\.\d+)?/.exec(src.slice(i));
    if (num) {
      out.push({ t: "num", v: num[0] });
      i += num[0].length;
      continue;
    }
    const range = /^\$?[A-Z]\$?\d+:\$?[A-Z]\$?\d+/i.exec(src.slice(i));
    if (range) {
      out.push({ t: "range", v: range[0].toUpperCase() });
      i += range[0].length;
      continue;
    }
    const ref = /^\$?[A-Z]\$?\d+(?![A-Z(])/i.exec(src.slice(i));
    if (ref) {
      out.push({ t: "ref", v: ref[0].toUpperCase() });
      i += ref[0].length;
      continue;
    }
    const fn = /^[A-Z]+(?=\s*\()/i.exec(src.slice(i));
    if (fn) {
      out.push({ t: "fn", v: fn[0].toUpperCase() });
      i += fn[0].length;
      continue;
    }
    const op = /^(>=|<=|<>|[+\-*/=<>&])/.exec(src.slice(i));
    if (op) {
      out.push({ t: "op", v: op[0] });
      i += op[0].length;
      continue;
    }
    if (ch === "(" || ch === ")" || ch === "," || ch === ";") {
      out.push({ t: ch === ";" ? "," : ch, v: ch });
      i++;
      continue;
    }
    throw new Error(`I don't understand "${ch}"`);
  }
  return out;
}
const toNum = (v) => typeof v === "number" ? v : v.trim() === "" ? 0 : Number(v.replace(/,/g, ""));
const isNum = (v) => typeof v === "number" || v.trim() !== "" && !isNaN(Number(v.replace(/,/g, "")));
function matches(v, crit) {
  const c = String(crit).trim();
  const m = /^(>=|<=|<>|>|<|=)?(.*)$/.exec(c);
  const op = m[1] ?? "=";
  const rhs = m[2];
  if (isNum(rhs) && isNum(v)) {
    const a = toNum(v), b = toNum(rhs);
    return op === ">=" ? a >= b : op === "<=" ? a <= b : op === ">" ? a > b : op === "<" ? a < b : op === "<>" ? a !== b : a === b;
  }
  const eq = String(v).trim().toLowerCase() === rhs.toLowerCase();
  return op === "<>" ? !eq : op === "=" ? eq : false;
}
function evaluate(grid, cell, seen = /* @__PURE__ */ new Set()) {
  const raw = (grid[cell] ?? "").trim();
  if (!raw.startsWith("=")) return isNum(raw) && raw !== "" ? toNum(raw) : raw;
  if (seen.has(cell)) throw new Error("A formula points back to itself");
  const next = new Set(seen).add(cell);
  const toks = tokenize(raw.slice(1));
  let p = 0;
  const peek = () => toks[p];
  const take = () => toks[p++];
  const cellVal = (a) => evaluate(grid, a.replace(/\$/g, ""), next);
  const rangeVals = (r) => rangeCells(r.replace(/\$/g, "")).map(cellVal);
  function args() {
    const out = [];
    if (take()?.t !== "(") throw new Error("Missing (");
    if (peek()?.t === ")") {
      take();
      return out;
    }
    for (; ; ) {
      if (peek()?.t === "range") out.push(rangeVals(take().v));
      else out.push(compare());
      const t = take();
      if (t?.t === ")") return out;
      if (t?.t !== ",") throw new Error("Missing ) or ,");
    }
  }
  const flat = (a) => a.flat();
  const nums = (a) => flat(a).filter((v2) => isNum(v2) && String(v2).trim() !== "").map(toNum);
  function call(name) {
    const a = args();
    switch (name) {
      case "SUM":
        return nums(a).reduce((s, n) => s + n, 0);
      case "AVERAGE": {
        const n = nums(a);
        if (!n.length) throw new Error("AVERAGE of nothing");
        return n.reduce((s, x) => s + x, 0) / n.length;
      }
      case "MIN":
        return nums(a).length ? Math.min(...nums(a)) : 0;
      case "MAX":
        return nums(a).length ? Math.max(...nums(a)) : 0;
      case "COUNT":
        return nums(a).length;
      case "COUNTA":
        return flat(a).filter((v2) => String(v2).trim() !== "").length;
      case "COUNTIF": {
        const [r, c] = a;
        return (Array.isArray(r) ? r : [r]).filter((v2) => matches(v2, c)).length;
      }
      case "SUMIF": {
        const [r, c, s] = a;
        const rr = Array.isArray(r) ? r : [r];
        const ss = Array.isArray(s) ? s : s === void 0 ? rr : [s];
        return rr.reduce((t, v2, i) => matches(v2, c) ? t + toNum(ss[i] ?? 0) : t, 0);
      }
      case "IF": {
        const [cond, yes, no] = a;
        const truthy = typeof cond === "string" ? cond.toUpperCase() === "TRUE" : toNum(cond) !== 0;
        return truthy ? yes ?? 1 : no ?? 0;
      }
      case "ROUND": {
        const [v2, d] = a;
        const k = 10 ** toNum(d ?? 0);
        return Math.round(toNum(v2) * k) / k;
      }
      default:
        throw new Error(`Unknown function ${name}`);
    }
  }
  function atom() {
    const t = take();
    if (!t) throw new Error("The formula ends too early");
    if (t.t === "num") return Number(t.v);
    if (t.t === "str") return t.v;
    if (t.t === "ref") return cellVal(t.v);
    if (t.t === "fn") return call(t.v);
    if (t.t === "op" && t.v === "-") return -toNum(atom());
    if (t.t === "(") {
      const v2 = compare();
      if (take()?.t !== ")") throw new Error("Missing )");
      return v2;
    }
    throw new Error(`Unexpected "${t.v}"`);
  }
  function term() {
    let v2 = atom();
    while (peek()?.t === "op" && ["*", "/"].includes(peek().v)) {
      const op = take().v;
      const r = toNum(atom());
      v2 = op === "*" ? toNum(v2) * r : toNum(v2) / r;
    }
    return v2;
  }
  function sum() {
    let v2 = term();
    while (peek()?.t === "op" && ["+", "-", "&"].includes(peek().v)) {
      const op = take().v;
      const r = term();
      v2 = op === "&" ? `${v2}${r}` : op === "+" ? toNum(v2) + toNum(r) : toNum(v2) - toNum(r);
    }
    return v2;
  }
  function compare() {
    const l = sum();
    if (peek()?.t === "op" && [">=", "<=", "<>", "=", ">", "<"].includes(peek().v)) {
      const op = take().v;
      const r = sum();
      if (isNum(l) && isNum(r)) {
        const a = toNum(l), b = toNum(r);
        return Number(op === ">=" ? a >= b : op === "<=" ? a <= b : op === "<>" ? a !== b : op === "=" ? a === b : op === ">" ? a > b : a < b);
      }
      const eq = String(l).toLowerCase() === String(r).toLowerCase();
      return Number(op === "<>" ? !eq : op === "=" ? eq : false);
    }
    return l;
  }
  const v = compare();
  if (p < toks.length) throw new Error(`Unexpected "${toks[p].v}"`);
  return v;
}
function display(grid, cell) {
  try {
    const v = evaluate(grid, cell);
    if (typeof v === "number") {
      const r = Math.round(v * 100) / 100;
      return { text: Number.isInteger(r) ? r.toLocaleString("en-US") : r.toLocaleString("en-US", { maximumFractionDigits: 2 }), value: r };
    }
    return { text: v, value: v };
  } catch (e) {
    return { text: "#ERROR", value: "#ERROR", error: e.message };
  }
}
function shiftFormula(raw, dRow, dCol) {
  if (!raw.startsWith("=")) return raw;
  return raw.replace(/("[^"]*")|(\$?)([A-Z])(\$?)(\d+)/gi, (m, str, cAbs, c, rAbs, r) => {
    if (str) return str;
    const col = cAbs ? c : colName(colIndex(c) + dCol);
    const row = rAbs ? r : String(Number(r) + dRow);
    return `${cAbs}${col}${rAbs}${row}`;
  });
}
export {
  addr,
  colIndex,
  colName,
  display,
  evaluate,
  parseAddr,
  rangeCells,
  shiftFormula
};
