/**
 * Web basics checks that read the learner's source files (the rest run inside the preview frame,
 * see frame.ts). content/courses/web-basics/NEW_CHECKS.md.
 */

export type Files = Record<string, string>;

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', '!doctype']);

/** Every non-void tag that opens also closes, in the right order. */
export function htmlValid(html: string) {
  const src = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/gi, '<script></script>').replace(/<style[\s\S]*?<\/style>/gi, '<style></style>');
  const stack: string[] = [];
  for (const m of src.matchAll(/<\/?([a-zA-Z!][\w-]*)[^>]*?(\/?)>/g)) {
    const name = m[1].toLowerCase();
    if (VOID.has(name) || m[2] === '/') continue;
    if (m[0].startsWith('</')) {
      if (stack.pop() !== name) return false;
    } else stack.push(name);
  }
  return stack.length === 0;
}

type Rule = { selector: string; decls: Record<string, string>; media?: string };
/** A small CSS reader: rules (including inside @media) with their declarations. */
export function parseCss(css: string): { rules: Rule[]; balanced: boolean } {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const balanced = (text.match(/\{/g) ?? []).length === (text.match(/\}/g) ?? []).length;
  const rules: Rule[] = [];
  const read = (chunk: string, media?: string) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf('{', i);
      if (open < 0) break;
      const head = chunk.slice(i, open).trim();
      if (head.startsWith('@media')) {
        let depth = 1;
        let j = open + 1;
        while (j < chunk.length && depth) {
          if (chunk[j] === '{') depth++;
          else if (chunk[j] === '}') depth--;
          j++;
        }
        read(chunk.slice(open + 1, j - 1), head);
        i = j;
        continue;
      }
      const close = chunk.indexOf('}', open);
      if (close < 0) break;
      const decls: Record<string, string> = {};
      for (const d of chunk.slice(open + 1, close).split(';')) {
        const k = d.indexOf(':');
        if (k > 0) decls[d.slice(0, k).trim().toLowerCase()] = d.slice(k + 1).trim();
      }
      for (const sel of head.split(',')) rules.push({ selector: sel.trim(), decls, media });
      i = close + 1;
    }
  };
  read(text);
  return { rules, balanced };
}

const px = (v: string) => {
  const m = /(-?[\d.]+)px/.exec(v);
  if (m) return Number(m[1]);
  const r = /(-?[\d.]+)(r?em)/.exec(v);
  return r ? Number(r[1]) * 16 : NaN;
};

/** css_rule:sel{prop,a|b,prop=value,prop>=16px,margin=*auto,*} */
export function cssRule(css: string, spec: string) {
  const m = /^(.+?)\{(.*)\}$/.exec(spec);
  if (!m) return false;
  const [, selector, wants] = m;
  const { rules } = parseCss(css);
  const mine = rules.filter((r) => !r.media && r.selector.replace(/\s+/g, ' ') === selector.trim());
  if (!mine.length) return false;
  const decls = Object.assign({}, ...mine.map((r) => r.decls)) as Record<string, string>;
  if (wants.trim() === '*') return Object.keys(decls).length > 0;
  return wants.split(',').every((w) => {
    const ge = /^([\w-]+)>=([\d.]+)px$/.exec(w);
    if (ge) {
      const v = decls[ge[1]];
      if (!v) return false;
      return v.split(/\s+/).some((p) => px(p) >= Number(ge[2]));
    }
    const eq = /^([\w-]+)=(.*)$/.exec(w);
    if (eq) {
      const v = (decls[eq[1]] ?? '').toLowerCase();
      if (!v) return false;
      if (eq[2].startsWith('*')) return v.includes(eq[2].slice(1).toLowerCase());
      return v.replace(/\s+/g, '') === eq[2].toLowerCase().replace(/\s+/g, '');
    }
    return w.split('|').some((p) => Object.keys(decls).some((k) => k === p || k.startsWith(`${p}-`) || (p === 'border' && k.startsWith('border') && k !== 'border-radius')));
  });
}

/** A @media (min-width: …) rule that changes something. */
export function cssMediaMinWidth(css: string) {
  return parseCss(css).rules.some((r) => /min-width/.test(r.media ?? '') && Object.keys(r.decls).length > 0);
}

/** Local href/src that do not match a file exactly (case matters online). */
export function brokenLinks(files: Files, assets: string[]) {
  const all = new Set([...Object.keys(files), ...assets]);
  const out: string[] = [];
  for (const [name, text] of Object.entries(files)) {
    if (!name.endsWith('.html')) continue;
    for (const m of text.matchAll(/\b(?:href|src)\s*=\s*["']([^"'#]+)["']/gi)) {
      const ref = m[1].trim();
      if (/^(https?:|mailto:|tel:|data:|\/\/)/i.test(ref)) continue;
      if (!all.has(ref.replace(/^\.\//, ''))) out.push(ref);
    }
  }
  return out;
}

/** Turns the files into one page for the preview frame: linked CSS and JS are put inline. */
/**
 * The practice page never leaves the editor: "location.href = …", "location.assign(…)" and
 * "location.replace(…)" go to the harness instead (which shows where they would go, for example the
 * WhatsApp message). Same number of lines, so errors still point at the learner's line.
 */
export const keepInPage = (js: string) =>
  js
    .replace(/\b(?:window\.)?location(?:\.href)?\s*=(?!=)/g, 'window.__juaNav =')
    .replace(/\b(?:window\.)?location\.(?:assign|replace)\s*\(/g, 'window.__juaGo(');

export function buildPage(files: Files, assetUrl: (name: string) => string | null, harness: string) {
  let html = files['index.html'] ?? (files['script.js'] !== undefined ? '<!DOCTYPE html><html><head><title>Console</title></head><body><p style="font-family:sans-serif;color:#555">Your script runs here. Look at the console below.</p><script src="script.js"></script></body></html>' : '<html><body></body></html>');
  // <link href="style.css"> → <style> (only when the name matches exactly, like a real server).
  html = html.replace(/<link\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi, (tag, href) => (/stylesheet/i.test(tag) && files[href] !== undefined ? `${tag}<style data-file="${href}">\n${files[href]}\n</style>` : tag));
  html = html.replace(/<script\b([^>]*)src\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, a, src) => (files[src] !== undefined ? `<script data-file="${src}">\n${keepInPage(files[src])}\n<\/script>` : tag));
  html = html.replace(/\b(src|href)\s*=\s*["']([^"']+\.(?:jpe?g|png|webp|gif|svg))["']/gi, (tag, attr, ref) => {
    const url = assetUrl(ref);
    // The page shows the picture; checks still see the path the learner wrote (data-jua-src).
    return url ? `${attr}="${url}" data-jua-${attr.toLowerCase()}="${ref}"` : tag;
  });
  const head = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${typeof window === 'undefined' ? '' : window.location.origin} data:; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval'; font-src data:">${harness}`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (h) => `${h}${head}`) : `${head}${html}`;
}
