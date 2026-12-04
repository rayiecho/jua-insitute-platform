import type { Files } from '@/components/lesson/try/web/checks';

/**
 * Plain-English problems in a learner's HTML, with the line and column, for the editor's
 * PROBLEMS list and the wavy underlines. The browser forgives these mistakes, so learners
 * rarely see them otherwise. Rules match the lesson checks (lesson/try/web/checks.ts): every
 * tag that opens must close.
 */
export type Problem = { line: number; col: number; endLine: number; endCol: number; message: string; severity: 'error' | 'warning' };

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

export function htmlProblems(html: string, files: Files, assets: string[] = []): Problem[] {
  // Blank out comments and the insides of <script> and <style>, keeping every position.
  const blank = (m: string) => m.replace(/[^\n]/g, ' ');
  const src = html
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi, (_, a, b, c) => a + blank(b) + c)
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, a, b, c) => a + blank(b) + c);
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  const at = (i: number) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= i) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: i - starts[lo] + 1 };
  };
  const out: Problem[] = [];
  const add = (from: number, to: number, message: string, severity: Problem['severity'] = 'error') => {
    const a = at(from);
    const b = at(to);
    out.push({ line: a.line, col: a.col, endLine: b.line, endCol: b.col, message, severity });
  };

  const stack: { name: string; from: number; to: number }[] = [];
  for (const m of src.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b([^<>]*?)(\/?)>/g)) {
    const from = m.index;
    const to = from + m[0].length;
    const name = m[2].toLowerCase();
    if (m[1]) {
      if (VOID.has(name)) {
        add(from, to, `<${name}> never needs a closing tag. Delete </${name}>.`, 'warning');
        continue;
      }
      const depth = stack.map((t) => t.name).lastIndexOf(name);
      if (depth === -1) {
        const top = stack.at(-1);
        add(from, to, top ? `</${name}> does not match an open tag. The tag still open here is <${top.name}> from line ${at(top.from).line}.` : `There is a </${name}> here, but no <${name}> was opened before it.`);
        continue;
      }
      // Anything opened after the matching tag was never closed.
      for (const t of stack.splice(depth).slice(1).reverse()) add(t.from, t.to, `<${t.name}> is not closed. Add </${t.name}> before the </${name}> on line ${at(from).line}.`);
      continue;
    }
    if (VOID.has(name) || m[4] === '/') {
      if (name === 'img' && !/\balt\s*=/i.test(m[3])) add(from, to, 'Add alt="…" to say what this picture shows, for people who cannot see it.', 'warning');
      if (name === 'link' && /stylesheet/i.test(m[3])) missing(m[3], 'href', from, to);
      continue;
    }
    if (name === 'script') missing(m[3], 'src', from, to);
    stack.push({ name, from, to });
  }
  for (const t of stack) add(t.from, t.to, `<${t.name}> is never closed. Add </${t.name}> where it should end.`);
  return out;

  function missing(attrs: string, attr: string, from: number, to: number) {
    const ref = new RegExp(`\\b${attr}\\s*=\\s*["']([^"']+)["']`, 'i').exec(attrs)?.[1];
    if (!ref || /^(https?:)?\/\//.test(ref) || files[ref] !== undefined || assets.includes(ref.replace(/^\.\//, ''))) return;
    const same = Object.keys(files).find((n) => n.toLowerCase() === ref.toLowerCase());
    add(from, to, same ? `There is no file called ${ref}. Did you mean ${same}? Capital letters matter.` : `There is no file called ${ref}. Your files are: ${Object.keys(files).join(', ')}.`, 'warning');
  }
}
