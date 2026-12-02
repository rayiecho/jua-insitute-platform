'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from '../shared';
import { AnswerBox, useTaskRunner, type MobileTask } from '../mobile/shared';
import { brokenLinks, buildPage, cssMediaMinWidth, cssRule, htmlValid, parseCss, type Files } from './checks';
import { HARNESS } from './frame';

/**
 * code-editor: a small in-browser editor with a live preview (sandboxed frame, no network), a
 * console, a width switcher, Reset and "Download as .zip". Work is kept on this device. Checks run
 * on the files and, in two hidden frames (desktop and phone width), on the rendered page.
 */

type Asset = { name: string; url: string | null };
type Start = { files?: Files; readonly?: boolean; assets?: (string | Asset)[]; preview_widths?: number[] };
type Props = { mode?: string; start?: Start; tasks: MobileTask[]; nodeId?: string; onAllDone?: () => void; onProgress?: (n: number) => void; title?: string; instructions?: string; success?: string; embedded?: boolean };

const SOURCE_CHECKS = /^(html_valid|css_rule|css_media|css_applied|no_broken_links|js_has|js_has_comment|answer_)/;

function highlight(code: string, lang: string) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let h = esc(code);
  if (lang === 'html') {
    h = h.replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span style="color:#8a8a8a">$1</span>');
    h = h.replace(/(&lt;\/?)([\w-]+)/g, '$1<span style="color:#b3261e">$2</span>').replace(/([\w-]+)=(&quot;|")(.*?)(")/g, '<span style="color:#7a3e8f">$1</span>=<span style="color:#1b7a3c">"$3"</span>');
  } else if (lang === 'css') {
    h = h.replace(/(\/\*[\s\S]*?\*\/)/g, '<span style="color:#8a8a8a">$1</span>').replace(/([\w-]+)(\s*:)/g, '<span style="color:#1d4f91">$1</span>$2').replace(/(#[0-9a-fA-F]{3,8})/g, '<span style="color:#c97a2b">$1</span>');
  } else {
    h = h.replace(/(\/\/[^\n]*)/g, '<span style="color:#8a8a8a">$1</span>').replace(/\b(const|let|var|function|return|if|else|for|document|console)\b/g, '<span style="color:#7a3e8f">$1</span>').replace(/(&#39;|')(.*?)(')/g, '<span style="color:#1b7a3c">\'$2\'</span>');
  }
  return `${h}\n`;
}

/** A tiny .zip (stored, no compression) of the learner's files. */
function zipFiles(files: Files) {
  const enc = new TextEncoder();
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (b: Uint8Array) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = enc.encode(text);
    const fname = enc.encode(name);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, fname.length, true);
    parts.push(new Uint8Array(local.buffer), fname, data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, fname.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), fname);
    offset += 30 + fname.length + data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, Object.keys(files).length, true);
  end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/zip' });
}

export function CodeEditorPanel({ mode = 'html', start = {}, tasks, nodeId, onAllDone, onProgress }: Props) {
  const key = `jua-code:${nodeId ?? 'preview'}:${Object.keys(start.files ?? {}).join(',')}`;
  const initial = start.files ?? { 'index.html': '' };
  const [files, setFiles] = useState<Files>(() => {
    if (typeof window === 'undefined' || start.readonly) return initial;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Files | null;
      return saved && Object.keys(saved).length ? saved : initial;
    } catch {
      return initial;
    }
  });
  const names = Object.keys(files);
  const [tab, setTab] = useState(mode === 'js-console' ? 'script.js' : names[0]);
  const [width, setWidth] = useState(start.preview_widths?.at(-1) ?? 1024);
  const [logs, setLogs] = useState<{ level: string; text: string }[]>([]);
  const [page, setPage] = useState('');
  const [frameFacts, setFacts] = useState<Set<string>>(new Set());
  const preview = useRef<HTMLIFrameElement>(null);
  const checkDesk = useRef<HTMLIFrameElement>(null);
  const checkPhone = useRef<HTMLIFrameElement>(null);
  const assets: Asset[] = (start.assets ?? []).map((a) => (typeof a === 'string' ? { name: a, url: null } : a));
  const assetUrl = (n: string) => assets.find((a) => a.name === n.replace(/^\.\//, ''))?.url ?? null;

  // Rebuild the preview ~500 ms after typing stops, and keep the work on this device.
  useEffect(() => {
    const t = setTimeout(() => {
      setLogs([]);
      setPage(buildPage(files, assetUrl, HARNESS));
      if (!start.readonly) localStorage.setItem(key, JSON.stringify(files));
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  // Source checks (worked out from the files on every change).
  const sourceFacts = useMemo(() => {
    const html = files['index.html'] ?? '';
    const css = Object.entries(files).filter(([n]) => n.endsWith('.css')).map(([, v]) => v).join('\n');
    const js = files['script.js'] ?? '';
    const got: string[] = [];
    for (const t of tasks) {
      const c = t.check;
      const arg = c.slice(c.indexOf(':') + 1);
      if (c === 'html_valid' && html.includes('<body') && htmlValid(html)) got.push(c);
      if (c.startsWith('css_rule:') && cssRule(css, arg)) got.push(c);
      if (c === 'css_media:min-width' && cssMediaMinWidth(css)) got.push(c);
      if (c.startsWith('css_applied:')) {
        const linked = /<link\b[^>]*href\s*=\s*["']([^"']+)["']/i.exec(html)?.[1];
        if (linked && files[linked] !== undefined && parseCss(files[linked]).balanced && cssRule(files[linked], arg)) got.push(c);
      }
      if (c === 'no_broken_links' && brokenLinks(files, assets.map((a) => a.name)).length === 0 && html) got.push(c);
      if (c.startsWith('js_has:') && js.includes(arg)) got.push(c);
      if (c === 'js_has_comment' && /\/\/|\/\*/.test(js.replace(/^\/\/ Mama Grace's Duka: a customer's bill\n/, '').replace(/^\/\/ Find the elements\n/, ''))) got.push(c);
    }
    return got;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);
  const facts = useMemo(() => new Set([...frameFacts, ...sourceFacts]), [frameFacts, sourceFacts]);
  const runner = useTaskRunner(tasks, facts, {}, onAllDone);
  useEffect(() => {
    onProgress?.(runner.done);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runner.done]);


  // Page checks: the hidden frames answer, at desktop and phone width.
  useEffect(() => {
    const frameChecks = tasks.map((t) => t.check).filter((c) => !SOURCE_CHECKS.test(c));
    const phone = frameChecks.filter((c) => /:360$/.test(c));
    const desk = frameChecks.filter((c) => !/:360$/.test(c));
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      // The console shows the visible preview (or, with no preview, the desktop check frame).
      if (d.type === 'jua-console' && e.source === (preview.current?.contentWindow ?? checkDesk.current?.contentWindow)) setLogs((l) => [...l.slice(-60), { level: d.level, text: d.text }]);
      if (d.type === 'jua-ready') {
        const desktop = checkDesk.current?.contentWindow;
        const mobile = checkPhone.current?.contentWindow;
        if (desktop && e.source === desktop && desk.length) desktop.postMessage({ type: 'jua-check', id: 'desk', checks: desk }, '*');
        if (mobile && e.source === mobile && phone.length) mobile.postMessage({ type: 'jua-check', id: 'phone', checks: phone }, '*');
      }
      if (d.type === 'jua-result') {
        const ok = Object.entries(d.results as Record<string, boolean>).filter(([, v]) => v).map(([k]) => k);
        if (ok.length) setFacts((x) => new Set([...x, ...ok]));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks]);

  const lang = tab.endsWith('.css') ? 'css' : tab.endsWith('.js') ? 'js' : 'html';
  const code = files[tab] ?? '';
  const answerTask = runner.task && /^answer_/.test(runner.task.check) ? runner.task : null;
  const bugsLeft = tasks.length - runner.done;
  const errors = logs.filter((l) => l.level === 'error').length;
  const showPreview = mode !== 'js-console';
  const gutter = useMemo(() => Array.from({ length: code.split('\n').length }, (_, i) => i + 1).join('\n'), [code]);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_17rem]">
      <div className="min-w-0 space-y-3">
        <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-[#fbfaf7]">
          <div className="flex flex-wrap items-center gap-1 bg-ink px-2 py-1.5">
            {names.map((n) => (
              <button key={n} type="button" onClick={() => setTab(n)} className={`rounded-md px-3 py-1 font-mono text-xs ${tab === n ? 'bg-[#fbfaf7] text-ink' : 'text-white/70 hover:text-white'}`}>
                {n}
              </button>
            ))}
            <span className="flex-1" />
            {mode === 'debug' && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">🐞 {bugsLeft} bug{bugsLeft === 1 ? '' : 's'} left</span>}
            {!start.readonly && (
              <button
                type="button"
                onClick={() => {
                  if (!confirm('Start again from the original files?')) return;
                  localStorage.removeItem(key);
                  setFiles(initial);
                }}
                className="rounded-md px-2 py-1 text-xs text-white/70 hover:text-white"
              >
                ↺ Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(zipFiles(files));
                a.download = 'my-website.zip';
                a.click();
              }}
              className="rounded-md px-2 py-1 text-xs text-white/70 hover:text-white"
            >
              ⬇ .zip
            </button>
          </div>
          <div className="relative flex max-h-[26rem] overflow-auto font-mono text-[13px] leading-5">
            <pre aria-hidden className="select-none border-r border-border bg-card px-2 py-2 text-right text-ink/35">{gutter}</pre>
            <div className="relative min-w-0 flex-1">
              <pre aria-hidden className="pointer-events-none whitespace-pre-wrap break-words px-3 py-2 text-ink" dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} />
              <textarea
                aria-label={`Edit ${tab}`}
                value={code}
                readOnly={start.readonly}
                spellCheck={false}
                onChange={(e) => setFiles((f) => ({ ...f, [tab]: e.target.value }))}
                onKeyDown={(e) => {
                  const el = e.currentTarget;
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end');
                    setFiles((f) => ({ ...f, [tab]: el.value }));
                  }
                  if (e.key === 'Enter') {
                    // Keep the indent of the line above.
                    const before = el.value.slice(0, el.selectionStart);
                    const indent = /([ \t]*)[^\n]*$/.exec(before)?.[1] ?? '';
                    e.preventDefault();
                    el.setRangeText(`\n${indent}`, el.selectionStart, el.selectionEnd, 'end');
                    setFiles((f) => ({ ...f, [tab]: el.value }));
                  }
                }}
                className="absolute inset-0 h-full w-full resize-none whitespace-pre-wrap break-words bg-transparent px-3 py-2 text-transparent caret-ink outline-none"
              />
            </div>
          </div>
        </div>

        {showPreview && (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-1.5 text-xs">
              <span className="font-semibold text-ink/70">Preview</span>
              <span className="flex-1" />
              {(start.preview_widths ?? []).map((w) => (
                <button key={w} type="button" onClick={() => setWidth(w)} className={`rounded-md px-2 py-0.5 ${width === w ? 'bg-ink text-white' : 'hover:bg-white'}`}>
                  {w <= 480 ? '📱' : '🖥'} {w}px
                </button>
              ))}
            </div>
            <div className="flex justify-center overflow-x-auto bg-[#eee] p-2">
              <iframe ref={preview} title="Preview" sandbox="allow-scripts allow-modals" srcDoc={page} style={{ width: Math.min(width, 1024), maxWidth: '100%' }} className="h-80 rounded-lg border border-border bg-white" />
            </div>
          </div>
        )}
        <div className="rounded-2xl bg-[#1e1e1e] p-3 font-mono text-xs text-[#d4d4d4]">
          <p className="mb-1 font-sans font-semibold text-white/60">Console {errors > 0 && <span className="text-red-400">· {errors} error{errors > 1 ? 's' : ''}</span>}</p>
          {!logs.length && <p className="text-white/40">Nothing yet. console.log(...) shows here.</p>}
          {logs.map((l, i) => (
            <p key={i} className={l.level === 'error' ? 'text-red-400' : l.level === 'warn' ? 'text-yellow-300' : ''}>
              {l.level === 'error' ? '✖ ' : '› '}
              {l.text}
            </p>
          ))}
        </div>
        {/* Hidden frames that check the page at desktop and phone width. */}
        <div aria-hidden className="pointer-events-none fixed -left-[5000px] top-0 opacity-0">
          <iframe ref={checkDesk} title="check desktop" sandbox="allow-scripts allow-modals" srcDoc={page} style={{ width: 1024, height: 700 }} />
          <iframe ref={checkPhone} title="check phone" sandbox="allow-scripts allow-modals" srcDoc={page} style={{ width: 360, height: 700 }} />
        </div>
      </div>
      <div>
        <TaskList tasks={tasks} doneCount={runner.done} />
        {answerTask && <AnswerBox key={answerTask.id} task={answerTask} expected={answerTask.check.replace(/^answer_(matches|given):?/, '')} onRight={() => setFacts((x) => new Set([...x, `answered:${answerTask.id}`]))} onWrong={(m) => runner.say(m, 'bad')} />}
        {!runner.finished && <p className="mt-3 text-xs text-ink/55">The checks run by themselves as you type. Your work is kept on this device; ⬇ .zip downloads your files.</p>}
        {runner.finished ? <Toast text="All done! Well done." tone="good" /> : runner.msg && <Toast text={runner.msg.text} tone={runner.msg.tone} />}
      </div>
    </div>
  );
}

export function CodeEditorSim(props: Props) {
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title={props.mode === 'debug' ? 'Find and fix the bugs' : props.mode === 'explore' ? 'Explore a real page' : 'Code editor'} instructions={props.instructions} done={finished}>
      <CodeEditorPanel {...props} onAllDone={() => setFinished(true)} />
      {finished && props.success && <Toast text={props.success} tone="good" />}
    </PracticeFrame>
  );
}

