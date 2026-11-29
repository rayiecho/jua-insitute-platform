'use client';

import { useEffect, useMemo, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from './shared';

type Task = { id: string; text: string; check: string };

/* ------------------------------------------------------------------ desktop mode */
type Win = { app: string; minimised: boolean; maximised: boolean };

function Calculator() {
  const [v, setV] = useState('0');
  const press = (k: string) => {
    if (k === 'C') return setV('0');
    if (k === '=') {
      try {
        // Only digits and + - × ÷ reach here, so this is a plain sum.
        const expr = v.replace(/×/g, '*').replace(/÷/g, '/');
        if (/^[\d+\-*/. ]+$/.test(expr)) setV(String(Function(`return (${expr})`)()));
      } catch {
        setV('0');
      }
      return;
    }
    setV((x) => (x === '0' ? k : x + k));
  };
  return (
    <div className="p-3">
      <div className="mb-2 rounded-lg bg-[#f6f1e8] px-3 py-2 text-right font-mono text-2xl text-ink">{v}</div>
      <div className="grid grid-cols-4 gap-1.5">
        {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', 'C', '0', '=', '+'].map((k) => (
          <button key={k} type="button" onClick={() => press(k)} className="rounded-lg bg-card py-2 font-semibold text-ink hover:bg-gold/30">
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}

function DesktopSim({ icons, tasks, onProgress }: { icons: string[]; tasks: Task[]; onProgress: (n: number) => void }) {
  const [wins, setWins] = useState<Win[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [start, setStart] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const apps = icons.filter((i) => ['Calculator', 'Notepad'].includes(i));

  const check = (c: string) => {
    const [k, arg] = c.split(':');
    const w = wins.find((x) => x.app === arg);
    if (k === 'window_open') return Boolean(w);
    if (k === 'window_minimised') return Boolean(w?.minimised);
    if (k === 'window_maximised') return Boolean(w && w.maximised && !w.minimised);
    if (k === 'window_focused') return Boolean(w && !w.minimised && focus === arg);
    if (k === 'no_windows_open') return wins.length === 0;
    return false;
  };
  useEffect(() => {
    let n = done;
    while (n < tasks.length && check(tasks[n].check)) n++;
    if (n !== done) {
      setDone(n);
      onProgress(n);
      setMsg(n >= tasks.length ? 'All steps done! You can control windows like a pro.' : 'Well done! Next step.');
    }
  });

  const open = (app: string) => {
    setStart(false);
    if (!apps.includes(app)) return setMsg(`${app} is not part of this practice. Try Calculator or Notepad.`);
    setWins((ws) => (ws.some((w) => w.app === app) ? ws.map((w) => (w.app === app ? { ...w, minimised: false } : w)) : [...ws, { app, minimised: false, maximised: false }]));
    setFocus(app);
  };
  const set = (app: string, f: Partial<Win>) => setWins((ws) => ws.map((w) => (w.app === app ? { ...w, ...f } : w)));
  const visible = wins.filter((w) => !w.minimised);

  return (
    <>
      <TaskList tasks={tasks} doneCount={done} />
      <div className="relative mt-4 h-[380px] select-none overflow-hidden rounded-2xl bg-gradient-to-br from-[#2b4a6b] to-[#1b2f45] sm:h-[420px]" onClick={() => { setStart(false); setSelected(null); }}>
        <div className="absolute left-3 top-3 grid gap-2">
          {icons.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={(e) => { e.stopPropagation(); setSelected(ic); }}
              onDoubleClick={(e) => { e.stopPropagation(); open(ic); }}
              className={`flex w-20 flex-col items-center gap-1 rounded-lg p-1.5 text-center text-xs text-white ${selected === ic ? 'bg-white/25' : 'hover:bg-white/10'}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/90 text-lg" aria-hidden>
                {ic === 'Calculator' ? '🧮' : ic === 'Notepad' ? '📝' : ic === 'Recycle Bin' ? '🗑️' : ic === 'This PC' ? '🖥️' : '📁'}
              </span>
              {ic}
            </button>
          ))}
        </div>

        {visible.map((w, k) => (
          <div
            key={w.app}
            onMouseDown={() => setFocus(w.app)}
            onClick={(e) => e.stopPropagation()}
            className={`absolute flex flex-col overflow-hidden rounded-xl border border-black/30 bg-white shadow-2xl ${focus === w.app ? 'z-20' : 'z-10'}`}
            style={w.maximised ? { left: 0, top: 0, right: 0, bottom: 44 } : { left: `${26 + k * 14}%`, top: `${8 + k * 8}%`, width: w.app === 'Calculator' ? 230 : 320, height: w.app === 'Calculator' ? 270 : 220 }}
          >
            <div className={`flex items-center justify-between px-3 py-1.5 text-sm ${focus === w.app ? 'bg-ink text-white' : 'bg-[#e9e2d6] text-ink'}`}>
              <span>{w.app}</span>
              <span className="flex gap-1">
                <button type="button" aria-label="Minimise" onClick={() => set(w.app, { minimised: true })} className="h-7 w-8 rounded hover:bg-white/20">—</button>
                <button type="button" aria-label="Maximise" onClick={() => set(w.app, { maximised: !w.maximised })} className="h-7 w-8 rounded hover:bg-white/20">□</button>
                <button type="button" aria-label="Close" onClick={() => setWins((ws) => ws.filter((x) => x.app !== w.app))} className="h-7 w-8 rounded hover:bg-red-600">✕</button>
              </span>
            </div>
            <div className="flex-1 overflow-auto">{w.app === 'Calculator' ? <Calculator /> : <textarea className="h-full w-full resize-none p-3 font-mono text-sm outline-none" placeholder="Type here…" />}</div>
          </div>
        ))}

        {start && (
          <div onClick={(e) => e.stopPropagation()} className="absolute bottom-12 left-2 z-30 w-56 rounded-2xl bg-[#f6f1e8] p-3 shadow-2xl">
            <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wide text-ink/50">All apps</p>
            {['Calculator', 'Notepad'].map((a) => (
              <button key={a} type="button" onClick={() => open(a)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-ink hover:bg-gold/30">
                <span aria-hidden>{a === 'Calculator' ? '🧮' : '📝'}</span> {a}
              </button>
            ))}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 z-30 flex h-11 items-center gap-2 bg-black/60 px-2" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setStart((s) => !s)} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${start ? 'bg-gold text-ink' : 'bg-white/15 text-white hover:bg-white/25'}`}>
            Start
          </button>
          {wins.map((w) => (
            <button
              key={w.app}
              type="button"
              onClick={() => {
                if (!w.minimised && focus === w.app) set(w.app, { minimised: true });
                else {
                  set(w.app, { minimised: false });
                  setFocus(w.app);
                }
              }}
              className={`rounded-lg px-3 py-1.5 text-sm text-white ${!w.minimised && focus === w.app ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'}`}
            >
              {w.app}
            </button>
          ))}
        </div>
      </div>
      <Toast text={msg} tone={done >= tasks.length ? 'good' : 'info'} />
    </>
  );
}

/* ------------------------------------------------------------------ explorer mode */
type Folder = { name: string; files: string[]; folders: Folder[] };

function find(root: Folder, path: string[]): Folder | null {
  let f: Folder | undefined = root;
  for (const p of path) f = f?.folders.find((x) => x.name === p);
  return f ?? null;
}
const clone = (f: Folder): Folder => ({ name: f.name, files: [...f.files], folders: f.folders.map(clone) });

function ExplorerSim({ start, tasks, onProgress }: { start: { folders?: { name: string; files?: string[] }[] }; tasks: Task[]; onProgress: (n: number) => void }) {
  const initial = useMemo<Folder>(() => ({ name: '', files: [], folders: (start.folders ?? []).map((f) => ({ name: f.name, files: [...(f.files ?? [])], folders: [] })) }), [start]);
  const [root, setRoot] = useState<Folder>(initial);
  const [bin, setBin] = useState<{ name: string; from: string[] }[]>([]);
  const [cwd, setCwd] = useState<string[]>([initial.folders[0]?.name ?? '']);
  const [inBin, setInBin] = useState(false);
  const [sel, setSel] = useState<{ kind: 'file' | 'folder'; name: string } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const here = find(root, cwd);

  const check = (c: string) => {
    const [k, arg] = [c.slice(0, c.indexOf(':')), c.slice(c.indexOf(':') + 1)];
    const parts = arg.split('/');
    if (k === 'folder_exists') return Boolean(find(root, parts));
    if (k === 'file_exists') return Boolean(find(root, parts.slice(0, -1))?.files.includes(parts.at(-1)!));
    if (k === 'in_recycle_bin') return bin.some((b) => b.name === arg);
    return false;
  };
  useEffect(() => {
    let n = done;
    while (n < tasks.length && check(tasks[n].check)) n++;
    if (n !== done) {
      setDone(n);
      onProgress(n);
      setMsg(n >= tasks.length ? 'All done! Your shop files are tidy.' : 'Well done! Next step.');
    }
  });

  const update = (fn: (r: Folder) => void) =>
    setRoot((r) => {
      const c = clone(r);
      fn(c);
      return c;
    });

  function newFolder() {
    if (!here) return;
    let name = 'New folder';
    for (let i = 2; here.folders.some((f) => f.name === name); i++) name = `New folder (${i})`;
    update((r) => find(r, cwd)!.folders.push({ name, files: [], folders: [] }));
    setSel({ kind: 'folder', name });
    setRenaming(name);
    setDraft(name);
  }
  function commitRename() {
    if (!renaming || !sel) return;
    const name = draft.trim();
    setRenaming(null);
    if (!name || name === renaming) return;
    if (here?.files.includes(name) || here?.folders.some((f) => f.name === name)) return setMsg('Something here already has that name.');
    update((r) => {
      const f = find(r, cwd)!;
      if (sel.kind === 'file') f.files = f.files.map((x) => (x === renaming ? name : x));
      else f.folders = f.folders.map((x) => (x.name === renaming ? { ...x, name } : x));
    });
    setSel({ ...sel, name });
  }
  function del() {
    if (!sel || sel.kind !== 'file') return setMsg('Select a file first (click it once).');
    update((r) => {
      const f = find(r, cwd)!;
      f.files = f.files.filter((x) => x !== sel.name);
    });
    setBin((b) => [...b, { name: sel.name, from: cwd }]);
    setSel(null);
    setMsg(`${sel.name} went to the Recycle Bin.`);
  }
  function moveInto(file: string, folder: string) {
    update((r) => {
      const f = find(r, cwd)!;
      f.files = f.files.filter((x) => x !== file);
      find(r, [...cwd, folder])!.files.push(file);
    });
    setSel(null);
    setMsg(`Moved ${file} into ${folder}.`);
  }
  function restore(name: string) {
    const item = bin.find((b) => b.name === name);
    if (!item) return;
    update((r) => find(r, item.from)?.files.push(name));
    setBin((b) => b.filter((x) => x !== item));
    setMsg(`${name} is back in ${item.from.join(' / ')}.`);
  }

  const btn = 'rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-ink hover:border-gold disabled:opacity-40';
  return (
    <>
      <TaskList tasks={tasks} doneCount={done} />
      <div className="mt-4 overflow-hidden rounded-2xl border-2 border-ink/80 bg-white">
        <div className="flex items-center justify-between bg-ink px-4 py-2 text-sm text-white">
          <span>File Explorer</span>
          <span className="text-white/60">{inBin ? 'Recycle Bin' : cwd.join(' › ')}</span>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-border bg-card px-3 py-2">
          <button type="button" className={btn} disabled={inBin} onClick={newFolder}>+ New folder</button>
          <button type="button" className={btn} disabled={inBin || !sel} onClick={() => { if (sel) { setRenaming(sel.name); setDraft(sel.name); } }}>Rename</button>
          <button type="button" className={btn} disabled={inBin || sel?.kind !== 'file'} onClick={del}>Delete</button>
          {!inBin && sel?.kind === 'file' && here && here.folders.length > 0 && (
            <select className={btn} value="" onChange={(e) => e.target.value && moveInto(sel.name, e.target.value)} aria-label="Move to folder">
              <option value="">Move to…</option>
              {here.folders.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
            </select>
          )}
        </div>
        <div className="grid min-h-[260px] sm:grid-cols-[11rem_1fr]">
          <nav className="border-b border-border bg-[#fdfbf7] p-2 sm:border-b-0 sm:border-r">
            {root.folders.map((f) => (
              <button key={f.name} type="button" onClick={() => { setInBin(false); setCwd([f.name]); setSel(null); }} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${!inBin && cwd[0] === f.name ? 'bg-gold/30 font-semibold' : 'hover:bg-white'}`}>
                📁 {f.name}
              </button>
            ))}
            <button type="button" onClick={() => { setInBin(true); setSel(null); }} className={`mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${inBin ? 'bg-gold/30 font-semibold' : 'hover:bg-white'}`}>
              🗑️ Recycle Bin {bin.length ? `(${bin.length})` : ''}
            </button>
          </nav>
          <div className="p-3">
            {!inBin && cwd.length > 1 && (
              <button type="button" onClick={() => { setCwd(cwd.slice(0, -1)); setSel(null); }} className="mb-2 text-sm font-semibold text-tan hover:text-ink">← Back to {cwd.at(-2)}</button>
            )}
            {inBin ? (
              bin.length ? (
                bin.map((b) => (
                  <div key={b.name} className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-card">
                    <span className="text-sm">📄 {b.name}</span>
                    <button type="button" className={btn} onClick={() => restore(b.name)}>Restore</button>
                  </div>
                ))
              ) : (
                <p className="p-3 text-sm text-ink/50">The Recycle Bin is empty.</p>
              )
            ) : (
              <div className="grid gap-1">
                {[...(here?.folders ?? []).map((f) => ({ kind: 'folder' as const, name: f.name })), ...(here?.files ?? []).map((name) => ({ kind: 'file' as const, name }))].map((it) => (
                  <div
                    key={it.kind + it.name}
                    role="button"
                    tabIndex={0}
                    draggable={it.kind === 'file'}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', it.name)}
                    onDragOver={(e) => it.kind === 'folder' && e.preventDefault()}
                    onDrop={(e) => { if (it.kind === 'folder') { e.preventDefault(); moveInto(e.dataTransfer.getData('text/plain'), it.name); } }}
                    onClick={() => setSel(it)}
                    onDoubleClick={() => { if (it.kind === 'folder') { setCwd([...cwd, it.name]); setSel(null); } }}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${sel?.name === it.name && sel.kind === it.kind ? 'bg-gold/25' : 'hover:bg-card'}`}
                  >
                    <span aria-hidden>{it.kind === 'folder' ? '📁' : it.name.endsWith('.jpg') ? '🖼️' : '📄'}</span>
                    {renaming === it.name && sel?.name === it.name ? (
                      <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commitRename} onKeyDown={(e) => e.key === 'Enter' && commitRename()} className="flex-1 rounded border-2 border-gold px-2 py-0.5 outline-none" />
                    ) : (
                      it.name
                    )}
                  </div>
                ))}
                {here && !here.folders.length && !here.files.length && <p className="p-3 text-sm text-ink/50">This folder is empty.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm text-ink/55">Click once to select. Double-click a folder to open it. Drag a file onto a folder to move it, or use “Move to…”.</p>
      <Toast text={msg} tone={done >= tasks.length ? 'good' : 'info'} />
    </>
  );
}

export function FileExplorerSim(props: { instructions?: string; mode?: string; start?: Record<string, unknown>; tasks?: Task[] }) {
  const tasks = props.tasks ?? [];
  const [n, setN] = useState(0);
  const start = props.start ?? {};
  return (
    <PracticeFrame title={props.mode === 'desktop' ? 'Practise with windows' : 'Practise with files and folders'} instructions={props.instructions} done={n >= tasks.length && tasks.length > 0}>
      {props.mode === 'desktop' ? (
        <DesktopSim icons={(start.desktop_icons as string[]) ?? []} tasks={tasks} onProgress={setN} />
      ) : (
        <ExplorerSim start={start as { folders?: { name: string; files?: string[] }[] }} tasks={tasks} onProgress={setN} />
      )}
    </PracticeFrame>
  );
}
