'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { colName, display, parseAddr } from '../workspace/formula';
import { PracticeFrame, Toast } from '../shared';
import { SheetChart } from './SheetChart';
import {
  check,
  ctxOf,
  csvGrid,
  dataRows,
  dims,
  fillDown,
  findReplace,
  headerCol,
  needsAnswer,
  newTab,
  pivotGrid,
  removeDuplicates,
  rowsGrid,
  rowVisible,
  sortBy,
  type Agg,
  type Book,
  type ChartType,
  type Tab,
} from './sheet';

/**
 * The Data Analytics spreadsheet practice (sim "sheet-sim"): a real-feeling sheet with the lesson's
 * dataset (public/datasets), tabs, formulas, sort, filter, formats, validation, conditional
 * formatting, duplicates, find and replace, pivot tables and charts. Tasks are done in order;
 * a task with a question has its own answer box.
 */
type Task = { id: string; text: string; check: string };
type Start = { empty_sheet?: boolean; extra_tab?: { name: string; columns: string[]; rows: (string | number)[][] } };
type Sel = { a: string; b: string };
type Dialog = null | 'sort' | 'filter' | 'validation' | 'cond' | 'find' | 'chart' | 'pivot' | 'format';

const clone = (b: Book): Book => JSON.parse(JSON.stringify(b));
const DATE_FMT = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return s;
  return `${Number(m[3])} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1]} ${m[1]}`;
};
const bounds = (s: Sel) => {
  const p = parseAddr(s.a)!, q = parseAddr(s.b)!;
  return { c0: Math.min(p[0], q[0]), c1: Math.max(p[0], q[0]), r0: Math.min(p[1], q[1]), r1: Math.max(p[1], q[1]) };
};

export function DataSheetSim({ dataset, start, tasks, instructions, success }: { dataset?: string | null; start?: Start; tasks: Task[]; instructions?: string; success?: string }) {
  const [book, setBook] = useState<Book | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const history = useRef<Book[]>([]);
  const [sel, setSel] = useState<Sel>({ a: 'A1', b: 'A1' });
  const [editing, setEditing] = useState<string | null>(null);
  const [inBar, setInBar] = useState(false);
  const [draft, setDraft] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string[]>([]);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'good' | 'bad' } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [renaming, setRenaming] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Load the lesson's dataset (or start empty).
  useEffect(() => {
    let off = false;
    (async () => {
      const tabs: Tab[] = [];
      if (dataset && !start?.empty_sheet) {
        const r = await fetch(`/datasets/${dataset}`).catch(() => null);
        if (!r?.ok) {
          if (!off) setLoadErr('The practice data did not load. Check your connection and reload the page.');
          return;
        }
        tabs.push(newTab(dataset.replace(/\.csv$/, '').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), csvGrid(await r.text())));
      } else tabs.push(newTab('Sheet1'));
      if (start?.extra_tab) tabs.push(newTab(start.extra_tab.name, rowsGrid([start.extra_tab.columns, ...start.extra_tab.rows])));
      if (!off) setBook({ tabs, active: 0, undoUsed: false, duplicated: false, dupRemoved: 0, notes: '' });
    })();
    return () => {
      off = true;
    };
  }, [dataset, start]);

  const say = (text: string, tone: 'info' | 'good' | 'bad' = 'info') => setToast({ text, tone });
  /** Change the workbook (kept for Undo). */
  const change = useCallback((fn: (b: Book, t: Tab) => string | void) => {
    setBook((cur) => {
      if (!cur) return cur;
      history.current = [...history.current.slice(-49), cur];
      const next = clone(cur);
      const msg = fn(next, next.tabs[next.active]);
      if (msg) setTimeout(() => say(msg), 0);
      return next;
    });
  }, []);
  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return say('Nothing to undo.');
    setBook({ ...prev, undoUsed: true, notes: book?.notes ?? prev.notes });
    say('Undone.');
  };

  // Tasks are done in order; a task stays done once passed.
  const current = tasks.find((t) => !done.includes(t.id));
  // Ticked during render (React's "adjust state when something changed" pattern).
  if (book && current && !needsAnswer(current.check) && check(book, current.check)) {
    setDone([...done, current.id]);
    setToast({ text: done.length + 1 >= tasks.length ? 'All done! Well done.' : 'Done! Next step.', tone: 'good' });
  }
  const submitAnswer = () => {
    if (!book || !current) return;
    const a = answers[current.id] ?? '';
    if (check(book, current.check, a)) {
      setDone((d) => [...d, current.id]);
      say(done.length + 1 >= tasks.length ? 'Correct! All done, well done.' : 'Correct! Next step.', 'good');
    } else {
      const answerOnly = current.check.split(';').filter((p) => !p.startsWith('answer_')).every((p) => check(book, p));
      say(answerOnly ? 'Not quite. Look again at the sheet and try another answer.' : 'First do the step in the sheet, then answer.', 'bad');
    }
  };
  const finished = tasks.length > 0 && done.length === tasks.length;

  if (loadErr) return <PracticeFrame title="Practise in the sheet" instructions={instructions}><Toast text={loadErr} tone="bad" /></PracticeFrame>;
  if (!book) return <PracticeFrame title="Practise in the sheet" instructions={instructions}><p className="text-ink/60">Opening the sheet…</p></PracticeFrame>;

  const tab = book.tabs[book.active];
  const ctx = ctxOf(book);
  const d = dims(tab.grid);
  const nCols = Math.min(26, Math.max(d.cols + 6, 10));
  const nRows = Math.max(d.rows + 4, 12);
  const B = bounds(sel);
  const selCol = colName(B.c0);
  const lastRow = Math.max(d.rows, 2);
  const usesNotes = tasks.some((t) => t.check.includes('notes_written'));

  const show = (a: string) => {
    const r = display(tab.grid, a, ctx);
    if (r.error) return { text: r.text, title: r.error };
    const f = tab.cellFmt[a] ?? tab.fmt[a[0]];
    if (typeof r.value === 'number') {
      if (f === '0%') return { text: `${Math.round(r.value * 1000) / 10}%` };
      if (f === '#,##0') return { text: Math.round(r.value).toLocaleString('en-US') };
      return { text: r.text };
    }
    if (f === 'd mmm yyyy') return { text: DATE_FMT(String(r.value)) };
    return { text: r.text };
  };
  const condClass = (a: string) => {
    const rule = tab.cond[a[0]];
    const row = Number(a.slice(1));
    if (!rule || row === 1) return '';
    const v = display(tab.grid, a, ctx).value;
    if (typeof v !== 'number') return '';
    const lt = /^lt(\d+(?:\.\d+)?)$/.exec(rule), gt = /^gt(\d+(?:\.\d+)?)$/.exec(rule);
    if (lt) return v < Number(lt[1]) ? 'bg-red-100 text-red-900' : '';
    if (gt) return v > Number(gt[1]) ? 'bg-emerald-100 text-emerald-900' : '';
    if (rule === 'color_scale') {
      const vs = dataRows(tab).map((r) => display(tab.grid, `${a[0]}${r}`, ctx).value).filter((x): x is number => typeof x === 'number');
      const lo = Math.min(...vs), hi = Math.max(...vs);
      const k = hi > lo ? (v - lo) / (hi - lo) : 0.5;
      return k > 0.75 ? 'bg-emerald-300' : k > 0.5 ? 'bg-emerald-200' : k > 0.25 ? 'bg-emerald-100' : 'bg-emerald-50';
    }
    return '';
  };

  /** Put what was typed into a cell (with validation, and 10% read as 0.1). */
  const commit = (a: string, rawIn: string) => {
    let raw = rawIn;
    const rule = tab.validation[a[0]];
    const row = Number(a.slice(1));
    if (rule && row > 1 && raw.trim() !== '') {
      const iv = /^integer_between_(\d+)_(\d+)_(reject|warn)$/.exec(rule);
      if (iv && !(Number.isInteger(Number(raw)) && Number(raw) >= Number(iv[1]) && Number(raw) <= Number(iv[2]))) {
        if (iv[3] === 'reject') return say(`Rejected: ${tab.grid[`${a[0]}1`] ?? 'this column'} must be a whole number from ${iv[1]} to ${iv[2]}.`, 'bad');
        say('Warning: that value breaks the rule for this column.', 'bad');
      }
    }
    const pct = /^(-?\d+(?:\.\d+)?)\s*%$/.exec(raw.trim());
    change((_b, t) => {
      if (pct) {
        raw = String(Number(pct[1]) / 100);
        t.cellFmt[a] = '0%';
      }
      if (raw === '') delete t.grid[a];
      else t.grid[a] = raw;
    });
  };
  const startEdit = (a: string, initial?: string, bar = false) => {
    setInBar(bar);
    setEditing(a);
    setDraft(initial ?? tab.grid[a] ?? '');
  };
  const finishEdit = (move: 'down' | 'right' | null) => {
    if (!editing) return;
    if (draft !== (tab.grid[editing] ?? '')) commit(editing, draft);
    const p = parseAddr(editing)!;
    const next = move === 'down' ? `${colName(p[0])}${p[1] + 1}` : move === 'right' ? `${colName(Math.min(25, p[0] + 1))}${p[1]}` : editing;
    setEditing(null);
    setSel({ a: next, b: next });
    gridRef.current?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (editing) return;
    const p = parseAddr(sel.a)!;
    const go = (c: number, r: number) => {
      const a = `${colName(Math.max(0, Math.min(25, c)))}${Math.max(1, r)}`;
      if (e.shiftKey) setSel((s) => ({ a: s.a, b: a }));
      else setSel({ a, b: a });
    };
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') return e.preventDefault(), undo();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') return e.preventDefault(), toggleBold();
    if (e.key === 'ArrowDown') return e.preventDefault(), go(p[0], p[1] + 1);
    if (e.key === 'ArrowUp') return e.preventDefault(), go(p[0], p[1] - 1);
    if (e.key === 'ArrowRight' || e.key === 'Tab') return e.preventDefault(), go(p[0] + 1, p[1]);
    if (e.key === 'ArrowLeft') return e.preventDefault(), go(p[0] - 1, p[1]);
    if (e.key === 'Enter' || e.key === 'F2') return e.preventDefault(), startEdit(sel.a);
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      return change((_b, t) => {
        for (let r = B.r0; r <= B.r1; r++) for (let c = B.c0; c <= B.c1; c++) delete t.grid[`${colName(c)}${r}`];
      });
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      startEdit(sel.a, e.key);
    }
  };
  const toggleBold = () =>
    change((_b, t) => {
      const cells: string[] = [];
      for (let r = B.r0; r <= B.r1; r++) for (let c = B.c0; c <= B.c1; c++) cells.push(`${colName(c)}${r}`);
      const allBold = cells.every((a) => t.bold.includes(a));
      t.bold = allBold ? t.bold.filter((a) => !cells.includes(a)) : [...new Set([...t.bold, ...cells])];
    });
  const selectCol = (c: number) => setSel({ a: `${colName(c)}1`, b: `${colName(c)}${Math.max(lastRow, 1)}` });
  const selectRow = (r: number) => setSel({ a: `A${r}`, b: `${colName(Math.max(d.cols - 1, 0))}${r}` });
  const header = (c: number) => tab.grid[`${colName(c)}1`] || `Column ${colName(c)}`;
  const headerOptions = Array.from({ length: d.cols }, (_, c) => ({ c, name: header(c) }));

  const rows = Array.from({ length: nRows }, (_, i) => i + 1).filter((r) => rowVisible(book, tab, r));
  const inSel = (c: number, r: number) => c >= B.c0 && c <= B.c1 && r >= B.r0 && r <= B.r1;
  const tool = 'rounded-lg px-2.5 py-1.5 text-[0.82rem] font-semibold text-ink/80 hover:bg-card disabled:opacity-40';

  return (
    <PracticeFrame title="Practise in the sheet" instructions={instructions} done={finished}>
      <div className="space-y-5">
        {/* Tasks */}
        <aside className="space-y-3 rounded-2xl border border-border bg-card/40 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your tasks</p>
          <ol className="space-y-2">
            {tasks.map((t, i) => {
              const isDone = done.includes(t.id);
              const isCur = current?.id === t.id;
              return (
                <li key={t.id} className={`rounded-2xl px-3 py-2.5 text-[0.95rem] ${isCur ? 'bg-gold/15 text-ink' : isDone ? 'text-ink/50' : 'text-ink/55'}`}>
                  <div className="flex items-start gap-2.5">
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isDone ? 'bg-emerald-600 text-white' : isCur ? 'bg-gold text-ink' : 'bg-border text-ink/60'}`}>{isDone ? '✓' : i + 1}</span>
                    <span className={isCur ? 'font-semibold' : ''}>{t.text}</span>
                  </div>
                  {isCur && needsAnswer(t.check) && (
                    <form
                      className="mt-2 flex gap-2 pl-8"
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitAnswer();
                      }}
                    >
                      <input value={answers[t.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [t.id]: e.target.value })} placeholder="Your answer" aria-label="Your answer" className="min-w-0 flex-1 rounded-xl border border-border bg-white px-3 py-1.5 text-sm" />
                      <button type="submit" className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-semibold text-white">Check</button>
                    </form>
                  )}
                  {isDone && answers[t.id] && <p className="pl-8 text-xs">Your answer: {answers[t.id]}</p>}
                </li>
              );
            })}
          </ol>
          {usesNotes && (
            <label className="block">
              <span className="text-sm font-semibold text-ink">Notes</span>
              <textarea value={book.notes} onChange={(e) => setBook({ ...book, notes: e.target.value })} rows={4} placeholder="Write one line per change you made." className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm" />
            </label>
          )}
          {finished && <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">{success ?? 'Well done: you finished every step.'}</p>}
        </aside>
        <div className="min-w-0">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-0.5 rounded-t-2xl border border-border bg-[#f8fafd] px-2 py-1.5">
            <button type="button" className={tool} onClick={undo} title="Undo (Ctrl+Z)">↶ Undo</button>
            <button type="button" className={`${tool} font-black`} onClick={toggleBold} title="Bold (Ctrl+B)">B</button>
            <button type="button" className={tool} onClick={() => setDialog('format')}>Format</button>
            <button type="button" className={tool} onClick={() => setDialog('sort')}>Sort</button>
            <button type="button" className={tool} onClick={() => setDialog('filter')}>{tab.filter ? 'Filter ●' : 'Filter'}</button>
            <button type="button" className={tool} onClick={() => setDialog('find')}>Find &amp; replace</button>
            <button
              type="button"
              className={tool}
              onClick={() =>
                change((b, t) => {
                  const n = removeDuplicates(t);
                  b.dupRemoved += n;
                  return n ? `${n} duplicate row${n === 1 ? '' : 's'} removed.` : 'No duplicate rows found.';
                })
              }
            >
              Remove duplicates
            </button>
            <button type="button" className={tool} onClick={() => setDialog('validation')}>Data validation</button>
            <button type="button" className={tool} onClick={() => setDialog('cond')}>Conditional formatting</button>
            <button type="button" className={tool} onClick={() => setDialog('pivot')}>Pivot table</button>
            <button type="button" className={tool} onClick={() => setDialog('chart')}>Insert chart</button>
            <button
              type="button"
              className={tool}
              disabled={!(tab.grid[sel.a] ?? '').startsWith('=')}
              title="Copy the formula in the selected cell down"
              onClick={() =>
                change((_b, t) => {
                  const to = B.r1 > B.r0 ? B.r1 : Math.max(...dataRows(t), 2);
                  const n = fillDown(t, `${colName(B.c0)}${B.r0}`, to);
                  return n ? `Formula copied down to ${colName(B.c0)}${to}.` : 'Select the formula cell, or the cells to fill.';
                })
              }
            >
              Fill down
            </button>
          </div>

          {/* Formula bar */}
          <div className="flex items-center gap-2 border-x border-border bg-white px-2 py-1.5">
            <span className="w-16 shrink-0 rounded border border-border px-2 py-0.5 text-center text-sm font-semibold text-ink/70">{sel.a === sel.b ? sel.a : `${sel.a}:${sel.b}`}</span>
            <span className="font-serif italic text-ink/40">fx</span>
            <input
              aria-label="Formula bar"
              value={editing === sel.a ? draft : (tab.grid[sel.a] ?? '')}
              onFocus={() => editing !== sel.a && startEdit(sel.a, undefined, true)}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') finishEdit('down');
                if (e.key === 'Escape') setEditing(null);
              }}
              onBlur={() => editing === sel.a && finishEdit(null)}
              className="min-w-0 flex-1 rounded px-2 py-0.5 font-mono text-sm outline-none focus:ring-1 focus:ring-gold"
            />
          </div>

          {/* Grid */}
          <div ref={gridRef} tabIndex={0} onKeyDown={onKey} className="max-h-[30rem] overflow-auto border border-border outline-none focus:ring-2 focus:ring-gold/50" aria-label="Spreadsheet">
            <table className="border-collapse text-[0.84rem]">
              <thead className="sticky top-0 z-20">
                <tr>
                  <th className="sticky left-0 z-30 w-10 border border-border bg-[#f1f3f4]" />
                  {Array.from({ length: nCols }, (_, c) => (
                    <th key={c} onClick={() => selectCol(c)} className={`min-w-[6.5rem] cursor-pointer border border-border px-2 py-0.5 text-xs font-semibold ${c >= B.c0 && c <= B.c1 ? 'bg-[#d3e3fd] text-ink' : 'bg-[#f1f3f4] text-ink/60'}`}>
                      {colName(c)}
                      {tab.validation[colName(c)] && <span title="Has data validation"> ✓</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r} className={r <= tab.frozen ? 'sticky z-10' : ''} style={r <= tab.frozen ? { top: `${1.6 * r}rem` } : undefined}>
                    <th onClick={() => selectRow(r)} className={`sticky left-0 z-10 cursor-pointer border border-border px-1 text-xs font-semibold ${r >= B.r0 && r <= B.r1 ? 'bg-[#d3e3fd]' : 'bg-[#f1f3f4] text-ink/60'} ${r === tab.frozen ? 'border-b-4 border-b-ink/30' : ''}`}>
                      {r}
                    </th>
                    {Array.from({ length: nCols }, (_, c) => {
                      const a = `${colName(c)}${r}`;
                      const s = show(a);
                      const raw = tab.grid[a] ?? '';
                      const isNum = !s.title && raw !== '' && !isNaN(Number(String(display(tab.grid, a, ctx).value)));
                      const active = a === sel.a;
                      return (
                        <td
                          key={c}
                          onMouseDown={(e) => {
                            if (editing && editing !== a) finishEdit(null);
                            if (e.shiftKey) setSel((x) => ({ a: x.a, b: a }));
                            else setSel({ a, b: a });
                          }}
                          onDoubleClick={() => startEdit(a)}
                          title={s.title}
                          className={`relative h-[1.6rem] max-w-[12rem] cursor-cell truncate border border-[#e2e3e3] px-1.5 ${r <= tab.frozen ? 'bg-white' : ''} ${inSel(c, r) && !active ? 'bg-[#e8f0fe]' : 'bg-white'} ${condClass(a)} ${tab.bold.includes(a) ? 'font-bold' : ''} ${isNum ? 'text-right' : ''} ${s.title ? 'text-red-700' : 'text-ink'} ${active ? 'outline outline-2 -outline-offset-1 outline-[#1a73e8]' : ''}`}
                        >
                          {editing === a && !inBar ? (
                            tab.validation[a[0]] === 'list' && r > 1 ? (
                              <select autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => finishEdit(null)} onKeyDown={(e) => e.key === 'Enter' && finishEdit('down')} className="absolute inset-0 w-full bg-white text-sm">
                                {[...new Set(dataRows(tab).map((rr) => tab.grid[`${a[0]}${rr}`]).filter(Boolean))].sort().map((o) => (
                                  <option key={o}>{o}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                autoFocus
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onBlur={() => finishEdit(null)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') finishEdit('down');
                                  else if (e.key === 'Tab') {
                                    e.preventDefault();
                                    finishEdit('right');
                                  } else if (e.key === 'Escape') setEditing(null);
                                }}
                                className="absolute inset-0 w-full bg-white px-1.5 font-mono text-sm outline outline-2 outline-[#1a73e8]"
                              />
                            )
                          ) : (
                            s.text
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-b-2xl border-x border-b border-border bg-[#f8fafd] px-2 py-1.5">
            <button type="button" className={tool} title="Add a sheet" onClick={() => change((b) => { b.tabs.push(newTab(`Sheet${b.tabs.length + 1}`)); b.active = b.tabs.length - 1; })}>＋</button>
            {book.tabs.map((t, i) =>
              renaming === i ? (
                <input
                  key={i}
                  autoFocus
                  defaultValue={t.name}
                  aria-label="Tab name"
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    setRenaming(null);
                    if (name && name !== t.name) change((b) => { if (b.tabs.some((x, j) => j !== i && x.name.toLowerCase() === name.toLowerCase())) return 'Another tab already has that name.'; b.tabs[i].name = name; });
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                  className="w-36 rounded border border-gold px-2 py-1 text-sm"
                />
              ) : (
                <button key={i} type="button" onClick={() => setBook({ ...book, active: i })} onDoubleClick={() => setRenaming(i)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${i === book.active ? 'bg-white text-[#1a73e8] shadow-sm' : 'text-ink/60 hover:bg-white/70'}`}>
                  {t.name}
                </button>
              ),
            )}
            <span className="ml-auto flex gap-1">
              <button type="button" className={tool} onClick={() => setRenaming(book.active)}>Rename</button>
              <button type="button" className={tool} onClick={() => change((b, t) => { const copy = clone({ ...b, tabs: [t] }).tabs[0]; let name = `Copy of ${t.name}`; for (let k = 2; b.tabs.some((x) => x.name === name); k++) name = `Copy of ${t.name} ${k}`; copy.name = name; b.tabs.splice(b.active + 1, 0, copy); b.duplicated = true; return `Tab duplicated: "${name}".`; })}>Duplicate</button>
              <button type="button" className={tool} disabled={book.tabs.length < 2} onClick={() => confirm(`Delete the tab "${tab.name}"?`) && change((b) => { b.tabs.splice(b.active, 1); b.active = Math.max(0, b.active - 1); })}>Delete</button>
            </span>
          </div>

          {tab.charts.length > 0 && (
            <div className="mt-4 grid gap-4">
              {tab.charts.map((ch) => (
                <SheetChart key={ch.id} book={book} tab={tab} chart={ch} onRemove={() => change((_b, t) => { t.charts = t.charts.filter((x) => x.id !== ch.id); })} />
              ))}
            </div>
          )}

          {dialog && (
            <SheetDialog
              kind={dialog}
              book={book}
              tab={tab}
              selCol={B.c0}
              selRange={sel.a === sel.b ? '' : `${colName(B.c0)}${B.r0}:${colName(B.c1)}${B.r1}`}
              headerOptions={headerOptions}
              onClose={() => setDialog(null)}
              change={change}
              say={say}
            />
          )}
          <Toast text={toast?.text ?? null} tone={toast?.tone} />
          <p className="mt-2 text-xs text-ink/50">Click a cell and type. Start with = for a formula, for example =SUM(E2:E41). Double-click a tab to rename it. Selected column: {selCol}{tab.grid[`${selCol}1`] ? ` (${tab.grid[`${selCol}1`]})` : ''}.</p>
        </div>

      </div>
    </PracticeFrame>
  );
}

/** The dialogs: sort, filter, format, validation, conditional formatting, find and replace, pivot table, chart. */
function SheetDialog({
  kind,
  book,
  tab,
  selCol,
  selRange,
  headerOptions,
  onClose,
  change,
  say,
}: {
  kind: Exclude<Dialog, null>;
  book: Book;
  tab: Tab;
  selCol: number;
  selRange: string;
  headerOptions: { c: number; name: string }[];
  onClose: () => void;
  change: (fn: (b: Book, t: Tab) => string | void) => void;
  say: (t: string, tone?: 'info' | 'good' | 'bad') => void;
}) {
  const [col, setCol] = useState(selCol);
  const [dir, setDir] = useState<'asc' | 'desc'>('asc');
  const [useRange, setUseRange] = useState(Boolean(selRange));
  const [fop, setFop] = useState<'values' | '>' | '<' | '>=' | '<=' | '='>('values');
  const [fnum, setFnum] = useState('');
  const [fvals, setFvals] = useState<string[]>([]);
  const [find, setFind] = useState('');
  const [repl, setRepl] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [whole, setWhole] = useState(false);
  const [vkind, setVkind] = useState<'list' | 'integer'>('list');
  const [vmin, setVmin] = useState('1');
  const [vmax, setVmax] = useState('200');
  const [reject, setReject] = useState(true);
  const [ckind, setCkind] = useState<'lt' | 'gt' | 'color_scale'>('lt');
  const [cnum, setCnum] = useState('50');
  const [fmt, setFmt] = useState('#,##0');
  const [pRows, setPRows] = useState(headerOptions[0]?.name ?? '');
  const [pCols, setPCols] = useState('');
  const [pVals, setPVals] = useState('');
  const [pAgg, setPAgg] = useState<Agg>('COUNTA');
  const [cType, setCType] = useState<ChartType>('column');
  const [cTitle, setCTitle] = useState('');
  const [cRange, setCRange] = useState(selRange);
  const values = useMemo(() => [...new Set(dataRows(tab).map((r) => String(display(tab.grid, `${colName(col)}${r}`, ctxOf(book)).value)))].sort(), [tab, col, book]);
  const L = colName(col);
  const colSelect = (
    <label className="block text-sm">
      Column{' '}
      <select value={col} onChange={(e) => setCol(Number(e.target.value))} className="rounded-lg border border-border px-2 py-1">
        {headerOptions.map((h) => (
          <option key={h.c} value={h.c}>
            {colName(h.c)}: {h.name}
          </option>
        ))}
      </select>
    </label>
  );
  const field = 'rounded-lg border border-border px-2 py-1 text-sm';
  const ok = (fn: () => void) => () => {
    fn();
    onClose();
  };
  const body = {
    format: (
      <>
        {colSelect}
        <label className="block text-sm">
          Number format{' '}
          <select value={fmt} onChange={(e) => setFmt(e.target.value)} className={field}>
            <option value="#,##0">Number with commas (1,234)</option>
            <option value="d mmm yyyy">Date (4 Jan 2027)</option>
            <option value="0%">Percent (10%)</option>
            <option value="">Automatic</option>
          </select>
        </label>
        <label className="block text-sm">
          Freeze{' '}
          <select value={tab.frozen} onChange={(e) => change((_b, t) => { t.frozen = Number(e.target.value); })} className={field}>
            <option value={0}>No rows</option>
            <option value={1}>1 row (the headers)</option>
            <option value={2}>2 rows</option>
          </select>
        </label>
        <Btns onCancel={onClose} onOk={ok(() => change((_b, t) => { if (fmt) t.fmt[L] = fmt; else delete t.fmt[L]; return `Column ${L} formatted.`; }))} />
      </>
    ),
    sort: (
      <>
        {selRange && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={useRange} onChange={(e) => setUseRange(e.target.checked)} /> Sort only the selected range ({selRange})
          </label>
        )}
        {colSelect}
        <label className="block text-sm">
          Order{' '}
          <select value={dir} onChange={(e) => setDir(e.target.value as 'asc' | 'desc')} className={field}>
            <option value="asc">A → Z (smallest first)</option>
            <option value="desc">Z → A (largest first)</option>
          </select>
        </label>
        <Btns
          onCancel={onClose}
          onOk={ok(() =>
            change((b, t) => {
              if (useRange && selRange) {
                const [a, z] = selRange.split(':');
                const p = parseAddr(a)!, q = parseAddr(z)!;
                sortBy(b, t, col, dir, { r0: p[1], r1: q[1], c0: p[0], c1: q[0] });
              } else sortBy(b, t, col, dir);
              return `Sorted by ${t.grid[`${L}1`] ?? L}, ${dir === 'asc' ? 'A → Z' : 'Z → A'}. The header row stays at the top.`;
            }),
          )}
        />
      </>
    ),
    filter: (
      <>
        {colSelect}
        <label className="block text-sm">
          Show rows where{' '}
          <select value={fop} onChange={(e) => setFop(e.target.value as typeof fop)} className={field}>
            <option value="values">the value is one of…</option>
            <option value=">">is greater than</option>
            <option value="<">is less than</option>
            <option value=">=">is greater than or equal to</option>
            <option value="<=">is less than or equal to</option>
            <option value="=">is equal to</option>
          </select>
        </label>
        {fop === 'values' ? (
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border p-2 text-sm">
            {values.map((v) => (
              <label key={v} className="flex items-center gap-2">
                <input type="checkbox" checked={fvals.includes(v)} onChange={(e) => setFvals(e.target.checked ? [...fvals, v] : fvals.filter((x) => x !== v))} /> {v || '(blank)'}
              </label>
            ))}
          </div>
        ) : (
          <input value={fnum} onChange={(e) => setFnum(e.target.value)} inputMode="decimal" placeholder="Number" className={field} />
        )}
        <div className="flex flex-wrap justify-between gap-2">
          <button type="button" disabled={!tab.filter} onClick={ok(() => change((_b, t) => { t.filter = null; return 'Filter cleared: all rows show.'; }))} className="rounded-full px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-40">
            Clear filter
          </button>
          <Btns
            onCancel={onClose}
            onOk={() => {
              if (fop === 'values' ? !fvals.length : fnum.trim() === '' || isNaN(Number(fnum))) return say(fop === 'values' ? 'Tick at least one value.' : 'Type a number.', 'bad');
              ok(() => change((b, t) => { t.filter = fop === 'values' ? { col, values: fvals } : { col, op: fop, num: Number(fnum) }; const n = dataRows(t).filter((r) => rowVisible(b, t, r)).length; return `Filter on: ${n} row${n === 1 ? '' : 's'} showing.`; }))();
            }}
          />
        </div>
      </>
    ),
    find: (
      <>
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find" aria-label="Find" className={`${field} w-full`} />
        <input value={repl} onChange={(e) => setRepl(e.target.value)} placeholder="Replace with (leave empty to remove)" aria-label="Replace with" className={`${field} w-full`} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} /> Match case</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={whole} onChange={(e) => setWhole(e.target.checked)} /> Match entire cell contents</label>
        <Btns okLabel="Replace all" onCancel={onClose} onOk={ok(() => change((_b, t) => { const n = findReplace(t, find, repl, { matchCase, whole }); return n ? `Replaced in ${n} cell${n === 1 ? '' : 's'}.` : `"${find}" was not found.`; }))} />
      </>
    ),
    validation: (
      <>
        {colSelect}
        <label className="block text-sm">
          Criteria{' '}
          <select value={vkind} onChange={(e) => setVkind(e.target.value as 'list' | 'integer')} className={field}>
            <option value="list">Dropdown (the values already in this column)</option>
            <option value="integer">Whole number between…</option>
          </select>
        </label>
        {vkind === 'integer' && (
          <div className="flex items-center gap-2 text-sm">
            <input value={vmin} onChange={(e) => setVmin(e.target.value)} className={`${field} w-20`} aria-label="Smallest" /> and <input value={vmax} onChange={(e) => setVmax(e.target.value)} className={`${field} w-20`} aria-label="Largest" />
          </div>
        )}
        <label className="block text-sm">
          If the data is invalid{' '}
          <select value={reject ? 'reject' : 'warn'} onChange={(e) => setReject(e.target.value === 'reject')} className={field}>
            <option value="reject">Reject the input</option>
            <option value="warn">Show a warning</option>
          </select>
        </label>
        <div className="flex flex-wrap justify-between gap-2">
          <button type="button" disabled={!tab.validation[L]} onClick={ok(() => change((_b, t) => { delete t.validation[L]; return 'Validation removed.'; }))} className="rounded-full px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-40">Remove rule</button>
          <Btns onCancel={onClose} onOk={ok(() => change((_b, t) => { t.validation[L] = vkind === 'list' ? 'list' : `integer_between_${Math.round(Number(vmin))}_${Math.round(Number(vmax))}_${reject ? 'reject' : 'warn'}`; return `Data validation added to column ${L}.`; }))} />
        </div>
      </>
    ),
    cond: (
      <>
        {colSelect}
        <label className="block text-sm">
          Format cells if{' '}
          <select value={ckind} onChange={(e) => setCkind(e.target.value as typeof ckind)} className={field}>
            <option value="lt">Less than (red)</option>
            <option value="gt">Greater than (green)</option>
            <option value="color_scale">Colour scale (light to dark green)</option>
          </select>
        </label>
        {ckind !== 'color_scale' && <input value={cnum} onChange={(e) => setCnum(e.target.value)} inputMode="decimal" aria-label="Value" className={field} />}
        <div className="flex flex-wrap justify-between gap-2">
          <button type="button" disabled={!tab.cond[L]} onClick={ok(() => change((_b, t) => { delete t.cond[L]; return 'Rule removed.'; }))} className="rounded-full px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-40">Remove rule</button>
          <Btns onCancel={onClose} onOk={ok(() => change((_b, t) => { t.cond[L] = ckind === 'color_scale' ? 'color_scale' : `${ckind}${Number(cnum)}`; return `Conditional formatting added to column ${L}.`; }))} />
        </div>
      </>
    ),
    pivot: (
      <>
        <p className="text-sm text-ink/70">From the data in &ldquo;{tab.name}&rdquo;. A new tab opens with the pivot table.</p>
        {(['Rows', 'Columns', 'Values'] as const).map((k) => (
          <label key={k} className="block text-sm">
            {k}{' '}
            <select value={k === 'Rows' ? pRows : k === 'Columns' ? pCols : pVals} onChange={(e) => (k === 'Rows' ? setPRows : k === 'Columns' ? setPCols : setPVals)(e.target.value)} className={field}>
              {k !== 'Rows' && <option value="">{k === 'Columns' ? '(none)' : '(count the rows)'}</option>}
              {headerOptions.map((h) => (
                <option key={h.c} value={h.name}>
                  {h.name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="block text-sm">
          Summarise by{' '}
          <select value={pAgg} onChange={(e) => setPAgg(e.target.value as Agg)} className={field}>
            <option value="COUNTA">COUNTA (how many)</option>
            <option value="SUM">SUM (total)</option>
            <option value="AVERAGE">AVERAGE</option>
          </select>
        </label>
        <Btns
          okLabel="Create"
          onCancel={onClose}
          onOk={() => {
            if (headerCol(tab, pRows) < 0) return say('Pick a column for Rows.', 'bad');
            if (pAgg !== 'COUNTA' && !pVals) return say('Pick the column to add up or average under Values.', 'bad');
            ok(() =>
              change((b, t) => {
                const p = { source: t.name, rows: pRows, cols: pCols, values: pVals, agg: pAgg };
                const pt = newTab(`Pivot table ${b.tabs.filter((x) => x.pivot).length + 1}`, pivotGrid(b, t, p));
                pt.pivot = p;
                pt.bold = ['A1', 'B1', 'A2'];
                b.tabs.push(pt);
                b.active = b.tabs.length - 1;
                return 'Pivot table created in a new tab.';
              }),
            )();
          }}
        />
      </>
    ),
    chart: (
      <>
        <label className="block text-sm">
          Chart type{' '}
          <select value={cType} onChange={(e) => setCType(e.target.value as ChartType)} className={field}>
            <option value="column">Column</option>
            <option value="bar">Bar</option>
            <option value="line">Line</option>
            <option value="pie">Pie</option>
          </select>
        </label>
        <label className="block text-sm">
          Data range{' '}
          <input value={cRange} onChange={(e) => setCRange(e.target.value.toUpperCase())} placeholder="I1:J6" className={`${field} w-28`} />
          <span className="block text-xs text-ink/55">Labels in the first column, numbers next to them. Select the cells first and the range fills in.</span>
        </label>
        <label className="block text-sm">
          Title <input value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Sales by product, January 2027 (KES)" className={`${field} w-full`} />
        </label>
        <Btns
          okLabel="Insert"
          onCancel={onClose}
          onOk={() => {
            if (!/^[A-Z]\d+:[A-Z]\d+$/.test(cRange)) return say('Type a range like I1:J6, or select the cells before you open this.', 'bad');
            ok(() => change((_b, t) => { t.charts.push({ id: `c${Date.now()}`, type: cType, title: cTitle.trim(), range: cRange }); return 'Chart inserted below the sheet.'; }))();
          }}
        />
      </>
    ),
  }[kind];
  const titles = { format: 'Format', sort: 'Sort', filter: 'Filter', find: 'Find and replace', validation: 'Data validation', cond: 'Conditional formatting', pivot: 'Pivot table', chart: 'Insert chart' };
  return (
    <div className="mt-3 space-y-3 rounded-2xl border-2 border-[#1a73e8]/40 bg-white p-4 shadow-sm" role="dialog" aria-label={titles[kind]}>
      <p className="font-semibold text-ink">{titles[kind]}</p>
      {body}
    </div>
  );
}

function Btns({ onOk, onCancel, okLabel = 'Done' }: { onOk: () => void; onCancel: () => void; okLabel?: string }) {
  return (
    <div className="flex justify-end gap-2">
      <button type="button" onClick={onCancel} className="rounded-full px-4 py-1.5 text-sm font-semibold text-ink/60 hover:text-ink">Cancel</button>
      <button type="button" onClick={onOk} className="rounded-full bg-[#1a73e8] px-4 py-1.5 text-sm font-semibold text-white">{okLabel}</button>
    </div>
  );
}

