'use client';

import { useMemo, useRef, useState, type RefObject } from 'react';
import type { AreaView } from './CodeArea';

/**
 * The phone editor: one view at a time (Code, Page, Console) so nothing overlaps on a small
 * screen, a row of coding keys that phone keyboards hide, tags that close themselves, and 16px
 * text so phones do not zoom in when the code is tapped.
 */
// One pass over the code: each pattern's groups get a colour ('' = plain). Several passes would
// find colour codes like #1d4f91 inside the markup an earlier pass added, and print it as text.
const GRAY = '#8a8a8a';
const RULES: Record<string, { re: RegExp; colors: string[] }> = {
  html: { re: /(<!--[\s\S]*?-->)|(<\/?)([\w!-]+)|([\w-]+)(=)("[^"]*"|'[^']*')/g, colors: [GRAY, '', '#b3261e', '#7a3e8f', '', '#1b7a3c'] },
  css: { re: /(\/\*[\s\S]*?\*\/)|([\w-]+)(\s*:)|(#[0-9a-fA-F]{3,8}\b)/g, colors: [GRAY, '#1d4f91', '', '#c97a2b'] },
  js: { re: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|document|console)\b/g, colors: [GRAY, '#1b7a3c', '#7a3e8f'] },
  py: { re: /(#[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|\b(def|return|if|elif|else|for|while|in|and|or|not|import|from|as|True|False|None|break|continue|class|try|except)\b|\b(print|input|int|float|str|len|range)\b/g, colors: [GRAY, '#1b7a3c', '#7a3e8f', '#1d4f91'] },
};
// Inline, so the lesson page's own styling for code blocks (dark, rounded) cannot repaint the editor.
const PRE = { margin: 0, borderRadius: 0, boxShadow: 'none', fontSize: 16, lineHeight: '24px', fontFamily: 'ui-monospace, Consolas, monospace' } as const;

function highlight(code: string, lang: string) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const { re, colors } = RULES[lang] ?? RULES.js;
  let out = '';
  let at = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(at, m.index));
    colors.forEach((c, i) => {
      const part = m[i + 1];
      if (part !== undefined) out += c ? `<span style="color:${c}">${esc(part)}</span>` : esc(part);
    });
    at = m.index + m[0].length;
  }
  return `${out}${esc(code.slice(at))}\n`;
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** The last tag opened before the cursor and not yet closed (for the </> key). */
function openTag(before: string) {
  const stack: string[] = [];
  for (const m of before.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w-]*)[^<>]*?(\/?)>/g)) {
    const name = m[2].toLowerCase();
    if (VOID.has(name) || m[3]) continue;
    if (m[1]) {
      const i = stack.lastIndexOf(name);
      if (i >= 0) stack.splice(i);
    } else stack.push(name);
  }
  return stack.at(-1) ?? null;
}

/** Keys that are slow to reach on a phone keyboard, for each kind of file. [label, text, cursor back] */
const KEYS: Record<string, [string, string, number][]> = {
  html: [['<', '<', 0], ['>', '>', 0], ['/', '/', 0], ['=', '=', 0], ['" "', '""', 1], ['</>', '', 0], ['<p>', '<p></p>', 4], ['<h1>', '<h1></h1>', 5], ['<a>', '<a href=""></a>', 6]],
  css: [['{ }', '{\n  \n}', 2], [':', ': ', 0], [';', ';', 0], ['#', '#', 0], ['.', '.', 0], ['px', 'px', 0], ['%', '%', 0], ['" "', '""', 1]],
  js: [['( )', '()', 1], ['{ }', '{\n  \n}', 2], [';', ';', 0], ["' '", "''", 1], ['=', ' = ', 0], ['=>', ' => ', 0], ['.', '.', 0], ['[ ]', '[]', 1]],
  py: [['print()', 'print()', 1], ['input()', 'input()', 1], ['( )', '()', 1], ['" "', '""', 1], [':', ':', 0], ['=', ' = ', 0], ['#', '# ', 0], ['[ ]', '[]', 1], ['==', ' == ', 0]],
};

export function LiteEditor({ v, frame }: { v: AreaView; frame: RefObject<HTMLIFrameElement | null> }) {
  const names = Object.keys(v.files);
  const [tab, setTab] = useState(v.firstTab ?? names[0]);
  const [view, setView] = useState<'code' | 'page' | 'console'>('code');
  const [width, setWidth] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const ta = useRef<HTMLTextAreaElement>(null);
  const current = v.files[tab] === undefined ? names[0] : tab;
  const lang = current.endsWith('.css') ? 'css' : current.endsWith('.js') ? 'js' : current.endsWith('.py') ? 'py' : 'html';
  // Python indents by 4 spaces (and one step more after a line ending in ':'); web files by 2.
  const tabText = lang === 'py' ? '    ' : '  ';
  const code = v.files[current] ?? '';
  const errors = v.logs.filter((l) => l.level === 'error').length;
  const gutter = useMemo(() => Array.from({ length: code.split('\n').length }, (_, i) => i + 1).join('\n'), [code]);
  const edit = (text: string) => v.onFiles({ ...v.files, [current]: text });
  const tall = v.fill ? 'min-h-0 flex-1' : 'h-[24rem]';

  /** Apply new text with the cursor at `pos`. A > that ends an opening tag (<p>) adds </p> after the cursor, as on the computer. */
  const apply = (val: string, pos: number) => {
    const el = ta.current;
    const before = val.slice(0, pos);
    const tag = lang === 'html' && before.endsWith('>') ? /<([a-zA-Z][\w-]*)(?:\s[^<>]*)?>$/.exec(before)?.[1] : undefined;
    const close = !!tag && !before.endsWith('/>') && !VOID.has(tag.toLowerCase()) && !val.slice(pos).trimStart().toLowerCase().startsWith(`</${tag.toLowerCase()}`);
    edit(close ? `${before}</${tag}>${val.slice(pos)}` : val);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  };
  /** Put text at the cursor (replacing any selection), then place the cursor `back` characters before its end. */
  const insert = (text: string, back = 0) => {
    const el = ta.current;
    if (!el || v.readonly) return;
    const s = el.selectionStart;
    apply(el.value.slice(0, s) + text + el.value.slice(el.selectionEnd), s + text.length - back);
  };
  const move = (by: number) => {
    const el = ta.current;
    if (!el) return;
    const at = Math.max(0, Math.min(el.value.length, el.selectionStart + by));
    el.focus();
    el.setSelectionRange(at, at);
  };
  const key = (label: string, text: string, back: number) => {
    if (label === '</>') {
      const el = ta.current;
      const tag = el ? openTag(el.value.slice(0, el.selectionStart)) : null;
      return tag ? insert(`</${tag}>`) : undefined;
    }
    insert(text, back);
  };
  // Keys must not take the focus away from the code (the phone keyboard would close).
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault();
  const kb = 'shrink-0 rounded-lg border border-white/15 bg-white/10 px-3 py-2 font-mono text-[15px] text-white active:bg-gold active:text-ink';

  return (
    <div data-code-area className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 border-ink/80 bg-ink ${v.fill ? 'h-full' : ''}`}>
      {/* Files and tools. */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto px-2 py-1.5">
        {names.map((n) => (
          <button key={n} type="button" onClick={() => setTab(n)} className={`shrink-0 rounded-md px-3 py-1.5 font-mono text-[13px] ${current === n ? 'bg-[#fbfaf7] text-ink' : 'text-white/70'}`}>
            {n}
          </button>
        ))}
        <span className="flex-1" />
        {v.python && (
          <button
            type="button"
            onClick={() => {
              setView('console');
              v.onRun();
            }}
            disabled={!!v.running}
            className="shrink-0 rounded-lg bg-gold px-3 py-1.5 text-sm font-bold text-ink disabled:opacity-60"
          >
            ▶ Run
          </button>
        )}
        {v.badge && <span className="shrink-0 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">{v.badge}</span>}
        {v.onReset && (
          <button type="button" onClick={v.onReset} className="shrink-0 rounded-md px-2 py-1.5 text-xs text-white/70" aria-label="Start again">
            ↺
          </button>
        )}
        <button type="button" onClick={v.onZip} className="shrink-0 rounded-md px-2 py-1.5 text-xs text-white/70" aria-label="Download your files as a .zip">
          ⬇ .zip
        </button>
      </div>

      {/* One view at a time, so nothing covers anything on a small screen. */}
      <div className="grid shrink-0 grid-cols-3 gap-1 px-2 pb-2" role="tablist">
        {(
          [
            ['code', 'Code'],
            ['page', v.showPreview ? 'Page' : 'Output'],
            ['console', `${v.python ? 'Output' : 'Console'}${errors ? ` · ${errors}` : ''}`],
          ] as const
        ).map(([k, label]) =>
          k === 'page' && !v.showPreview ? null : (
            <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`rounded-lg py-2 text-sm font-semibold ${view === k ? 'bg-gold text-ink' : 'bg-white/10 text-white/75'} ${k === 'console' && errors ? 'ring-1 ring-red-400' : ''}`}>
              {label}
            </button>
          ),
        )}
      </div>

      <div className={view === 'code' ? `flex flex-col bg-[#fbfaf7] ${tall}` : 'hidden'}>
        <div className="relative flex min-h-0 flex-1 overflow-auto">
          <pre aria-hidden style={{ ...PRE, background: '#F6F1E7', color: 'rgba(23,20,15,0.35)' }} className="sticky left-0 z-10 select-none border-r border-border px-2 py-2 text-right">
            {gutter}
          </pre>
          <div className="relative flex-1">
            <pre aria-hidden style={{ ...PRE, background: 'transparent', color: '#17140F' }} className="pointer-events-none whitespace-pre px-3 py-2" dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} />
            <textarea
              ref={ta}
              aria-label={`Edit ${current}`}
              value={code}
              readOnly={v.readonly}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              wrap="off"
              onChange={(e) => {
                const el = e.target;
                // Only a single typed > can close a tag; pasting or deleting is applied as it is.
                if (lang === 'html' && el.value.length === code.length + 1 && el.value[el.selectionStart - 1] === '>') apply(el.value, el.selectionStart);
                else edit(el.value);
              }}
              onKeyDown={(e) => {
                const el = e.currentTarget;
                if (e.key === 'Tab') {
                  e.preventDefault();
                  insert(tabText);
                }
                if (e.key === 'Enter') {
                  // Keep the indent of the line above (one step more after a Python line ending in ':').
                  const line = /[^\n]*$/.exec(el.value.slice(0, el.selectionStart))?.[0] ?? '';
                  const indent = /^[ \t]*/.exec(line)?.[0] ?? '';
                  e.preventDefault();
                  insert(`\n${indent}${lang === 'py' && line.trimEnd().endsWith(':') ? tabText : ''}`);
                }
              }}
              style={{ ...PRE, background: 'transparent', border: 0 }}
              className="absolute inset-0 h-full w-full resize-none overflow-hidden whitespace-pre bg-transparent px-3 py-2 text-transparent caret-ink outline-none"
            />
          </div>
        </div>
        {!v.readonly && (
          <div className="flex shrink-0 gap-1.5 overflow-x-auto bg-[#26221B] px-2 py-2" aria-label="Coding keys">
            <button type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => insert(tabText)} className={kb}>
              Tab
            </button>
            {KEYS[lang].map(([label, text, back]) => (
              <button key={label} type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => key(label, text, back)} className={kb}>
                {label}
              </button>
            ))}
            <button type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => move(-1)} className={kb} aria-label="Cursor left">
              ←
            </button>
            <button type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => move(1)} className={kb} aria-label="Cursor right">
              →
            </button>
          </div>
        )}
      </div>

      {/* The page keeps running while hidden, so console messages still arrive. */}
      <div className={view === 'page' ? `flex flex-col bg-[#eee] ${tall}` : 'hidden'}>
        {(v.widths ?? []).length > 0 && (
          <div className="flex shrink-0 items-center gap-2 border-b border-border bg-card px-3 py-1.5 text-xs">
            <span className="flex-1 font-semibold text-ink/70">Your page</span>
            <button type="button" onClick={() => setWidth(null)} className={`rounded-md px-2 py-0.5 ${width === null ? 'bg-ink text-white' : ''}`}>
              Fit
            </button>
            {(v.widths ?? []).map((w) => (
              <button key={w} type="button" onClick={() => setWidth(w)} className={`rounded-md px-2 py-0.5 ${width === w ? 'bg-ink text-white' : ''}`}>
                {w}px
              </button>
            ))}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-auto p-1.5">
          <iframe key={v.nonce} ref={frame} title="Preview" sandbox="allow-scripts allow-modals" srcDoc={v.page} style={{ width: width ?? '100%' }} className={`h-full min-h-[20rem] rounded-lg border border-border bg-white ${width ? '' : 'w-full'}`} />
        </div>
      </div>

      <div className={view === 'console' ? `flex flex-col bg-[#1e1e1e] font-mono text-[13px] text-[#d4d4d4] ${tall}` : 'hidden'}>
        <div className="min-h-0 flex-1 overflow-auto p-3">
          {!v.logs.length && <p className="text-white/40">{v.python ? 'Press ▶ Run to see what your program prints.' : 'Nothing yet. console.log(...) shows here.'}</p>}
          {v.running && <p className="py-1 text-gold">{v.running}</p>}
          {v.logs.map((l, i) => (
            <p key={i} className={`border-b border-white/5 py-1 ${l.level === 'error' ? 'text-red-400' : l.level === 'warn' ? 'text-yellow-300' : l.level === 'input' ? 'text-white/50' : ''}`}>
              {l.level === 'error' ? '✖ ' : l.level === 'input' ? '> ' : l.level === 'result' ? '← ' : '› '}
              {l.text}
              {l.file && <span className="text-white/40"> · {l.file}:{l.line}</span>}
              {l.hint && <span className="block font-sans text-white/60">{l.hint}</span>}
            </p>
          ))}
        </div>
        {v.python ? (
          <label className="flex shrink-0 items-start gap-2 border-t border-white/10 p-2">
            <span className="pt-1 font-sans text-[11px] font-semibold uppercase tracking-wide text-gold">Input</span>
            <textarea value={v.stdin} onChange={(e) => v.onStdin(e.target.value)} rows={2} spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="Answers for input(), one per line" className="min-w-0 flex-1 resize-none bg-transparent text-[16px] text-[#d4d4d4] outline-none placeholder:text-white/30" />
          </label>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim()) v.onEval(input);
              setInput('');
            }}
            className="flex shrink-0 items-center gap-2 border-t border-white/10 p-2"
          >
            <span className="text-gold">&gt;</span>
            <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Type JavaScript to run in your page" placeholder="Type JavaScript, then Enter" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent text-[16px] text-[#d4d4d4] outline-none placeholder:text-white/30" />
          </form>
        )}
      </div>
    </div>
  );
}
