'use client';

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode, type RefObject } from 'react';
import Editor, { type Monaco } from '@monaco-editor/react';
import type { editor as Ed } from 'monaco-editor';
import type { AreaView } from './CodeArea';
import { autoCloseTags, langOf, LANG_NAME, loadMonaco, THEME } from './monaco';
import { htmlProblems } from './problems';
import { explainCheck } from './explain';

/**
 * The full code editor, laid out like VS Code: files on the left, Monaco in the middle, the live
 * page on the right, PROBLEMS and CONSOLE below, a status bar at the bottom. In a narrow space
 * (a lesson column) the page sits under the editor; "Full screen" gives the whole layout.
 */
type Problem = { file: string; line: number; col: number; message: string; error: boolean };
const NAME_OK = /^[\w-][\w.-]*\.(html|css|js|py|json|txt|md|svg)$/i;
const MAX_FILES = 20;

const ICON: Record<string, [string, string]> = { html: ['<>', '#E4732F'], css: ['#', '#4E9BE0'], js: ['JS', '#E8C83C'], json: ['{}', '#C59A2C'], md: ['M↓', '#8FB3D9'], svg: ['◈', '#C38FD9'] };
function FileIcon({ name }: { name: string }) {
  const [t, c] = ICON[name.split('.').pop()?.toLowerCase() ?? ''] ?? ['≡', '#9A9184'];
  return (
    <span className="inline-flex w-5 shrink-0 justify-center font-mono text-[10px] font-bold" style={{ color: c }} aria-hidden>
      {t}
    </span>
  );
}
function Svg({ d, className = 'h-4 w-4' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const I = {
  files: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
  keys: 'M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8',
  play: 'M7 4l13 8-13 8z',
  format: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  reset: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  zip: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  exit: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  plus: 'M12 5v14M5 12h14',
  upload: 'M12 21V9M7 14l5-5 5 5M5 3h14',
  pen: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7L20 8M20 3v5h-5',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  desk: 'M3 5h18v11H3zM8 20h8M12 16v4',
  clear: 'M5 5l14 14M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
};

export function Workbench({ v, frame }: { v: AreaView; frame: RefObject<HTMLIFrameElement | null> }) {
  const root = useRef<HTMLDivElement>(null);
  const monaco = useRef<Monaco | null>(null);
  const ed = useRef<Ed.IStandaloneCodeEditor | null>(null);
  const latest = useRef(v);
  useEffect(() => {
    latest.current = v;
  });
  const [ready, setReady] = useState(false);
  // File sets the editor itself produced (see the model sync below).
  const mine = useRef(new WeakSet<object>());
  const [roomy, setRoomy] = useState(false);
  const [full, setFull] = useState(false);
  // Side by side only with room for it; on a narrow screen (also in full screen) the page sits under the code.
  const [bigScreen, setBigScreen] = useState(true);
  const wide = v.fill || full ? bigScreen : roomy;
  const [side, setSide] = useState<'files' | 'keys' | null>('files');
  const [drawer, setDrawer] = useState(false);
  const names = Object.keys(v.files);
  const [tabWanted, setTab] = useState(v.firstTab ?? names[0]);
  const tab = v.files[tabWanted] === undefined ? names[0] : tabWanted;
  const [pos, setPos] = useState({ lineNumber: 1, column: 1 });
  const [problems, setProblems] = useState<Problem[]>([]);
  const [panel, setPanel] = useState<'problems' | 'console' | null>('console');
  const [panelH, setPanelH] = useState(180);
  const [prevW, setPrevW] = useState<number | null>(null);
  const [devW, setDevW] = useState<number | null>(null);
  const [flash, setFlash] = useState('');
  const [naming, setNaming] = useState<{ from: string | null; value: string } | null>(null);
  const [input, setInput] = useState('');
  const history = useRef<{ list: string[]; at: number }>({ list: [], at: 0 });
  const consoleEnd = useRef<HTMLDivElement>(null);
  const uri = (name: string) => `file:///${v.uid}/${name}`;

  useEffect(() => {
    loadMonaco()
      .then((m) => {
        monaco.current = m;
        setReady(true);
      })
      .catch(() => latest.current.onFail());
  }, []);

  // Wide enough for files, editor and page side by side?
  useEffect(() => {
    const el = root.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => setRoomy(el.clientWidth >= 1000));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = matchMedia('(min-width: 1000px)');
    const read = () => setBigScreen(mq.matches);
    read();
    mq.addEventListener('change', read);
    return () => mq.removeEventListener('change', read);
  }, []);

  // Full screen covers the page; Escape (outside the editor) leaves it.
  useEffect(() => {
    if (!full) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target as Element | null)?.closest?.('.monaco-editor')) setFull(false);
    };
    window.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener('keydown', key);
    };
  }, [full]);

  // One Monaco model per file, so each keeps its own undo history and its problems. The editor
  // owns the text while typing; files only flow back in when they changed elsewhere (Reset,
  // upload). Pushing every keystroke back would overwrite fast typing with an older copy.
  useEffect(() => {
    const m = monaco.current;
    if (!ready || !m) return;
    const outside = !mine.current.has(v.files);
    for (const [name, text] of Object.entries(v.files)) {
      const u = m.Uri.parse(uri(name));
      const model = m.editor.getModel(u) ?? m.editor.createModel(text, langOf(name), u);
      // As an edit, so Undo brings the learner's work back.
      if (outside && model.getValue() !== text) model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null);
      if (langOf(name) === 'html')
        m.editor.setModelMarkers(
          model,
          'jua',
          htmlProblems(text, v.files, v.assets).map((p) => ({ startLineNumber: p.line, startColumn: p.col, endLineNumber: p.endLine, endColumn: p.endCol, message: p.message, severity: p.severity === 'error' ? m.MarkerSeverity.Error : m.MarkerSeverity.Warning })),
        );
    }
    for (const model of m.editor.getModels()) if (model.uri.path.startsWith(`/${v.uid}/`) && v.files[model.uri.path.slice(v.uid.length + 2)] === undefined) model.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, v.files]);

  // The PROBLEMS list: Monaco's own (CSS, JavaScript) and ours (HTML).
  useEffect(() => {
    const m = monaco.current;
    if (!ready || !m) return;
    const read = () =>
      setProblems(
        m.editor
          .getModelMarkers({})
          .filter((k: Ed.IMarker) => k.resource.path.startsWith(`/${v.uid}/`) && k.severity >= m.MarkerSeverity.Warning)
          .map((k: Ed.IMarker): Problem => ({ file: k.resource.path.slice(v.uid.length + 2), line: k.startLineNumber, col: k.startColumn, message: k.message, error: k.severity === m.MarkerSeverity.Error }))
          .sort((a: Problem, b: Problem) => Number(b.error) - Number(a.error) || a.file.localeCompare(b.file) || a.line - b.line),
      );
    read();
    const sub = m.editor.onDidChangeMarkers(read);
    return () => sub.dispose();
  }, [ready, v.uid]);

  // Models go when the editor goes.
  useEffect(
    () => () => {
      for (const model of monaco.current?.editor.getModels() ?? []) if (model.uri.path.startsWith(`/${v.uid}/`)) model.dispose();
    },
    [v.uid],
  );

  useEffect(() => {
    consoleEnd.current?.scrollIntoView({ block: 'nearest' });
  }, [v.logs.length]);

  const goTo = (file: string, line: number, col = 1) => {
    setTab(file);
    setTimeout(() => {
      ed.current?.setPosition({ lineNumber: line, column: col });
      ed.current?.revealLineInCenter(line);
      ed.current?.focus();
    }, 30);
  };
  const run = (note = 'Saved and run ✓') => {
    latest.current.onRun();
    setFlash(note);
    setTimeout(() => setFlash(''), 1600);
  };
  const format = () => ed.current?.getAction('editor.action.formatDocument')?.run();

  // Files: add, rename, delete, upload.
  const commitName = () => {
    if (!naming) return;
    const name = naming.value.trim();
    if (!name || name === naming.from) return setNaming(null);
    if (!NAME_OK.test(name)) return alert('Use a name like about.html, style.css or app.js: letters, numbers, - and _, then the type.');
    if (v.files[name] !== undefined) return alert(`There is already a file called ${name}.`);
    if (naming.from === null) {
      if (names.length >= MAX_FILES) return alert(`A project can have up to ${MAX_FILES} files.`);
      v.onFiles({ ...v.files, [name]: starter(name, v.files) });
    } else {
      v.onFiles(Object.fromEntries(Object.entries(v.files).map(([k, t]) => [k === naming.from ? name : k, t])));
    }
    setNaming(null);
    setTab(name);
  };
  const remove = (name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    const next = { ...v.files };
    delete next[name];
    v.onFiles(next);
  };
  const upload = async (list: FileList | null) => {
    const next = { ...v.files };
    for (const f of Array.from(list ?? [])) {
      if (!NAME_OK.test(f.name) || f.size > 200_000) {
        alert(`${f.name} cannot be added. Add .html, .css, .js, .json, .txt, .md or .svg files under 200 KB.`);
        continue;
      }
      if (next[f.name] !== undefined && !confirm(`Replace ${f.name} with the one you chose?`)) continue;
      if (next[f.name] === undefined && Object.keys(next).length >= MAX_FILES) break;
      next[f.name] = await f.text();
    }
    v.onFiles(next);
  };

  const drag = (e: RPointerEvent, move: (dx: number, dy: number) => void) => {
    const sx = e.clientX;
    const sy = e.clientY;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const mv = (ev: PointerEvent) => move(ev.clientX - sx, ev.clientY - sy);
    const up = () => {
      el.removeEventListener('pointermove', mv);
      el.removeEventListener('pointerup', up);
    };
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', up);
  };

  const errors = problems.filter((p) => p.error).length;
  const warnings = problems.length - errors;
  const consoleErrors = v.logs.filter((l) => l.level === 'error').length;
  const lang = langOf(tab);
  const stepNow = v.steps && v.steps.done < v.steps.tasks.length ? v.steps.tasks[v.steps.done] : null;
  const btn = 'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[#CFC6B8] hover:bg-white/10 hover:text-white disabled:opacity-40';

  // ------------------------------------------------------------------ parts
  const titleBar = (
    <div className="flex h-10 shrink-0 items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-black/40 bg-[#13110E] px-2">
      {!wide && (
        <button type="button" onClick={() => setDrawer(!drawer)} className={btn} aria-expanded={drawer} title="Files">
          <Svg d={I.menu} />
        </button>
      )}
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold" aria-hidden>
        <span className="h-2 w-2 rounded-full bg-[#13110E]" />
      </span>
      <span className="text-xs font-bold text-white">Jua Code</span>
      <span className="truncate text-xs text-white/45">· {v.title}</span>
      <span className="flex-1" />
      {v.badge && <span className="mr-1 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">{v.badge}</span>}
      {flash && <span className="mr-1 text-xs text-emerald-300">{flash}</span>}
      <button type="button" onClick={() => run()} className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2.5 py-1 text-xs font-bold text-ink hover:bg-[#f0b95b]" title="Run (Ctrl+S)">
        <Svg d={I.play} className="h-3.5 w-3.5" /> Run
      </button>
      {!v.readonly && (
        <button type="button" onClick={format} className={btn} title="Tidy the code (Shift+Alt+F)">
          <Svg d={I.format} /> {wide && 'Tidy'}
        </button>
      )}
      {v.onReset && (
        <button type="button" onClick={v.onReset} className={btn} title="Start again">
          <Svg d={I.reset} /> {wide && 'Reset'}
        </button>
      )}
      <button type="button" onClick={v.onZip} className={btn} title="Download your files as a .zip">
        <Svg d={I.zip} /> {wide && '.zip'}
      </button>
      {v.actions}
      {!v.fill && (
        <button type="button" onClick={() => setFull(!full)} className={btn} title={full ? 'Leave full screen (Esc)' : 'Full screen'}>
          <Svg d={full ? I.exit : I.full} /> {full ? (wide ? 'Exit full screen' : 'Exit') : wide ? 'Full screen' : ''}
        </button>
      )}
    </div>
  );

  // The lesson's steps, one at a time, with what the checker looks for, so "done" is never a mystery.
  const how = stepNow?.check ? explainCheck(stepNow.check) : '';
  const stepStrip = v.steps && (
    <div className="shrink-0 border-b-2 border-gold bg-[#2A2419] px-4 py-3" role="status" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-ink">{stepNow ? `Your task · step ${v.steps.done + 1} of ${v.steps.tasks.length}` : 'All done ✓'}</span>
        <span className="flex gap-1" aria-hidden>
          {v.steps.tasks.map((t, i) => (
            <span key={t.id} className={`h-1.5 w-5 rounded-full ${i < v.steps!.done ? 'bg-emerald-400' : i === v.steps!.done ? 'bg-gold' : 'bg-white/15'}`} />
          ))}
        </span>
      </div>
      <p style={{ color: '#FFFFFF', margin: 0 }} className="mt-1.5 text-[15px] font-semibold leading-snug">{stepNow ? stepNow.text : 'All steps done. Well done!'}</p>
      {how && <p style={{ color: '#D9CDB8', margin: 0 }} className="mt-1 text-[12.5px] leading-snug">{how} It ticks by itself when it is right.</p>}
    </div>
  );

  const fileRow = (n: string) => {
    const locked = v.readonly || v.locked.includes(n);
    if (naming?.from === n) return nameInput(n);
    return (
      <li key={n} className="group flex items-center">
        <button
          type="button"
          onClick={() => {
            setTab(n);
            setDrawer(false);
          }}
          onDoubleClick={() => !locked && setNaming({ from: n, value: n })}
          className={`flex min-w-0 flex-1 items-center gap-1.5 px-4 py-1 text-left text-[13px] ${tab === n ? 'bg-[#3A3125] text-white' : 'text-[#CFC6B8] hover:bg-white/5'}`}
        >
          <FileIcon name={n} />
          <span className="truncate">{n}</span>
          {problems.some((p) => p.file === n && p.error) && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-red-400" title="Has problems" />}
        </button>
        {!locked && (
          <span className="hidden shrink-0 gap-0.5 pr-2 group-focus-within:flex group-hover:flex">
            <button type="button" onClick={() => setNaming({ from: n, value: n })} className="rounded p-0.5 text-white/50 hover:text-white" title={`Rename ${n}`}>
              <Svg d={I.pen} className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => remove(n)} className="rounded p-0.5 text-white/50 hover:text-red-300" title={`Delete ${n}`}>
              <Svg d={I.trash} className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
      </li>
    );
  };
  const nameInput = (key: string) => (
    <li key={`name-${key}`} className="px-3 py-1">
      <input
        autoFocus
        value={naming?.value ?? ''}
        onChange={(e) => setNaming((x) => x && { ...x, value: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commitName();
          if (e.key === 'Escape') setNaming(null);
        }}
        onBlur={() => setNaming(null)}
        aria-label="File name"
        placeholder="about.html"
        className="w-full rounded border border-gold bg-[#13110E] px-2 py-0.5 text-[13px] text-white outline-none"
      />
    </li>
  );

  const sideHead = (t: string, tools?: ReactNode) => (
    <div className="flex items-center px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-[#9A9184]">
      <span className="flex-1">{t}</span>
      {tools}
    </div>
  );
  const filesView = (
    <>
      {sideHead(
        'Explorer',
        v.canAdd && (
          <span className="flex gap-0.5">
            <button type="button" onClick={() => setNaming({ from: null, value: '' })} className="rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white" title="New file">
              <Svg d={I.plus} />
            </button>
            <label className="cursor-pointer rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white" title="Add a file from this computer">
              <Svg d={I.upload} />
              <input type="file" multiple accept=".html,.htm,.css,.js,.py,.json,.txt,.md,.svg" className="sr-only" onChange={(e) => upload(e.target.files).then(() => (e.target.value = ''))} />
            </label>
          </span>
        ),
      )}
      <p className="truncate px-4 pb-1 text-[11px] font-bold uppercase text-[#CFC6B8]">▾ {v.title}</p>
      <ul>
        {names.map(fileRow)}
        {naming?.from === null && nameInput('new')}
      </ul>
      {v.canAdd && <p className="px-4 pt-2 text-[11px] leading-snug text-white/35">Double-click a file to rename it.</p>}
      {wide && v.steps && (
        <>
          {sideHead('Steps')}
          <ol className="space-y-0.5 px-2">
            {v.steps.tasks.map((t, i) => {
              const done = i < v.steps!.done;
              const now = i === v.steps!.done;
              return (
                <li key={t.id} className={`flex gap-2 rounded px-2 py-1.5 text-[13px] leading-snug ${now ? 'bg-gold/15 text-white' : done ? 'text-white/40' : 'text-[#CFC6B8]'}`}>
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${done ? 'bg-emerald-500 text-white' : now ? 'bg-gold text-ink' : 'bg-white/10'}`}>{done ? '✓' : i + 1}</span>
                  {/* Inline colour: lesson pages style list text dark, which would hide it here. */}
                  <span style={{ color: now ? '#FFFFFF' : done ? 'rgba(255,255,255,0.45)' : '#CFC6B8' }}>{t.text}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {wide && v.extra && <div className="m-3 rounded-lg bg-[#fbfaf7] p-3 text-ink">{v.extra}</div>}
    </>
  );
  const KEYS: [string, string][] = [
    ['! then Tab', 'A whole new HTML page'],
    ['ul>li*3 then Tab', 'A list with 3 items (Emmet)'],
    ['Ctrl+S', 'Save and run'],
    ['Ctrl+Space', 'Show suggestions'],
    ['Ctrl+/', 'Turn lines into a comment, or back'],
    ['Alt+↑ / Alt+↓', 'Move a line up or down'],
    ['Shift+Alt+↓', 'Copy a line down'],
    ['Shift+Alt+F', 'Tidy the code'],
    ['Ctrl+D', 'Select the next same word'],
    ['Ctrl+F / Ctrl+H', 'Find / find and replace'],
    ['Ctrl+Z / Ctrl+Y', 'Undo / redo'],
  ];
  const keysView = (
    <>
      {sideHead('Keyboard')}
      <dl className="space-y-1.5 px-4 text-[12px]">
        {KEYS.map(([k, t]) => (
          <div key={k}>
            <dt className="font-mono text-gold">{k}</dt>
            <dd className="text-[#CFC6B8]">{t}</dd>
          </div>
        ))}
      </dl>
      <p className="px-4 pt-3 text-[11px] leading-snug text-white/45">On a Mac, use Cmd for Ctrl and Option for Alt. These are the same keys as VS Code, so they work there too.</p>
      <button type="button" onClick={v.onSimple} className="mx-4 mt-3 text-[12px] text-gold underline">
        Use the simple editor instead
      </button>
    </>
  );

  const tabs = (
    <div className="flex shrink-0 overflow-x-auto bg-[#17140F]" role="tablist">
      {names.map((n) => (
        <button key={n} type="button" role="tab" aria-selected={tab === n} onClick={() => setTab(n)} className={`flex shrink-0 items-center gap-1 border-r border-black/40 px-3 py-2 text-[13px] ${tab === n ? 'border-t-2 border-t-gold bg-[#1C1914] text-white' : 'border-t-2 border-t-transparent text-white/50 hover:text-white/80'}`}>
          <FileIcon name={n} />
          {n}
        </button>
      ))}
      {!wide && v.canAdd && (
        <button type="button" onClick={() => {
            setDrawer(true);
            setNaming({ from: null, value: '' });
          }} className="px-3 text-white/50 hover:text-white" title="New file">
          <Svg d={I.plus} />
        </button>
      )}
    </div>
  );

  const editor = ready ? (
    <Editor
      path={uri(tab)}
      language={lang}
      defaultValue={v.files[tab] ?? ''}
      theme={THEME}
      keepCurrentModel
      onChange={(text) => {
        const next = { ...latest.current.files, [tab]: text ?? '' };
        mine.current.add(next);
        latest.current.onFiles(next);
      }}
      onMount={(e, m) => {
        ed.current = e;
        autoCloseTags(m, e);
        e.onDidChangeCursorPosition((x) => setPos(x.position));
        // Actions, not addCommand: those keys would reach only the last editor on the page.
        e.addAction({ id: 'jua.save', label: 'Save and run', keybindings: [m.KeyMod.CtrlCmd | m.KeyCode.KeyS], run: () => run() });
        e.addAction({ id: 'jua.run', label: 'Run', keybindings: [m.KeyMod.CtrlCmd | m.KeyCode.Enter], run: () => run('Run ✓') });
      }}
      loading={<Opening />}
      options={{
        readOnly: v.readonly,
        fontSize: 14,
        fontFamily: "'Cascadia Code', Consolas, 'Courier New', monospace",
        fontLigatures: false,
        minimap: { enabled: wide },
        wordWrap: wide ? 'off' : 'on',
        tabSize: lang === 'python' ? 4 : 2,
        insertSpaces: true,
        automaticLayout: true,
        scrollBeyondLastLine: false,
        fixedOverflowWidgets: true,
        linkedEditing: true,
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true },
        renderWhitespace: 'selection',
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        padding: { top: 10, bottom: 10 },
        quickSuggestions: { other: true, comments: false, strings: true },
        stickyScroll: { enabled: false },
        mouseWheelZoom: true,
      }}
    />
  ) : (
    <Opening />
  );

  const sizes = Array.from(new Set([...(v.widths ?? []), 360])).sort((a, b) => a - b);
  const preview = (
    <div className="flex h-full min-h-0 flex-col bg-[#13110E]">
      <div className="flex shrink-0 items-center gap-1 border-b border-black/40 px-2 py-1.5">
        <button type="button" onClick={() => run('Run ✓')} className={btn} title="Reload the page">
          <Svg d={I.refresh} />
        </button>
        <span className="min-w-0 flex-1 truncate rounded bg-[#26221B] px-2 py-0.5 font-mono text-[11px] text-white/60">{names.includes('index.html') ? 'index.html' : 'preview'}</span>
        <button type="button" onClick={() => setDevW(null)} className={`${btn} ${devW === null ? 'bg-white/10 text-white' : ''}`} title="Fit the space">
          <Svg d={I.desk} />
        </button>
        {sizes.map((w) => (
          <button key={w} type="button" onClick={() => setDevW(w)} className={`${btn} ${devW === w ? 'bg-white/10 text-white' : ''}`} title={`${w} pixels wide${w <= 480 ? ' (a phone)' : ''}`}>
            {w <= 480 && <Svg d={I.phone} className="h-3.5 w-3.5" />}
            {w}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-auto bg-[#2A2620] p-2">
        <iframe key={v.nonce} ref={frame} title="Your page" sandbox="allow-scripts allow-modals" srcDoc={v.page} style={{ width: devW ?? '100%', maxWidth: devW ? undefined : '100%' }} className={`h-full shrink-0 bg-white ${devW ? 'rounded-xl border-4 border-black' : ''}`} />
      </div>
    </div>
  );

  const bottom = (
    <div className="flex h-full min-h-0 flex-col bg-[#17140F]">
      <div className="flex shrink-0 items-center gap-1 border-b border-black/40 px-2">
        {(['problems', 'console'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setPanel(k)} className={`border-b-2 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider ${panel === k ? 'border-gold text-white' : 'border-transparent text-white/45 hover:text-white/80'}`}>
            {k === 'console' && v.python ? 'output' : k}
            {k === 'problems' && problems.length > 0 && <span className="ml-1.5 rounded-full bg-white/15 px-1.5 text-[10px]">{problems.length}</span>}
            {k === 'console' && consoleErrors > 0 && <span className="ml-1.5 rounded-full bg-red-500/80 px-1.5 text-[10px] text-white">{consoleErrors}</span>}
          </button>
        ))}
        <span className="flex-1" />
        {panel === 'console' && (
          <button type="button" onClick={v.onClear} className={btn} title="Clear the console">
            <Svg d={I.clear} className="h-3.5 w-3.5" />
          </button>
        )}
        {wide && (
          <button type="button" onClick={() => setPanel(null)} className={btn} title="Close this panel">
            <Svg d={I.close} className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {panel === 'problems' ? (
        <ul className="min-h-0 flex-1 overflow-auto py-1 text-[12.5px]">
          {!problems.length && <li className="px-3 py-1 text-white/40">No problems found. Well done.</li>}
          {problems.map((p, i) => (
            <li key={i}>
              <button type="button" onClick={() => goTo(p.file, p.line, p.col)} className="flex w-full items-start gap-2 px-3 py-0.5 text-left hover:bg-white/5">
                <span className={p.error ? 'text-red-400' : 'text-yellow-300'}>{p.error ? '✖' : '⚠'}</span>
                <span className="min-w-0 flex-1 text-[#E9E3D8]">{p.message}</span>
                <span className="shrink-0 font-mono text-white/40">
                  {p.file}:{p.line}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col font-mono text-[12.5px]">
          <div className="min-h-0 flex-1 overflow-auto px-3 py-1">
            {!v.logs.length && <p className="text-white/35">{v.python ? 'Press Run (or Ctrl+S) to see what your program prints.' : 'console.log(...) shows here. Type JavaScript below to try it in your page.'}</p>}
            {v.running && <p className="py-1 text-gold">{v.running}</p>}
            {v.logs.map((l, i) => (
              <div key={i} className={`flex gap-2 border-b border-white/5 py-0.5 ${l.level === 'error' ? 'text-red-300' : l.level === 'warn' ? 'text-yellow-200' : l.level === 'input' ? 'text-white/50' : 'text-[#E9E3D8]'}`}>
                <span className="w-3 shrink-0 text-center">{l.level === 'error' ? '✖' : l.level === 'warn' ? '⚠' : l.level === 'input' ? '>' : l.level === 'result' ? '←' : '›'}</span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                  {l.text}
                  {l.hint && <span className="block font-sans text-[12px] text-white/60">{l.hint}</span>}
                </span>
                {l.file && (
                  <button type="button" onClick={() => goTo(l.file!, l.line ?? 1)} className="shrink-0 text-white/40 underline-offset-2 hover:text-white hover:underline">
                    {l.file}:{l.line}
                  </button>
                )}
              </div>
            ))}
            <div ref={consoleEnd} />
          </div>
          {v.python ? (
            <label className="flex shrink-0 items-start gap-2 border-t border-white/10 px-3 py-1.5">
              <span className="pt-0.5 font-sans text-[11px] font-semibold uppercase tracking-wide text-gold">Input</span>
              <textarea value={v.stdin} onChange={(e) => v.onStdin(e.target.value)} rows={2} spellCheck={false} placeholder="Answers for input(), one per line. Then press Run." className="min-w-0 flex-1 resize-none bg-transparent text-[#E9E3D8] outline-none placeholder:text-white/25" />
            </label>
          ) : (
          <form
            className="flex shrink-0 items-center gap-2 border-t border-white/10 px-3 py-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              v.onEval(input);
              history.current = { list: [...history.current.list, input].slice(-50), at: history.current.list.length + 1 };
              setInput('');
            }}
          >
            <span className="text-gold">&gt;</span>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                const h = history.current;
                if (e.key === 'ArrowUp' && h.at > 0) setInput(h.list[--h.at] ?? '');
                if (e.key === 'ArrowDown' && h.at < h.list.length) setInput(h.list[++h.at] ?? '');
              }}
              aria-label="Type JavaScript to run in your page"
              placeholder="document.querySelector('h1').textContent"
              spellCheck={false}
              autoCapitalize="off"
              className="min-w-0 flex-1 bg-transparent text-[#E9E3D8] outline-none placeholder:text-white/25"
            />
          </form>
          )}
        </div>
      )}
    </div>
  );

  const status = (
    <div className="flex h-6 shrink-0 items-center gap-3 bg-gold px-3 text-[11.5px] text-ink">
      <button type="button" onClick={() => setPanel('problems')} className="flex items-center gap-2 hover:underline" title="Show problems">
        <span>✖ {errors}</span>
        <span>⚠ {warnings}</span>
      </button>
      <span className="truncate">{v.running || (v.readonly ? 'Read only' : v.saveNote)}</span>
      <span className="flex-1" />
      <span className="hidden sm:inline">
        Ln {pos.lineNumber}, Col {pos.column}
      </span>
      <span className="hidden md:inline">Spaces: {lang === 'python' ? 4 : 2}</span>
      <span className="hidden md:inline">UTF-8</span>
      <span className="font-semibold">{LANG_NAME[lang] ?? lang}</span>
    </div>
  );

  // ------------------------------------------------------------------ layout
  const height = full ? '' : v.fill ? 'h-full' : wide ? 'h-[44rem]' : '';
  return (
    <>
      <div ref={root} data-code-area className={`flex flex-col bg-[#1C1914] text-left ${(full || v.fill) && !wide ? 'overflow-y-auto' : 'overflow-hidden'} ${full ? 'fixed inset-0 z-[90]' : `rounded-2xl border border-black/60 shadow-lg ${height}`}`}>
        {titleBar}
        {wide ? (
          <div className="flex min-h-0 flex-1">
            <nav className="flex w-12 shrink-0 flex-col items-center gap-1 bg-[#13110E] pt-2" aria-label="Editor views">
              {(
                [
                  ['files', I.files, 'Explorer'],
                  ['keys', I.keys, 'Keyboard shortcuts'],
                ] as const
              ).map(([k, d, label]) => (
                <button key={k} type="button" onClick={() => setSide(side === k ? null : k)} title={label} aria-pressed={side === k} className={`flex h-10 w-12 items-center justify-center border-l-2 ${side === k ? 'border-gold text-white' : 'border-transparent text-white/40 hover:text-white/80'}`}>
                  <Svg d={d} className="h-5 w-5" />
                </button>
              ))}
            </nav>
            {side && <aside className="w-60 shrink-0 overflow-y-auto border-r border-black/40 bg-[#17140F] pb-4">{side === 'files' ? filesView : keysView}</aside>}
            <div className="flex min-w-0 flex-1 flex-col">
              {stepStrip}
              {tabs}
              <div className="min-h-0 flex-1">{editor}</div>
              {panel && (
                <>
                  <div
                    role="separator"
                    aria-orientation="horizontal"
                    onPointerDown={(e) => {
                      const h = panelH;
                      drag(e, (_, dy) => setPanelH(Math.max(90, Math.min(520, h - dy))));
                    }}
                    className="h-1 shrink-0 cursor-row-resize bg-black/40 hover:bg-gold/60"
                  />
                  <div style={{ height: panelH }} className="shrink-0">
                    {bottom}
                  </div>
                </>
              )}
            </div>
            {v.showPreview && (
              <>
                <div
                  role="separator"
                  aria-orientation="vertical"
                  onPointerDown={(e) => {
                    const start = prevW ?? (root.current?.clientWidth ?? 1200) * 0.4;
                    drag(e, (dx) => setPrevW(Math.max(260, Math.min((root.current?.clientWidth ?? 1200) - 520, start - dx))));
                  }}
                  className="w-1 shrink-0 cursor-col-resize bg-black/40 hover:bg-gold/60"
                />
                <div style={{ width: prevW ?? '40%' }} className="min-w-0 shrink-0">
                  {preview}
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            {stepStrip}
            {tabs}
            <div className="relative h-[24rem] shrink-0">
              {editor}
              {drawer && (
                <>
                  <button type="button" aria-label="Close files" onClick={() => setDrawer(false)} className="absolute inset-0 z-10 bg-black/40" />
                  <aside className="absolute inset-y-0 left-0 z-20 w-60 overflow-y-auto bg-[#17140F] pb-4 shadow-xl">
                    {filesView}
                    {keysView}
                  </aside>
                </>
              )}
            </div>
            {v.showPreview && <div className="h-80 shrink-0 border-t border-black/40">{preview}</div>}
            <div className="h-44 shrink-0 border-t border-black/40">{bottom}</div>
          </>
        )}
        {!v.showPreview && <div className="hidden">{preview}</div>}
        {status}
      </div>
      {!wide && v.extra && <div className="mt-3">{v.extra}</div>}
    </>
  );
}

function Opening() {
  return <div className="flex h-full items-center justify-center bg-[#1C1914] text-sm text-white/50">Opening the code editor…</div>;
}

/** What a new file starts with. */
function starter(name: string, files: Record<string, string>) {
  if (name.endsWith('.html'))
    return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>${name.replace(/\.html$/, '')}</title>\n${files['style.css'] !== undefined ? '  <link rel="stylesheet" href="style.css">\n' : ''}</head>\n<body>\n  \n</body>\n</html>\n`;
  if (name.endsWith('.css')) return '/* Styles */\n';
  if (name.endsWith('.js')) return '// JavaScript\n';
  if (name.endsWith('.py')) return '# Python\nprint("Hello")\n';
  return '';
}
