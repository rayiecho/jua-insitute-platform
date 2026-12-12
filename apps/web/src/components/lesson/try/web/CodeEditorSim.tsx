'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CodeArea } from '@/components/code/CodeArea';
import { IMPORT_KEY } from '@/components/code/Studio';
import { PracticeFrame, Toast } from '../shared';
import { AnswerBox, useTaskRunner, type MobileTask } from '../mobile/shared';
import { brokenLinks, cssMediaMinWidth, cssRule, htmlValid, parseCss, type Files } from './checks';

/**
 * code-editor: the lesson's coding practice in the Jua code editor (components/code: VS Code's
 * editor on computers, a simple one on phones) with a live preview (sandboxed, no network) and a
 * console. Work is kept on this device. Checks run on the files and, in two hidden frames
 * (desktop and phone width), on the rendered page.
 */

type Asset = { name: string; url: string | null };
type Start = { files?: Files; readonly?: boolean; assets?: (string | Asset)[]; preview_widths?: number[] };
type Props = { mode?: string; start?: Start; tasks: MobileTask[]; nodeId?: string; onAllDone?: () => void; onProgress?: (n: number) => void; title?: string; instructions?: string; success?: string; embedded?: boolean };

/** "Which file…" questions answered with one of the files: offer the file names as buttons. */
const fileChoices = (t: MobileTask, files: Files) => {
  const want = t.check.replace(/^answer_(matches|given):?/, '');
  return files[want] !== undefined ? Object.keys(files) : undefined;
};

const SOURCE_CHECKS = /^(html_valid|css_rule|css_media|css_applied|no_broken_links|js_has|js_has_comment|answer_|uses:|preview_interacted|whatsapp_link_opened)/;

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
  // The editor builds the page; the hidden check frames below load the same page.
  const [page, setPage] = useState('');
  // The same page, for the checks that compare the page before and after its scripts ran.
  const pageNow = useRef('');
  const [frameFacts, setFacts] = useState<Set<string>>(new Set());
  const checkDesk = useRef<HTMLIFrameElement>(null);
  const checkPhone = useRef<HTMLIFrameElement>(null);
  const assets: Asset[] = (start.assets ?? []).map((a) => (typeof a === 'string' ? { name: a, url: null } : a));

  // Keep the work on this device.
  useEffect(() => {
    if (start.readonly) return;
    const t = setTimeout(() => localStorage.setItem(key, JSON.stringify(files)), 400);
    return () => clearTimeout(t);
  }, [files, key, start.readonly]);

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
      // Comment lines do not count (a "// use Number()" hint is not using it); "https://" inside code does.
      if (c.startsWith('uses:') && js.replace(/^\s*\/\/.*$/gm, '').includes(arg)) got.push(c);
      if (c === 'js_has_comment' && /\/\/|\/\*/.test(js.replace(/^\/\/ Mama Grace's Duka: a customer's bill\n/, '').replace(/^\/\/ Find the elements\n/, ''))) got.push(c);
    }
    return got;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);
  // sourceFacts follows the files only (tasks are fixed for a lesson), so the compiler cannot keep this memo; that is fine.
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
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
      if (d.type === 'jua-ready') {
        const desktop = checkDesk.current?.contentWindow;
        const mobile = checkPhone.current?.contentWindow;
        if (desktop && e.source === desktop && desk.length) desktop.postMessage({ type: 'jua-check', id: 'desk', checks: desk, source: pageNow.current }, '*');
        if (mobile && e.source === mobile && phone.length) mobile.postMessage({ type: 'jua-check', id: 'phone', checks: phone, source: pageNow.current }, '*');
      }
      // The learner using the page in the visible preview (never the hidden check frames).
      if (d.type === 'jua-event' && e.source !== checkDesk.current?.contentWindow && e.source !== checkPhone.current?.contentWindow) {
        const got = d.kind === 'whatsapp' ? ['whatsapp_link_opened', 'preview_interacted'] : ['preview_interacted'];
        setFacts((x) => new Set([...x, ...got]));
      }
      if (d.type === 'jua-result') {
        const ok = Object.entries(d.results as Record<string, boolean>).filter(([, v]) => v).map(([k]) => k);
        if (ok.length) setFacts((x) => new Set([...x, ...ok]));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [tasks]);

  const answerTask = runner.task && /^answer_/.test(runner.task.check) ? runner.task : null;
  const bugsLeft = tasks.length - runner.done;

  return (
    <>
      <CodeArea
        title={mode === 'debug' ? 'Find the bugs' : 'My website'}
        files={files}
        onFiles={setFiles}
        initial={start.readonly ? undefined : initial}
        readonly={start.readonly}
        locked={Object.keys(initial)}
        canAdd={mode !== 'debug' && mode !== 'explore'}
        showPreview={mode !== 'js-console'}
        widths={start.preview_widths}
        assets={assets}
        firstTab={mode === 'js-console' ? 'script.js' : undefined}
        badge={mode === 'debug' ? `🐞 ${bugsLeft} bug${bugsLeft === 1 ? '' : 's'} left` : undefined}
        steps={{ tasks, done: runner.done }}
        onPage={(next) => {
          pageNow.current = next;
          setPage(next);
        }}
        actions={
          start.readonly ? undefined : (
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem(IMPORT_KEY, JSON.stringify({ name: 'From my lesson', files }));
                window.open('/dashboard/code', '_blank');
              }}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[#CFC6B8] hover:bg-white/10 hover:text-white"
              title="Keep a copy of these files as your own project"
            >
              Copy to Code studio
            </button>
          )
        }
        extra={
          <>
            {answerTask && <AnswerBox key={answerTask.id} task={answerTask} expected={answerTask.check.replace(/^answer_(matches|given):?/, '')} choices={fileChoices(answerTask, files)} hint="Look at the code and the page in the editor above to find it." onRight={() => setFacts((x) => new Set([...x, `answered:${answerTask.id}`]))} onWrong={(m) => runner.say(m, 'bad')} />}
            {!runner.finished && <p className="mt-3 text-xs text-ink/55">The checks run by themselves as you type. Your work is kept on this device; .zip downloads your files.</p>}
            {runner.finished ? <Toast text="All done! Well done." tone="good" /> : runner.msg && <Toast text={runner.msg.text} tone={runner.msg.tone} />}
          </>
        }
      />
      {/* Hidden frames that check the page at desktop and phone width. */}
      <div aria-hidden className="pointer-events-none fixed -left-[5000px] top-0 opacity-0">
        <iframe ref={checkDesk} title="check desktop" sandbox="allow-scripts allow-modals" srcDoc={page} style={{ width: 1024, height: 700 }} />
        <iframe ref={checkPhone} title="check phone" sandbox="allow-scripts allow-modals" srcDoc={page} style={{ width: 360, height: 700 }} />
      </div>
    </>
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

