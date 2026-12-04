'use client';

import { useMemo, useState, type RefObject } from 'react';
import type { AreaView } from './CodeArea';

/**
 * The simple editor, for phones and small tablets, where Monaco is hard to type in: a text box
 * with colours, the preview and the console, one under the other.
 */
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
          <pre aria-hidden className="select-none border-r border-border bg-card px-2 py-2 text-right text-ink/35">{gutter}</pre>
          <div className="relative min-w-0 flex-1">
            <pre aria-hidden className="pointer-events-none whitespace-pre-wrap break-words px-3 py-2 text-ink" dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} />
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
              className="absolute inset-0 h-full w-full resize-none whitespace-pre-wrap break-words bg-transparent px-3 py-2 text-transparent caret-ink outline-none"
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
