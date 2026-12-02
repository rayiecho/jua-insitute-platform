import type { GlossaryEntry } from '@/lib/learn/blocks';

type HastNode = { type: string; value?: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[] };

/** "app (program)" is matched as "app" and "program". */
function terms(glossary: GlossaryEntry[]) {
  const out: { word: string; sw: string }[] = [];
  for (const g of glossary) {
    const m = g.en.match(/^(.*?)\s*\((.*)\)\s*$/);
    for (const w of m ? [m[1], m[2]] : [g.en]) if (w.trim()) out.push({ word: w.trim(), sw: g.rw ? `${g.rw} · ${g.sw}` : g.sw });
  }
  return out.sort((a, b) => b.word.length - a.word.length);
}

/**
 * Rehype plugin: wraps the first use of each glossary word in a block in <abbr data-sw>,
 * which the lesson renders as a tap-to-translate word. Code and links are left alone.
 */
export function rehypeGlossary(glossary: GlossaryEntry[]) {
  const list = terms(glossary);
  if (!list.length) return () => () => {};
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b(${list.map((t) => esc(t.word)).join('|')})\\b`, 'i');
  return () => (tree: HastNode) => {
    const used = new Set<string>();
    const walk = (node: HastNode) => {
      if (!node.children || ['code', 'a', 'abbr', 'pre'].includes(node.tagName ?? '')) return;
      const next: HastNode[] = [];
      for (const child of node.children) {
        if (child.type !== 'text' || !child.value) {
          walk(child);
          next.push(child);
          continue;
        }
        let rest = child.value;
        for (;;) {
          const m = rest.match(re);
          const entry = m && list.find((t) => t.word.toLowerCase() === m[1].toLowerCase());
          if (!m || m.index === undefined || !entry || used.has(entry.word.toLowerCase())) break;
          used.add(entry.word.toLowerCase());
          if (m.index > 0) next.push({ type: 'text', value: rest.slice(0, m.index) });
          next.push({ type: 'element', tagName: 'abbr', properties: { dataSw: entry.sw }, children: [{ type: 'text', value: m[1] }] });
          rest = rest.slice(m.index + m[1].length);
        }
        if (rest) next.push({ type: 'text', value: rest });
      }
      node.children = next;
    };
    walk(tree);
  };
}
