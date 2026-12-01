'use client';

import { useState } from 'react';
import type { Line } from './state';
import { MISSPELT, misspelt, uid } from './state';
import { display } from './formula';
import { AppBar, Menu, Modal, ShareDialog, ensureItem, ghost, input, primary, renameItem, type AppProps } from './ui';

const STYLE_CLASS: Record<Line['style'], string> = {
  normal: 'text-[0.98rem]',
  h1: 'font-serif font-semibold',
  h2: 'font-semibold text-[1.15rem] text-[#174ea6]',
  bullet: 'text-[0.98rem]',
};

type Focus = { type: 'line'; id: string } | { type: 'cell'; r: number; c: number } | null;

/** Google Docs look-alike. */
export function DocsApp({ ws, update, mode, say }: AppProps) {
  const doc = ws.doc;
  const [focus, setFocus] = useState<Focus>(doc.lines[0] ? { type: 'line', id: doc.lines[0].id } : null);
  const [dialog, setDialog] = useState<null | 'table' | 'image' | 'comment' | 'share' | 'chart'>(null);
  const [tableSize, setTableSize] = useState({ cols: 2, rows: 5 });
  const [comment, setComment] = useState('');
  const [reviewer, setReviewer] = useState(false);
  const startFolder = ws.drive.items.find((i) => i.kind === 'folder')?.name;

  if (!doc.exists) {
    return (
      <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 bg-[#f8f9fa] p-6 text-center">
        <p className="text-ink/70">Start a new document{startFolder ? ` in the folder “${startFolder}”` : ''}.</p>
        <button
          type="button"
          onClick={() => {
            update((w) => {
              Object.assign(w.doc, { exists: true, title: 'Untitled document', lines: [{ id: uid('l'), text: '', style: 'normal', bold: false, size: 11 }] });
              ensureItem(w, 'Untitled document', 'doc', startFolder);
            });
            say('New blank document created. Give it a name at the top.', 'good');
          }}
          className="flex h-40 w-32 flex-col items-center justify-center gap-2 rounded-lg border-2 border-[#dadce0] bg-white text-sm font-semibold text-ink hover:border-[#4285f4]"
        >
          <span className="text-4xl text-[#4285f4]">＋</span>
          Blank document
        </button>
      </div>
    );
  }

  const cur = focus?.type === 'line' ? doc.lines.find((l) => l.id === focus.id) : undefined;
  const setLine = (id: string, patch: Partial<Line>) => update((w) => Object.assign(w.doc.lines.find((l) => l.id === id)!, patch));
  const curSize = cur?.size ?? 11;
  const errors = misspelt([...doc.lines.map((l) => l.text), ...(doc.table?.cells.flat() ?? [])].join(' '));
  const suggestionFor = (id: string) => doc.suggestions.find((s) => s.line === id && !s.accepted);

  const editLine = (l: Line, text: string) => {
    if (doc.mode === 'suggesting') {
      update((w) => {
        const s = w.doc.suggestions.find((x) => x.line === l.id && !x.accepted);
        if (s) s.to = text;
        else w.doc.suggestions.push({ line: l.id, from: l.text, to: text, accepted: false });
      });
    } else setLine(l.id, { text });
  };

  return (
    <div className="relative bg-[#f8f9fa]">
      <AppBar
        app="docs"
        title={doc.title}
        placeholder="Untitled document"
        onTitle={(t) =>
          update((w) => {
            renameItem(w, w.doc.title, t, 'doc');
            w.doc.title = t;
          })
        }
      >
        <button type="button" onMouseEnter={() => update((w) => void (w.doc.autosaveSeen = true))} onClick={() => (update((w) => void (w.doc.autosaveSeen = true)), say('Google Docs saves by itself: every change goes to Drive.', 'good'))} className="text-sm text-ink/55 hover:text-ink">
          ☁ Saved to Drive
        </button>
        <select
          value={doc.mode}
          onChange={(e) => update((w) => void (w.doc.mode = e.target.value as 'editing' | 'suggesting'))}
          className="rounded-lg border border-[#d4cbb8] bg-white px-2 py-1 text-sm"
          aria-label="Editing mode"
        >
          <option value="editing">✎ Editing</option>
          <option value="suggesting">✍ Suggesting</option>
        </select>
        <button type="button" className={primary} onClick={() => setDialog('share')}>
          Share
        </button>
      </AppBar>

      <div className="flex flex-wrap items-center gap-1 border-b border-[#e3ddd0] bg-white px-2 py-1">
        <Menu
          label="File"
          items={[
            {
              label: 'Download → PDF document (.pdf)',
              onClick: () => {
                const name = `${doc.title || 'Untitled document'}.pdf`;
                update((w) => {
                  w.doc.downloaded = 'pdf';
                  if (!w.drive.computer.includes(name)) w.drive.computer.push(name);
                });
                say(`${name} saved to this computer's Downloads.`, 'good');
              },
            },
          ]}
        />
        <Menu
          label="Insert"
          items={[
            { label: 'Table', onClick: () => setDialog('table') },
            { label: 'Image', onClick: () => setDialog('image') },
            { label: 'Chart → From Sheets', onClick: () => setDialog('chart') },
            { label: 'Comment', onClick: () => setDialog('comment') },
          ]}
        />
        <span className="mx-1 h-6 w-px bg-[#e3ddd0]" />
        <select
          value={cur?.style === 'bullet' ? 'normal' : (cur?.style ?? 'normal')}
          onChange={(e) => cur && setLine(cur.id, { style: e.target.value as Line['style'], size: e.target.value === 'h1' ? Math.max(cur.size, 20) : e.target.value === 'h2' ? Math.max(cur.size, 14) : cur.size })}
          className="rounded border border-[#d4cbb8] bg-white px-1 py-1 text-sm"
          aria-label="Text style"
        >
          <option value="normal">Normal text</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
        </select>
        <button type="button" className={ghost} aria-label="Smaller text" onClick={() => cur && setLine(cur.id, { size: Math.max(8, cur.size - 1) })}>
          −
        </button>
        <span className="w-8 text-center text-sm">{curSize}</span>
        <button type="button" className={ghost} aria-label="Bigger text" onClick={() => cur && setLine(cur.id, { size: Math.min(36, cur.size + 1) })}>
          ＋
        </button>
        <button
          type="button"
          aria-label="Bold"
          className={`${ghost} font-black ${(cur?.bold || (focus?.type === 'cell' && doc.table?.bold[focus.r][focus.c])) ? 'bg-[#e8f0fe] text-[#1967d2]' : ''}`}
          onClick={() => {
            if (focus?.type === 'cell') update((w) => void (w.doc.table!.bold[focus.r][focus.c] = !w.doc.table!.bold[focus.r][focus.c]));
            else if (cur) setLine(cur.id, { bold: !cur.bold });
          }}
        >
          B
        </button>
        <button type="button" aria-label="Bulleted list" className={`${ghost} ${cur?.style === 'bullet' ? 'bg-[#e8f0fe] text-[#1967d2]' : ''}`} onClick={() => cur && setLine(cur.id, { style: cur.style === 'bullet' ? 'normal' : 'bullet' })}>
          • ≡
        </button>
        <button type="button" className={ghost} onClick={() => setDialog('comment')} aria-label="Add comment">
          💬
        </button>
        {mode === 'review' && (
          <button type="button" className={`${ghost} ml-auto border border-[#d4cbb8]`} onClick={() => setReviewer((r) => !r)}>
            {reviewer ? 'Back to my view' : "Secretary's view"}
          </button>
        )}
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-[1fr_14rem]">
        <div className="mx-auto w-full max-w-2xl rounded bg-white px-8 py-8 shadow-sm ring-1 ring-black/5">
          {doc.lines.map((l, i) => {
            const sug = suggestionFor(l.id);
            const bad = misspelt(l.text);
            return (
              <div key={l.id} className="group relative">
                {l.image ? (
                  <div className="my-2 flex h-40 items-center justify-center rounded-lg bg-gradient-to-br from-[#f6e7c8] to-[#e8a93c]/40 text-sm text-ink/60">🖼 {l.image}</div>
                ) : l.chart ? (
                  <ChartPicture ws={ws} />
                ) : (
                  <div className="flex items-start gap-2">
                    {l.style === 'bullet' && <span className="mt-1.5 text-ink">•</span>}
                    <textarea
                      rows={Math.max(1, Math.ceil(((sug ? sug.to : l.text).length * l.size) / 620))}
                      value={sug ? sug.to : l.text}
                      onFocus={() => setFocus({ type: 'line', id: l.id })}
                      onChange={(e) => editLine(l, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const id = uid('l');
                          update((w) => void w.doc.lines.splice(i + 1, 0, { id, text: '', style: l.style === 'bullet' ? 'bullet' : 'normal', bold: false, size: 11 }));
                          setFocus({ type: 'line', id });
                          setTimeout(() => (document.querySelector(`[data-line="${id}"]`) as HTMLInputElement | null)?.focus(), 0);
                        }
                        if (e.key === 'Backspace' && !l.text && doc.lines.length > 1 && doc.mode === 'editing') {
                          e.preventDefault();
                          update((w) => void w.doc.lines.splice(i, 1));
                        }
                      }}
                      data-line={l.id}
                      placeholder={i === 0 && !l.text ? 'Type here…' : ''}
                      style={{ fontSize: `${l.size * 1.35}px` }}
                      className={`w-full resize-none overflow-hidden border-0 bg-transparent py-0.5 leading-snug outline-none ${STYLE_CLASS[l.style]} ${l.bold ? 'font-bold' : ''} ${sug ? 'text-[#188038] underline' : 'text-ink'} ${bad.length ? 'decoration-red-500 decoration-wavy underline' : ''} ${focus?.type === 'line' && focus.id === l.id ? 'bg-[#e8f0fe]/60' : ''}`}
                    />
                  </div>
                )}
                {sug && (
                  <p className="mb-1 text-xs text-ink/55">
                    Suggested change: <span className="text-red-600 line-through">{sug.from}</span> → <span className="text-[#188038]">{sug.to}</span>
                    {reviewer && (
                      <>
                        {' '}
                        <button type="button" className="ml-2 rounded bg-[#188038] px-2 py-0.5 font-semibold text-white" onClick={() => (update((w) => {
                          const s = w.doc.suggestions.find((x) => x.line === l.id && !x.accepted)!;
                          s.accepted = true;
                          w.doc.lines.find((x) => x.id === l.id)!.text = s.to;
                        }), say('Suggestion accepted: the change is now in the document.', 'good'))}>
                          ✓ Accept
                        </button>
                        <button type="button" className="ml-1 rounded bg-white px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200" onClick={() => update((w) => void (w.doc.suggestions = w.doc.suggestions.filter((x) => !(x.line === l.id && !x.accepted))))}>
                          ✕ Reject
                        </button>
                      </>
                    )}
                  </p>
                )}
              </div>
            );
          })}
          {doc.table && (
            <table className="my-3 w-full border-collapse">
              <tbody>
                {doc.table.cells.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c} className="border border-[#9aa0a6] p-0">
                        <input
                          value={cell}
                          onFocus={() => setFocus({ type: 'cell', r, c })}
                          onChange={(e) => update((w) => void (w.doc.table!.cells[r][c] = e.target.value))}
                          aria-label={`Table row ${r + 1} column ${c + 1}`}
                          className={`w-full bg-transparent px-2 py-1.5 outline-none ${doc.table!.bold[r][c] ? 'font-bold' : ''} ${focus?.type === 'cell' && focus.r === r && focus.c === c ? 'bg-[#e8f0fe]' : ''}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <aside className="space-y-3 text-sm">
          {errors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="font-semibold text-red-800">Spelling ({errors.length})</p>
              {errors.map((w, k) => (
                <button
                  key={w + k}
                  type="button"
                  className="mt-1 block w-full rounded-lg bg-white px-2 py-1 text-left hover:bg-red-100"
                  onClick={() =>
                    update((d) => {
                      const re = new RegExp(`\\b${w}\\b`, 'i');
                      d.doc.lines.forEach((l) => (l.text = l.text.replace(re, MISSPELT[w])));
                      d.doc.table?.cells.forEach((row) => row.forEach((x, i2) => (row[i2] = x.replace(re, MISSPELT[w]))));
                    })
                  }
                >
                  <span className="text-red-700 line-through">{w}</span> → <b>{MISSPELT[w]}</b>
                </button>
              ))}
            </div>
          )}
          {doc.comments.map((cm, k) => (
            <div key={k} className="rounded-xl border border-[#fbbc04]/60 bg-[#fef7e0] p-3">
              <p className="text-xs text-ink/55">Comment on “{doc.lines.find((l) => l.id === cm.line)?.text.slice(0, 30) ?? 'the text'}”</p>
              <p className="text-ink">{cm.text}</p>
            </div>
          ))}
          {doc.mode === 'suggesting' && <p className="rounded-xl bg-[#e6f4ea] p-3 text-[#137333]">Suggesting mode: your changes show in green until the owner accepts them.</p>}
        </aside>
      </div>

      {dialog === 'table' && (
        <Modal title="Insert table" onClose={() => setDialog(null)}>
          <div className="flex items-center gap-3">
            <label className="text-sm">
              Columns
              <input type="number" min={1} max={6} value={tableSize.cols} onChange={(e) => setTableSize((s) => ({ ...s, cols: Number(e.target.value) }))} className={`${input} mt-1 w-24`} />
            </label>
            <span className="mt-5">×</span>
            <label className="text-sm">
              Rows
              <input type="number" min={1} max={10} value={tableSize.rows} onChange={(e) => setTableSize((s) => ({ ...s, rows: Number(e.target.value) }))} className={`${input} mt-1 w-24`} />
            </label>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className={primary}
              onClick={() => {
                const { cols, rows } = tableSize;
                update((w) => void (w.doc.table = { cols, rows, cells: Array.from({ length: rows }, () => Array(cols).fill('')), bold: Array.from({ length: rows }, () => Array(cols).fill(false)) }));
                setDialog(null);
                say(`Table with ${cols} columns and ${rows} rows inserted.`, 'good');
              }}
            >
              Insert
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'image' && (
        <Modal title="Insert image" onClose={() => setDialog(null)}>
          {doc.imagesAvailable.length ? (
            doc.imagesAvailable.map((img) => (
              <button
                key={img}
                type="button"
                className="mb-1 block w-full rounded-lg px-3 py-2 text-left hover:bg-[#f1f3f4]"
                onClick={() => {
                  const at = cur ? doc.lines.findIndex((l) => l.id === cur.id) + 1 : 1;
                  update((w) => void w.doc.lines.splice(at, 0, { id: uid('l'), text: '', style: 'normal', bold: false, size: 11, image: img }));
                  setDialog(null);
                  say(`${img} inserted.`, 'good');
                }}
              >
                🖼 {img}
              </button>
            ))
          ) : (
            <p className="text-sm text-ink/60">No pictures on this computer.</p>
          )}
        </Modal>
      )}
      {dialog === 'chart' && (
        <Modal title="Insert chart from Sheets" onClose={() => setDialog(null)}>
          {ws.sheet.charts.length ? (
            <button
              type="button"
              className={primary}
              onClick={() => {
                const at = cur ? doc.lines.findIndex((l) => l.id === cur.id) + 1 : doc.lines.length;
                update((w) => void w.doc.lines.splice(at, 0, { id: uid('l'), text: '', style: 'normal', bold: false, size: 11, chart: true }, { id: uid('l'), text: '', style: 'normal', bold: false, size: 11 }));
                setDialog(null);
                say('Chart inserted. It stays linked to the spreadsheet.', 'good');
              }}
            >
              Insert the chart from “{ws.sheet.title}”
            </button>
          ) : (
            <p className="text-sm text-ink/70">There is no chart in your spreadsheet yet. Make one in Sheets first (Insert, Chart).</p>
          )}
        </Modal>
      )}
      {dialog === 'comment' && (
        <Modal title="Add a comment" onClose={() => setDialog(null)}>
          <p className="mb-2 text-sm text-ink/60">On: “{cur?.text || 'the selected line'}”</p>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} className={input} placeholder="Please add the date of the next meeting." aria-label="Comment" />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              className={primary}
              onClick={() => {
                if (!comment.trim() || !cur) return say('Click on a line first, then write your comment.', 'bad');
                update((w) => void w.doc.comments.push({ line: cur.id, text: comment.trim() }));
                setComment('');
                setDialog(null);
                say('Comment added.', 'good');
              }}
            >
              Comment
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'share' && <ShareDialog ws={ws} update={update} itemName={doc.title} kind="doc" onClose={() => setDialog(null)} say={say} />}
    </div>
  );
}

/** The spreadsheet's chart, as it appears inside a document. */
function ChartPicture({ ws }: { ws: AppProps['ws'] }) {
  const rows: [string, number][] = [];
  for (let r = 2; r <= 20; r++) {
    const label = display(ws.sheet.grid, `A${r}`).value;
    const v = Number(display(ws.sheet.grid, `B${r}`).value);
    if (label !== '' && !isNaN(v)) rows.push([String(label), v]);
  }
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="my-3 rounded-lg border border-[#e3ddd0] p-3">
      <p className="mb-2 text-center text-sm font-semibold">{ws.sheet.charts[0]?.title || ws.sheet.title}</p>
      <div className="flex h-32 items-end gap-3">
        {rows.map(([l, v]) => (
          <div key={l} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[0.65rem] text-ink/60">{v.toLocaleString('en-US')}</span>
            <span className="w-full rounded-t bg-[#4285f4]" style={{ height: `${(v / max) * 100}%` }} />
            <span className="text-[0.65rem]">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
