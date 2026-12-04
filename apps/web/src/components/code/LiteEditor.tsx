'use client';

import { useMemo, useState, type RefObject } from 'react';
import type { AreaView } from './CodeArea';

/**
 * The simple editor, for phones and small tablets, where Monaco is hard to type in: a text box
 * with colours, the preview and the console, one under the other.
 */
// One pass over the code: each pattern's groups get a colour ('' = plain). Several passes would
// find colour codes like #1d4f91 inside the markup an earlier pass added, and print it as text.
const GRAY = '#8a8a8a';
const RULES: Record<string, { re: RegExp; colors: string[] }> = {
  html: { re: /(<!--[\s\S]*?-->)|(<\/?)([\w!-]+)|([\w-]+)(=)("[^"]*"|'[^']*')/g, colors: [GRAY, '', '#b3261e', '#7a3e8f', '', '#1b7a3c'] },
  css: { re: /(\/\*[\s\S]*?\*\/)|([\w-]+)(\s*:)|(#[0-9a-fA-F]{3,8}\b)/g, colors: [GRAY, '#1d4f91', '', '#c97a2b'] },
  js: { re: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|document|console)\b/g, colors: [GRAY, '#1b7a3c', '#7a3e8f'] },
};
// Inline, so the lesson page's own styling for code blocks (dark, rounded) cannot repaint the editor.
const PRE = { margin: 0, borderRadius: 0, boxShadow: 'none', fontSize: 13, lineHeight: '20px', fontFamily: 'ui-monospace, Consolas, monospace' } as const;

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

export function LiteEditor({ v, frame }: { v: AreaView; frame: RefObject<HTMLIFrameElement | null> }) {
  const names = Object.keys(v.files);
  const [tab, setTab] = useState(v.firstTab ?? names[0]);
  const [width, setWidth] = useState(v.widths?.at(-1) ?? 1024);
  const [input, setInput] = useState('');
  const current = v.files[tab] === undefined ? names[0] : tab;
  const lang = current.endsWith('.css') ? 'css' : current.endsWith('.js') ? 'js' : 'html';
  const code = v.files[current] ?? '';
  const errors = v.logs.filter((l) => l.level === 'error').length;
  const gutter = useMemo(() => Array.from({ length: code.split('\n').length }, (_, i) => i + 1).join('\n'), [code]);
  const edit = (text: string) => v.onFiles({ ...v.files, [current]: text });

  return (
    <div className="min-w-0 space-y-3">
      <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-[#fbfaf7]">
        <div className="flex flex-wrap items-center gap-1 bg-ink px-2 py-1.5">
          {names.map((n) => (
            <button key={n} type="button" onClick={() => setTab(n)} className={`rounded-md px-3 py-1 font-mono text-xs ${current === n ? 'bg-[#fbfaf7] text-ink' : 'text-white/70 hover:text-white'}`}>
              {n}
            </button>
          ))}
          <span className="flex-1" />
          {v.badge && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">{v.badge}</span>}
          {v.onReset && (
            <button type="button" onClick={v.onReset} className="rounded-md px-2 py-1 text-xs text-white/70 hover:text-white">
              ↺ Reset
            </button>
          )}
          <button type="button" onClick={v.onZip} className="rounded-md px-2 py-1 text-xs text-white/70 hover:text-white">
            ⬇ .zip
          </button>
        </div>
        <div className="relative flex max-h-[26rem] overflow-auto font-mono text-[13px] leading-5">
          <pre aria-hidden style={{ ...PRE, background: '#F6F1E7', color: 'rgba(23,20,15,0.35)' }} className="sticky left-0 z-10 select-none border-r border-border px-2 py-2 text-right">
            {gutter}
          </pre>
          <div className="relative flex-1">
            <pre aria-hidden style={{ ...PRE, background: 'transparent', color: '#17140F' }} className="pointer-events-none whitespace-pre px-3 py-2" dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} />
            <textarea
              aria-label={`Edit ${current}`}
              value={code}
              readOnly={v.readonly}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                const el = e.currentTarget;
                if (e.key === 'Tab') {
                  e.preventDefault();
                  el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end');
                  edit(el.value);
                }
                if (e.key === 'Enter') {
                  // Keep the indent of the line above.
                  const before = el.value.slice(0, el.selectionStart);
                  const indent = /([ \t]*)[^\n]*$/.exec(before)?.[1] ?? '';
                  e.preventDefault();
                  el.setRangeText(`\n${indent}`, el.selectionStart, el.selectionEnd, 'end');
                  edit(el.value);
                }
              }}
              style={{ ...PRE, background: "transparent", border: 0 }}
              wrap="off"
              className="absolute inset-0 h-full w-full resize-none overflow-hidden whitespace-pre bg-transparent px-3 py-2 text-transparent caret-ink outline-none"
            />
          </div>
        </div>
      </div>

      <div className={v.showPreview ? 'overflow-hidden rounded-2xl border border-border bg-white' : 'hidden'}>
        <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-1.5 text-xs">
          <span className="font-semibold text-ink/70">Preview</span>
          <span className="flex-1" />
          {(v.widths ?? []).map((w) => (
            <button key={w} type="button" onClick={() => setWidth(w)} className={`rounded-md px-2 py-0.5 ${width === w ? 'bg-ink text-white' : 'hover:bg-white'}`}>
              {w <= 480 ? '📱' : '🖥'} {w}px
            </button>
          ))}
        </div>
        <div className="flex justify-center overflow-x-auto bg-[#eee] p-2">
          <iframe key={v.nonce} ref={frame} title="Preview" sandbox="allow-scripts allow-modals" srcDoc={v.page} style={{ width: Math.min(width, 1024), maxWidth: '100%' }} className="h-80 rounded-lg border border-border bg-white" />
        </div>
      </div>
      <div className="rounded-2xl bg-[#1e1e1e] p-3 font-mono text-xs text-[#d4d4d4]">
        <p className="mb-1 font-sans font-semibold text-white/60">Console {errors > 0 && <span className="text-red-400">· {errors} error{errors > 1 ? 's' : ''}</span>}</p>
        {!v.logs.length && <p className="text-white/40">Nothing yet. console.log(...) shows here.</p>}
        {v.logs.map((l, i) => (
          <p key={i} className={l.level === 'error' ? 'text-red-400' : l.level === 'warn' ? 'text-yellow-300' : l.level === 'input' ? 'text-white/50' : ''}>
            {l.level === 'error' ? '✖ ' : l.level === 'input' ? '> ' : l.level === 'result' ? '← ' : '› '}
            {l.text}
            {l.file && <span className="text-white/40"> · {l.file}:{l.line}</span>}
            {l.hint && <span className="block font-sans text-white/60">{l.hint}</span>}
          </p>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) v.onEval(input);
            setInput('');
          }}
          className="mt-1 flex items-center gap-2 border-t border-white/10 pt-1.5"
        >
          <span className="text-gold">&gt;</span>
          <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Type JavaScript to run in your page" placeholder="Type JavaScript, then Enter" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent text-[#d4d4d4] outline-none placeholder:text-white/30" />
        </form>
      </div>
    </div>
  );
}
