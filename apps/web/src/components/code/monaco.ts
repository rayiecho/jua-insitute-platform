'use client';

import { loader, type Monaco } from '@monaco-editor/react';
import type { editor as Ed } from 'monaco-editor';

/**
 * Monaco, the editor inside VS Code, served from our own site (scripts/copy-monaco.mjs copies it
 * to public/monaco at build time). Set up once: the Jua theme, Emmet (type ! then Tab) and
 * plain settings for HTML, CSS and JavaScript.
 */
loader.config({ paths: { vs: '/monaco/vs' } });

let ready: Promise<Monaco> | null = null;
export function loadMonaco() {
  ready ??= loader.init().then(async (monaco) => {
    setup(monaco);
    try {
      const { emmetHTML, emmetCSS } = await import('emmet-monaco-es');
      // The "monarch" tokenizer reads Monaco internals that changed in 0.56; "standard" uses its public API.
      emmetHTML(monaco, ['html'], { tokenizer: 'standard' });
      emmetCSS(monaco, ['css'], { tokenizer: 'standard' });
    } catch {
      // The editor still works without Emmet.
    }
    return monaco;
  });
  ready.catch(() => (ready = null));
  return ready;
}

export const THEME = 'jua-dark';

function setup(monaco: Monaco) {
  monaco.editor.defineTheme(THEME, {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '8A8172', fontStyle: 'italic' },
      { token: 'tag', foreground: 'F0B95B' },
      { token: 'attribute.name', foreground: '9CDCFE' },
      { token: 'attribute.value', foreground: 'A8D5A2' },
      { token: 'string', foreground: 'A8D5A2' },
    ],
    colors: {
      'editor.background': '#1C1914',
      'editor.foreground': '#E9E3D8',
      'editor.lineHighlightBackground': '#26221B',
      'editor.selectionBackground': '#5C4A2A',
      'editor.inactiveSelectionBackground': '#3A3125',
      'editorCursor.foreground': '#E8A93C',
      'editorLineNumber.foreground': '#5E564A',
      'editorLineNumber.activeForeground': '#E8A93C',
      'editorIndentGuide.background1': '#2E2920',
      'editorWhitespace.foreground': '#3A3328',
      'editorWidget.background': '#221F19',
      'editorSuggestWidget.background': '#221F19',
      'editorSuggestWidget.selectedBackground': '#3A3125',
      'minimap.background': '#1C1914',
      'scrollbarSlider.background': '#E8A93C22',
      'scrollbarSlider.hoverBackground': '#E8A93C44',
    },
  });
  // 0.56 moved these to top-level namespaces; older builds keep them under languages.
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const m = monaco as any;
  const html = m.html?.htmlDefaults ?? m.languages.html?.htmlDefaults;
  html?.setOptions?.({ ...html.options, format: { ...html.options?.format, tabSize: 2, insertSpaces: true, wrapLineLength: 0, indentInnerHtml: false, unformatted: 'wbr', contentUnformatted: 'pre,code,textarea', preserveNewLines: true, maxPreserveNewLines: 2, endWithNewline: true, extraLiners: '', wrapAttributes: 'auto', indentHandlebars: false } });
  const js = m.typescript?.javascriptDefaults ?? m.languages.typescript?.javascriptDefaults;
  // Syntax errors only: learners' scripts share one page, so "not defined" guesses would be wrong.
  js?.setDiagnosticsOptions?.({ noSemanticValidation: true, noSyntaxValidation: false });
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** Like VS Code: typing the > of <p> adds </p> after the cursor. */
export function autoCloseTags(monaco: Monaco, editor: Ed.IStandaloneCodeEditor) {
  return editor.onDidChangeModelContent((e) => {
    const model = editor.getModel();
    if (e.isUndoing || e.isRedoing || e.changes.length !== 1 || e.changes[0].text !== '>' || model?.getLanguageId() !== 'html') return;
    const { startLineNumber: line, startColumn } = e.changes[0].range;
    const col = startColumn + 1;
    const before = model.getValueInRange({ startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: col });
    // The learner typed the closing tag we had already added: drop our copy, as VS Code types over it.
    const closed = /<\/([a-zA-Z][\w-]*)\s*>$/.exec(before)?.[1];
    if (closed) {
      const rest = model.getValueInRange({ startLineNumber: line, startColumn: col, endLineNumber: line, endColumn: model.getLineMaxColumn(line) });
      const dup = new RegExp(`^</${closed}\\s*>`, 'i').exec(rest)?.[0];
      const text = model.getValue().replace(/<!--[\s\S]*?-->/g, '');
      const opens = (text.match(new RegExp(`<${closed}(?=[\\s>/])`, 'gi')) ?? []).length;
      const closes = (text.match(new RegExp(`</${closed}\\s*>`, 'gi')) ?? []).length;
      if (dup && closes > opens)
        queueMicrotask(() => {
          editor.executeEdits('jua-type-over', [{ range: new monaco.Range(line, col, line, col + dup.length), text: '' }]);
          editor.setPosition({ lineNumber: line, column: col });
        });
      return;
    }
    const tag = /<([a-zA-Z][\w-]*)(?:\s[^<>]*)?>$/.exec(before)?.[1];
    if (!tag || before.endsWith('/>') || VOID.has(tag.toLowerCase())) return;
    const after = model.getValueInRange({ startLineNumber: line, startColumn: col, endLineNumber: line, endColumn: model.getLineMaxColumn(line) });
    if (after.trimStart().toLowerCase().startsWith(`</${tag.toLowerCase()}`)) return;
    // Do it after this edit finishes, as its own step, so one Undo removes just the closing tag.
    queueMicrotask(() => {
      editor.executeEdits('jua-close-tag', [{ range: new monaco.Range(line, col, line, col), text: `</${tag}>` }]);
      editor.setPosition({ lineNumber: line, column: col });
    });
  });
}

export const LANG: Record<string, string> = { html: 'html', htm: 'html', css: 'css', js: 'javascript', py: 'python', json: 'json', md: 'markdown', svg: 'xml', txt: 'plaintext' };
export const langOf = (name: string) => LANG[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'plaintext';
export const LANG_NAME: Record<string, string> = { python: 'Python', html: 'HTML', css: 'CSS', javascript: 'JavaScript', json: 'JSON', markdown: 'Markdown', xml: 'SVG', plaintext: 'Plain text' };
