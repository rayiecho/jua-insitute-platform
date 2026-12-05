'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildPage, type Files } from '@/components/lesson/try/web/checks';
import { HARNESS } from '@/components/lesson/try/web/frame';
import { TaskList } from '@/components/lesson/try/shared';
import { downloadZip } from './zip';
import { pythonReady, runPython } from './python';
import { explainCheck } from './explain';
import { LiteEditor } from './LiteEditor';
import { Workbench } from './Workbench';

export type Asset = { name: string; url: string | null };
export type LogLine = { level: string; text: string; file?: string; line?: number; hint?: string };
export type Steps = { tasks: { id: string; text: string; check?: string }[]; done: number };

/** Everything both editors (full and simple) show and do. */
export type AreaView = {
  uid: string;
  title: string;
  files: Files;
  onFiles: (f: Files) => void;
  readonly?: boolean;
  locked: string[];
  canAdd: boolean;
  assets: string[];
  page: string;
  nonce: number;
  showPreview: boolean;
  widths?: number[];
  logs: LogLine[];
  onClear: () => void;
  onEval: (code: string) => void;
  onRun: () => void;
  onReset?: () => void;
  onZip: () => void;
  saveNote: string;
  badge?: string;
  firstTab?: string;
  steps?: Steps;
  extra?: ReactNode;
  fill?: boolean;
  actions?: ReactNode;
  onSimple: () => void;
  onFail: () => void;
  /** A Python project: Run runs main.py; output instead of a page. */
  python: boolean;
  /** What input() reads, one line per call. */
  stdin: string;
  onStdin: (s: string) => void;
  /** Shown while Python starts or runs. */
  running: string;
};

type Props = {
  title: string;
  files: Files;
  onFiles: (f: Files) => void;
  /** The starting files; gives a Reset button. */
  initial?: Files;
  readonly?: boolean;
  /** Files that cannot be renamed or deleted (lesson checks look for them). */
  locked?: string[];
  canAdd?: boolean;
  showPreview?: boolean;
  widths?: number[];
  assets?: Asset[];
  steps?: Steps;
  extra?: ReactNode;
  badge?: string;
  saveNote?: string;
  zipName?: string;
  /** Fill the parent's height (the Code studio). */
  fill?: boolean;
  actions?: ReactNode;
  firstTab?: string;
  onPage?: (page: string) => void;
};

/** Common JavaScript errors, in words a beginner can act on. */
const HINTS: [RegExp, string][] = [
  [/(\w+) is not defined/, 'Check the spelling and capital letters, or create it first with let or const.'],
  [/Cannot read propert(y|ies) of null|null is not an object/, 'Something was not found on the page. Check the id or selector, and that the <script> comes after the HTML it uses.'],
  [/is not a function/, 'Check the spelling of the function name, and that it is a function.'],
  [/Assignment to constant/, 'A const cannot change. Use let when the value must change.'],
  [/Unexpected (token|identifier|end of input|string|number)|missing \) after|Invalid or unexpected token/, 'A typing mistake near this line: look for a missing bracket ( ) { }, quote or comma.'],
  [/has already been declared/, 'This name was created twice. Use let or const only the first time.'],
];

const MODE_KEY = 'jua-editor';

/** A code editor with a live preview: the full VS Code-style editor on computers, a simple one on phones. */
export function CodeArea(p: Props) {
  const uid = useId().replace(/[^\w-]/g, '');
  const previewRef = useRef<HTMLIFrameElement>(null);
  // Compared by content: callers often pass a new array on every render.
  const assetKey = JSON.stringify(p.assets ?? []);
  const assets = useMemo(() => JSON.parse(assetKey) as Asset[], [assetKey]);
  const assetUrl = useCallback((n: string) => assets.find((a) => a.name === n.replace(/^\.\//, ''))?.url ?? null, [assets]);
  // Built in the browser only: the page names this site's address, which the server does not know.
  const [page, setPage] = useState('');
  const [nonce, setNonce] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [mode, setMode] = useState<'full' | 'simple' | null>(null);
  const [failed, setFailed] = useState(false);
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState('');
  // A Python project has a .py file and no web page.
  const python = Object.keys(p.files).some((n) => n.endsWith('.py')) && p.files['index.html'] === undefined;
  const pageRef = useRef(page);
  const onPage = useRef(p.onPage);
  useEffect(() => {
    onPage.current = p.onPage;
  });

  // Phones get the simple editor; everyone can switch.
  useEffect(() => {
    const saved = localStorage.getItem(MODE_KEY);
    const small = matchMedia('(max-width: 767px)').matches || (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches);
    // Reads the screen, which only the browser knows.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(saved === 'full' || saved === 'simple' ? saved : small ? 'simple' : 'full');
  }, []);
  const choose = (m: 'full' | 'simple') => {
    localStorage.setItem(MODE_KEY, m);
    setMode(m);
  };

  const show = useCallback((next: string) => {
    pageRef.current = next;
    setLogs([]);
    setPage(next);
    onPage.current?.(next);
  }, []);
  // Rebuild the page ~500 ms after typing stops (at once the first time).
  useEffect(() => {
    if (python) return;
    const t = setTimeout(() => show(buildPage(p.files, assetUrl, HARNESS)), pageRef.current ? 500 : 0);
    return () => clearTimeout(t);
  }, [p.files, assetUrl, show, python]);
  const runPy = async () => {
    if (running) return;
    const file = p.files['main.py'] !== undefined ? 'main.py' : Object.keys(p.files).find((n) => n.endsWith('.py'))!;
    setLogs([{ level: 'input', text: `python ${file}` }]);
    setRunning(pythonReady() ? 'Running…' : 'Getting Python ready (only the first time, about 6 MB)…');
    await runPython(p.files[file], stdin, (l) => setLogs((x) => [...x.slice(-300), { level: l.level, text: l.text, file: l.line ? file : undefined, line: l.line, hint: l.hint }]));
    setRunning('');
  };
  const run = () => {
    if (python) return void runPy();
    show(buildPage(p.files, assetUrl, HARNESS));
    setNonce((n) => n + 1);
  };

  // Console lines from the preview, with the file and line they came from.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.type !== 'jua-console' || e.source !== previewRef.current?.contentWindow) return;
      const where = locate(pageRef.current, p.files, (d.lines as number[] | undefined) ?? []);
      const hint = d.level === 'error' ? HINTS.find(([re]) => re.test(d.text))?.[1] : undefined;
      setLogs((l) => [...l.slice(-150), { level: d.level, text: String(d.text), ...where, hint }]);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [p.files]);

  const view: AreaView = {
    uid,
    title: p.title,
    files: p.files,
    onFiles: p.onFiles,
    readonly: p.readonly,
    locked: p.locked ?? [],
    canAdd: !!p.canAdd && !p.readonly,
    assets: assets.map((a) => a.name),
    page,
    nonce,
    showPreview: p.showPreview !== false && !python,
    widths: p.widths,
    logs,
    onClear: () => setLogs([]),
    onEval: (code) => {
      setLogs((l) => [...l.slice(-150), { level: 'input', text: code }]);
      previewRef.current?.contentWindow?.postMessage({ type: 'jua-eval', code }, '*');
    },
    onRun: run,
    onReset:
      p.initial && !p.readonly
        ? () => {
            if (confirm('Start again from the original files? Your changes will be lost.')) p.onFiles(p.initial!);
          }
        : undefined,
    onZip: () => downloadZip(p.files, p.zipName ?? 'my-website.zip'),
    saveNote: p.saveNote ?? 'Saved on this device',
    badge: p.badge,
    firstTab: p.firstTab,
    steps: p.steps,
    extra: p.extra,
    fill: p.fill,
    actions: p.actions,
    python,
    stdin,
    onStdin: setStdin,
    running,
    onSimple: () => choose('simple'),
    onFail: () => {
      setFailed(true);
      setMode('simple');
    },
  };

  if (!mode) return <div className={`rounded-2xl bg-[#1C1914] ${p.fill ? 'h-full' : 'h-[34rem]'}`} aria-label="Opening the code editor" />;
  if (mode === 'full') return <Workbench v={view} frame={previewRef} />;
  const now = p.steps && p.steps.done < p.steps.tasks.length ? p.steps.tasks[p.steps.done] : null;
  return (
    <div className={p.fill ? 'flex h-full flex-col' : ''}>
      {failed ? (
        <p className="mb-3 shrink-0 rounded-xl bg-gold/15 px-4 py-2.5 text-sm text-ink">The full code editor could not load (the internet may be slow), so this is the phone editor. Your work is the same in both.</p>
      ) : (
        <p className="mb-2 shrink-0 text-sm text-ink/60">
          Phone editor.{' '}
          <button type="button" onClick={() => choose('full')} className="font-semibold text-tan underline">
            Open the full editor
          </button>{' '}
          (best on a computer).
        </p>
      )}
      {/* The current step, right above the code, so learners never scroll away to see it. */}
      {p.steps && (
        <div className="mb-2 shrink-0 rounded-xl border-l-4 border-gold bg-[#2A2419] px-3 py-2 text-sm">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gold">{now ? `Your task · step ${p.steps.done + 1} of ${p.steps.tasks.length}` : 'All done ✓'}</p>
          <p className="font-semibold leading-snug text-white">{now ? now.text : 'All steps done. Well done!'}</p>
          {now?.check && explainCheck(now.check) && <p className="mt-0.5 text-xs leading-snug text-[#D9CDB8]">{explainCheck(now.check)}</p>}
        </div>
      )}
      <div className={p.fill ? 'min-h-0 flex-1' : p.steps || p.extra ? 'grid items-start gap-5 xl:grid-cols-[1fr_17rem]' : ''}>
        <LiteEditor v={view} frame={previewRef} />
        {(p.steps || p.extra) && (
          <div>
            {p.steps && <TaskList tasks={p.steps.tasks} doneCount={p.steps.done} />}
            {p.extra}
          </div>
        )}
      </div>
    </div>
  );
}

/** Which file and line a page line belongs to (scripts are placed inline in the page, see buildPage). */
function locate(page: string, files: Files, lines: number[]): { file?: string; line?: number } {
  const blocks: { file: string; start: number; count: number }[] = [];
  for (const m of page.matchAll(/<script data-file="([^"]+)">\n/g)) {
    const start = page.slice(0, m.index + m[0].length).split('\n').length;
    blocks.push({ file: m[1], start, count: (files[m[1]] ?? '').split('\n').length });
  }
  for (const n of lines) {
    const b = blocks.find((x) => n >= x.start && n < x.start + x.count);
    if (b) return { file: b.file, line: n - b.start + 1 };
  }
  return {};
}
