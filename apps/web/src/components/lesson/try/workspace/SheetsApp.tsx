'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { addr, colName, display, parseAddr, rangeCells, shiftFormula } from './formula';
import { dataRows, grid2, pivotTable, visibleRows } from './state';
import { AppBar, Menu, Modal, ShareDialog, ghost, input, primary, renameItem, type AppProps } from './ui';

const toRange = (a: string, b: string) => {
  const p = parseAddr(a)!, q = parseAddr(b)!;
  return `${addr(Math.min(p[0], q[0]), Math.min(p[1], q[1]))}:${addr(Math.max(p[0], q[0]), Math.max(p[1], q[1]))}`;
};

/** Google Sheets look-alike with a real formula engine. */
export function SheetsApp({ ws, update, mode, say }: AppProps) {
  const s = ws.sheet;
  const used = Object.keys(s.grid).map(parseAddr).filter(Boolean) as [number, number][];
  const COLS = Math.max(6, ...used.map((u) => u[0] + 2));
  const ROWS = Math.max(10, ...used.map((u) => u[1] + 2));
  const [sel, setSel] = useState('A1');
  const [anchor, setAnchor] = useState('A1');
  const [dragging, setDragging] = useState(false);
  const [fillTo, setFillTo] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | 'sort' | 'chart' | 'cond' | 'history' | 'share'>(null);
  const [filterMenu, setFilterMenu] = useState<string | null>(null);
  const [filterOn, setFilterOn] = useState(Boolean(s.filter));
  const bar = useRef<HTMLInputElement>(null);
  const range = toRange(anchor, sel);
  const inRange = (a: string) => rangeCells(range).includes(a);

  // Sort dialog / chart / conditional-format form state.
  const [sortCol, setSortCol] = useState('C');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [header, setHeader] = useState(true);
  const [chartType, setChartType] = useState<'column' | 'pie' | 'line'>('column');
  const [chartTitle, setChartTitle] = useState('');
  const [condRange, setCondRange] = useState('C2:C6');
  const [condText, setCondText] = useState('Not paid');

  const raw = (a: string) => s.grid[a] ?? '';
  const commit = (a: string, value: string) =>
    update((w) => {
      if (value === '') delete w.sheet.grid[a];
      else w.sheet.grid[a] = value;
    });
  const select = (a: string, extend = false) => {
    if (draft !== null) {
      commit(sel, draft);
      setDraft(null);
    }
    setSel(a);
    if (!extend) setAnchor(a);
    update((w) => void (w.sheet.selected = a));
  };
  const move = (dc: number, dr: number) => {
    const [c, r] = parseAddr(sel)!;
    const next = addr(Math.min(COLS - 1, Math.max(0, c + dc)), Math.min(ROWS, Math.max(1, r + dr)));
    select(next);
  };

  useEffect(() => {
    const up = () => {
      setDragging(false);
      if (fillTo) {
        // Fill handle: copy the selected cell(s) down to fillTo, shifting references.
        const [c0, r0] = parseAddr(anchor)!;
        const [c1, r1] = parseAddr(sel)!;
        const [, rt] = parseAddr(fillTo)!;
        if (rt > Math.max(r0, r1)) {
          update((w) => {
            for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) {
              const src = addr(c, Math.max(r0, r1));
              for (let r = Math.max(r0, r1) + 1; r <= rt; r++) w.sheet.grid[addr(c, r)] = shiftFormula(w.sheet.grid[src] ?? '', r - Math.max(r0, r1), 0);
            }
          });
          say('Filled down. Each row got its own formula.', 'good');
        }
        setFillTo(null);
      }
    };
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, [fillTo, anchor, sel, update, say]);

  const rows = useMemo(() => {
    const all = Array.from({ length: ROWS }, (_, i) => i + 1);
    if (!s.filter) return all;
    const keep = new Set(visibleRows(ws));
    return all.filter((r) => r === 1 || keep.has(r) || !dataRows(ws).includes(r));
  }, [ROWS, s.filter, ws]);

  const headerName = (c: string) => String(display(s.grid, `${c}1`).value || c);
  const cellText = (a: string) => {
    const d = display(s.grid, a);
    if (s.fmt[a] === 'KES' && typeof d.value === 'number') return `KSh ${d.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return d.text;
  };
  const isRed = (a: string) => s.cond.some((rg) => rangeCells(rg).includes(a)) && String(display(s.grid, a).value).toLowerCase() === condText.toLowerCase();

  const sortNow = () => {
    const rowsData = dataRows(ws);
    const start = header ? 2 : 1;
    const list = (header ? rowsData : [1, ...rowsData]).filter((r) => r >= start);
    const snapshot = list.map((r) => Array.from({ length: COLS }, (_, c) => raw(addr(c, r))));
    const key = (row: string[]) => {
      const v = display(grid2([row.map((x) => (x.startsWith('=') ? '' : x))]), `${sortCol}1`).value;
      return v;
    };
    snapshot.sort((a, b) => {
      const x = key(a), y = key(b);
      const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return sortDir === 'asc' ? d : -d;
    });
    update((w) => {
      list.forEach((r, i) => snapshot[i].forEach((v, c) => (v === '' ? delete w.sheet.grid[addr(c, r)] : (w.sheet.grid[addr(c, r)] = v))));
      w.sheet.sortedBy = `${sortCol} ${sortDir}`;
    });
    setDialog(null);
    say(`Sorted by ${headerName(sortCol)}, ${sortDir === 'asc' ? 'A to Z' : 'Z to A'}.`, 'good');
  };

  const pt = pivotTable(ws);
  const headers = Array.from({ length: COLS }, (_, c) => colName(c)).filter((c) => s.grid[`${c}1`]);

  return (
    <div className="relative bg-white" onKeyDown={(e) => {
      if (draft !== null || (e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'SELECT') return;
      if (e.key === 'ArrowDown') (e.preventDefault(), move(0, 1));
      else if (e.key === 'ArrowUp') (e.preventDefault(), move(0, -1));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), move(-1, 0));
      else if (e.key === 'ArrowRight' || e.key === 'Tab') (e.preventDefault(), move(1, 0));
      else if (e.key === 'Delete' || e.key === 'Backspace') commit(sel, '');
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setDraft(e.key);
        setTimeout(() => bar.current?.focus(), 0);
      }
    }}>
      <AppBar app="sheets" title={s.title} placeholder="Untitled spreadsheet" onTitle={(t) => update((w) => (renameItem(w, w.sheet.title || 'Untitled spreadsheet', t, 'sheet'), void (w.sheet.title = t)))}>
        <button type="button" className={primary} onClick={() => setDialog('share')}>
          Share
        </button>
      </AppBar>
      <div className="flex flex-wrap items-center gap-1 border-b border-[#e3ddd0] px-2 py-1">
        <Menu label="File" items={[{ label: 'Version history → See version history', onClick: () => (update((w) => void (w.sheet.historyOpened = true)), setDialog('history')) }, { label: 'Share', onClick: () => setDialog('share') }]} />
        <Menu label="View" items={[{ label: 'Freeze → 1 row', onClick: () => (update((w) => void (w.sheet.frozen = 1)), say('Row 1 is frozen: it stays visible when you scroll.', 'good')) }, { label: 'Freeze → No rows', onClick: () => update((w) => void (w.sheet.frozen = 0)) }]} />
        <Menu label="Insert" items={[{ label: 'Chart', onClick: () => (setChartTitle(''), setDialog('chart')) }, { label: 'Pivot table', onClick: () => (update((w) => void (w.sheet.pivot ??= { rows: '', values: '', columns: '' })), say('Pivot table added below. Choose Rows and Values.', 'good')) }]} />
        <Menu label="Format" items={[{ label: 'Number → Currency (KSh)', onClick: () => (update((w) => rangeCells(range).forEach((a) => (w.sheet.fmt[a] = 'KES'))), say(`${range} shows Kenyan Shillings now.`, 'good')) }, { label: 'Conditional formatting', onClick: () => (setCondRange(range.includes(':') ? range : 'C2:C6'), setDialog('cond')) }]} />
        <Menu
          label="Data"
          items={[
            { label: 'Sort range…', onClick: () => (setSortCol(parseAddr(sel) ? colName(parseAddr(sel)![0]) : 'A'), setDialog('sort')) },
            filterOn ? { label: 'Remove filter', onClick: () => (setFilterOn(false), update((w) => void (w.sheet.filter = null))) } : { label: 'Create a filter', onClick: () => (setFilterOn(true), say('Filter buttons are now in the header row.', 'good')) },
          ]}
        />
        <span className="mx-1 h-6 w-px bg-[#e3ddd0]" />
        <button type="button" aria-label="Bold" className={`${ghost} font-black`} onClick={() => update((w) => rangeCells(range).forEach((a) => (w.sheet.bold[a] = !w.sheet.bold[sel])))}>
          B
        </button>
        <button type="button" className={ghost} onClick={() => update((w) => rangeCells(range).forEach((a) => (w.sheet.fmt[a] = 'KES')))} title="Format as KSh">
          KSh
        </button>
        <span className="ml-auto text-xs text-ink/50">Selected: {range.split(':')[0] === range.split(':')[1] ? sel : range}</span>
      </div>
      <div className="flex items-center gap-2 border-b border-[#e3ddd0] px-2 py-1">
        <span className="w-14 rounded border border-[#e3ddd0] px-2 py-1 text-center text-sm font-semibold">{sel}</span>
        <span className="font-serif italic text-ink/50">fx</span>
        <input
          ref={bar}
          value={draft ?? raw(sel)}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => draft === null && setDraft(raw(sel))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault();
              commit(sel, draft ?? raw(sel));
              setDraft(null);
              const [c, r] = parseAddr(sel)!;
              const next = e.key === 'Enter' ? addr(c, r + 1) : addr(c + 1, r);
              setSel(next);
              setAnchor(next);
              update((w) => void (w.sheet.selected = next));
              (e.target as HTMLInputElement).blur();
            }
            if (e.key === 'Escape') (setDraft(null), (e.target as HTMLInputElement).blur());
          }}
          aria-label="Formula bar"
          className="min-w-0 flex-1 rounded border border-transparent px-2 py-1 font-mono text-sm outline-none focus:border-[#0f9d58]"
          placeholder="Click a cell, then type. Formulas start with ="
        />
      </div>

      <div className="max-h-[22rem] overflow-auto" tabIndex={0} aria-label="Spreadsheet grid">
        <table className="border-collapse text-sm select-none">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="sticky left-0 z-20 w-10 border border-[#e3ddd0] bg-[#f8f9fa]" />
              {Array.from({ length: COLS }, (_, c) => colName(c)).map((c) => (
                <th key={c} className={`group relative border border-[#e3ddd0] bg-[#f8f9fa] px-2 py-1 font-normal text-ink/60 ${s.fitted.includes(c) ? 'min-w-[11rem]' : 'min-w-[6.5rem]'}`}>
                  {c}
                  <button type="button" title="Fit column to data" onClick={() => (update((w) => void (w.sheet.fitted.includes(c) || w.sheet.fitted.push(c))), say(`Column ${c} now fits its longest value.`, 'good'))} className="absolute right-0 top-0 hidden h-full px-1 text-xs text-[#0f9d58] group-hover:block">
                    ↔
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r} className={r === 1 && s.frozen ? 'sticky top-[1.85rem] z-10 shadow-[0_2px_0_#9aa0a6]' : ''}>
                <th className="sticky left-0 z-10 border border-[#e3ddd0] bg-[#f8f9fa] px-2 font-normal text-ink/60">{r}</th>
                {Array.from({ length: COLS }, (_, c) => {
                  const a = addr(c, r);
                  const isSel = a === sel;
                  const fillPreview = fillTo && parseAddr(fillTo)![1] >= r && r > parseAddr(sel)![1] && c === parseAddr(sel)![0];
                  const d = display(s.grid, a);
                  return (
                    <td
                      key={a}
                      onMouseDown={(e) => {
                        if ((e.target as HTMLElement).dataset.fill) return;
                        select(a, e.shiftKey);
                        setDragging(true);
                      }}
                      onMouseEnter={() => {
                        if (dragging) setSel(a);
                        if (fillTo) setFillTo(a);
                      }}
                      onDoubleClick={() => (setDraft(raw(a)), setTimeout(() => bar.current?.focus(), 0))}
                      title={d.error}
                      className={`relative h-8 cursor-cell whitespace-nowrap border border-[#e3ddd0] px-2 ${isSel ? 'outline outline-2 -outline-offset-1 outline-[#1a73e8]' : ''} ${inRange(a) && !isSel ? 'bg-[#e8f0fe]' : ''} ${fillPreview ? 'bg-[#e6f4ea]' : ''} ${s.bold[a] ? 'font-bold' : ''} ${isRed(a) ? 'bg-red-100 text-red-700' : ''} ${typeof d.value === 'number' || s.fmt[a] ? 'text-right' : ''} ${d.error ? 'text-red-600' : ''}`}
                    >
                      {r === 1 && filterOn && s.grid[a] ? (
                        <span className="flex items-center justify-between gap-1">
                          {cellText(a)}
                          <button type="button" aria-label={`Filter ${headerName(colName(c))}`} onMouseDown={(e) => e.stopPropagation()} onClick={() => setFilterMenu(colName(c))} className={`rounded px-1 text-xs ${s.filter?.col === colName(c) ? 'bg-[#0f9d58] text-white' : 'text-[#0f9d58]'}`}>
                            ▼
                          </button>
                        </span>
                      ) : (
                        cellText(a)
                      )}
                      {isSel && <span data-fill="1" onMouseDown={(e) => (e.stopPropagation(), setFillTo(a))} title="Fill handle: drag down" className="absolute -bottom-1 -right-1 z-10 h-2.5 w-2.5 cursor-crosshair border border-white bg-[#1a73e8]" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-[#e3ddd0] px-3 py-1.5 text-xs text-ink/50">Click a cell and type (Enter to finish). Drag across cells to select a range. Drag the small blue square to fill down.</p>

      {filterMenu && (
        <Modal title={`Filter: ${headerName(filterMenu)}`} onClose={() => setFilterMenu(null)}>
          <p className="mb-2 text-sm text-ink/60">Show only:</p>
          {[...new Set(dataRows(ws).map((r) => String(display(s.grid, `${filterMenu}${r}`).value)))].map((v) => (
            <button key={v} type="button" className="mb-1 block w-full rounded-lg px-3 py-2 text-left hover:bg-[#f1f3f4]" onClick={() => (update((w) => void (w.sheet.filter = { col: filterMenu, value: v })), setFilterMenu(null), say(`Showing only ${v}.`, 'good'))}>
              ☑ {v}
            </button>
          ))}
          <button type="button" className={`${ghost} mt-2`} onClick={() => (update((w) => void (w.sheet.filter = null)), setFilterMenu(null))}>
            Show all
          </button>
        </Modal>
      )}

      {s.charts.length > 0 && (
        <div className="grid gap-3 border-t border-[#e3ddd0] p-3 sm:grid-cols-2">
          {s.charts.map((ch, i) => (
            <div key={i} className="rounded-xl border border-[#e3ddd0] p-3">
              <input value={ch.title} onChange={(e) => update((w) => void (w.sheet.charts[i].title = e.target.value))} placeholder="Chart title (click to edit)" aria-label="Chart title" className="mb-2 w-full rounded border border-transparent text-center text-sm font-semibold outline-none hover:border-[#e3ddd0]" />
              <MiniChart ws={ws} type={ch.type} />
            </div>
          ))}
        </div>
      )}

      {s.pivot && (
        <div className="border-t border-[#e3ddd0] p-3">
          <p className="mb-2 font-semibold text-ink">Pivot table</p>
          <div className="mb-3 flex flex-wrap gap-2 text-sm">
            {(['rows', 'columns', 'values'] as const).map((k) => (
              <label key={k} className="flex items-center gap-1">
                {k === 'rows' ? 'Rows' : k === 'columns' ? 'Columns' : 'Values (SUM)'}
                <select value={s.pivot![k]} onChange={(e) => update((w) => void (w.sheet.pivot![k] = e.target.value))} className="rounded border border-[#d4cbb8] px-1 py-1">
                  <option value="">Add…</option>
                  {headers.map((c) => (
                    <option key={c} value={headerName(c)}>
                      {headerName(c)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {pt && (
            <table className="border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border border-[#e3ddd0] bg-[#e6f4ea] px-2 py-1 text-left">{s.pivot.rows}</th>
                  {s.pivot.columns && pt.cols.map((c) => <th key={c} className="border border-[#e3ddd0] bg-[#e6f4ea] px-2 py-1">{c}</th>)}
                  <th className="border border-[#e3ddd0] bg-[#e6f4ea] px-2 py-1">Grand total</th>
                </tr>
              </thead>
              <tbody>
                {pt.rows.map((r) => (
                  <tr key={r}>
                    <td className="border border-[#e3ddd0] px-2 py-1">{r}</td>
                    {s.pivot!.columns && pt.cols.map((c) => <td key={c} className="border border-[#e3ddd0] px-2 py-1 text-right">{(pt.totals[r][c] ?? 0).toLocaleString('en-US')}</td>)}
                    <td className="border border-[#e3ddd0] px-2 py-1 text-right font-semibold">{pt.grand(r).toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {dialog === 'sort' && (
        <Modal title="Sort range" onClose={() => setDialog(null)}>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> Data has header row
          </label>
          <div className="mt-3 flex gap-2">
            <select value={sortCol} onChange={(e) => setSortCol(e.target.value)} className={input} aria-label="Sort by">
              {Array.from({ length: COLS }, (_, c) => colName(c)).filter((c) => s.grid[`${c}1`]).map((c) => (
                <option key={c} value={c}>
                  Sort by {header ? headerName(c) : `Column ${c}`}
                </option>
              ))}
            </select>
            <select value={sortDir} onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')} className={input} aria-label="Order">
              <option value="asc">A → Z</option>
              <option value="desc">Z → A</option>
            </select>
          </div>
          <div className="mt-4 flex justify-end">
            <button type="button" className={primary} onClick={sortNow}>
              Sort
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'chart' && (
        <Modal title="Insert chart" onClose={() => setDialog(null)}>
          <label className="text-sm">
            Chart type
            <select value={chartType} onChange={(e) => setChartType(e.target.value as 'column')} className={`${input} mt-1`}>
              <option value="column">Column chart</option>
              <option value="pie">Pie chart</option>
              <option value="line">Line chart</option>
            </select>
          </label>
          <label className="mt-3 block text-sm">
            Chart title
            <input value={chartTitle} onChange={(e) => setChartTitle(e.target.value)} className={`${input} mt-1`} placeholder="e.g. Harvest 2026 by crop (kg)" />
          </label>
          <div className="mt-4 flex justify-end">
            <button type="button" className={primary} onClick={() => (update((w) => void w.sheet.charts.push({ type: chartType, title: chartTitle.trim() })), setDialog(null), say(`${chartType[0].toUpperCase() + chartType.slice(1)} chart inserted.`, 'good'))}>
              Insert
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'cond' && (
        <Modal title="Conditional formatting" onClose={() => setDialog(null)}>
          <label className="text-sm">
            Apply to range
            <input value={condRange} onChange={(e) => setCondRange(e.target.value.toUpperCase())} className={`${input} mt-1`} />
          </label>
          <label className="mt-3 block text-sm">
            Format cells if… Text is exactly
            <input value={condText} onChange={(e) => setCondText(e.target.value)} className={`${input} mt-1`} />
          </label>
          <p className="mt-2 text-sm">
            Formatting style: <span className="rounded bg-red-100 px-2 text-red-700">red</span>
          </p>
          <div className="mt-4 flex justify-end">
            <button type="button" className={primary} onClick={() => (update((w) => void (w.sheet.cond.includes(condRange) || w.sheet.cond.push(condRange))), setDialog(null), say(`Cells in ${condRange} turn red when they say ${condText}.`, 'good'))}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'history' && (
        <Modal title="Version history" onClose={() => setDialog(null)}>
          <ul className="space-y-2">
            <li className="rounded-lg bg-[#e8f0fe] px-3 py-2 text-sm">
              <b>Current version</b>
            </li>
            {[...s.history].reverse().map((h) => (
              <li key={h.version} className="flex items-center justify-between gap-2 rounded-lg border border-[#e3ddd0] px-3 py-2 text-sm">
                <span>
                  <b>{h.version}</b>
                  <span className="block text-ink/60">{h.note}</span>
                </span>
                {h.rows && (
                  <button type="button" className={primary} onClick={() => (update((w) => ((w.sheet.grid = grid2(h.rows)), void (w.sheet.restored = true))), setDialog(null), say(`Restored the version from ${h.version}. The deleted row is back.`, 'good'))}>
                    Restore this version
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {dialog === 'share' && <ShareDialog ws={ws} update={update} itemName={s.title || 'Untitled spreadsheet'} kind="sheet" onClose={() => setDialog(null)} say={say} />}
    </div>
  );
}

const COLORS = ['#4285f4', '#ea4335', '#fbbc04', '#34a853', '#ff6d01', '#46bdc6'];
function MiniChart({ ws, type }: { ws: AppProps['ws']; type: 'column' | 'pie' | 'line' }) {
  const data: [string, number][] = [];
  for (const r of dataRows(ws)) {
    const label = display(ws.sheet.grid, `A${r}`).value;
    let v = NaN;
    for (const c of ['B', 'C', 'D']) {
      const x = display(ws.sheet.grid, `${c}${r}`).value;
      if (typeof x === 'number') {
        v = x;
        break;
      }
    }
    if (label !== '' && !isNaN(v)) data.push([String(label), v]);
  }
  const max = Math.max(1, ...data.map((d) => d[1]));
  if (type === 'pie') {
    const total = data.reduce((a, d) => a + d[1], 0) || 1;
    let acc = 0;
    return (
      <div className="flex items-center gap-4">
        <svg viewBox="-1 -1 2 2" className="h-28 w-28 -rotate-90">
          {data.map(([l, v], i) => {
            const a0 = (acc / total) * 2 * Math.PI;
            acc += v;
            const a1 = (acc / total) * 2 * Math.PI;
            const large = a1 - a0 > Math.PI ? 1 : 0;
            return <path key={l} d={`M0 0 L${Math.cos(a0)} ${Math.sin(a0)} A1 1 0 ${large} 1 ${Math.cos(a1)} ${Math.sin(a1)} Z`} fill={COLORS[i % COLORS.length]} />;
          })}
        </svg>
        <ul className="text-xs">
          {data.map(([l, v], i) => (
            <li key={l}>
              <span className="mr-1 inline-block h-2 w-2" style={{ background: COLORS[i % COLORS.length] }} />
              {l} ({Math.round((v / total) * 100)}%)
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="flex h-32 items-end gap-2">
      {data.map(([l, v], i) => (
        <div key={l} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[0.65rem] text-ink/60">{v.toLocaleString('en-US')}</span>
          <span className="w-full rounded-t" style={{ height: `${(v / max) * 100}%`, background: type === 'line' ? '#34a853' : COLORS[0] }} />
          <span className="max-w-full truncate text-[0.65rem]">{l}</span>
        </div>
      ))}
    </div>
  );
}
