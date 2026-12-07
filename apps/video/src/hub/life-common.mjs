// Shorthands for writing scene specs (see lifescenes.mjs). A step is an HTML string, or
// [/spoken word/, html] to start when the narrator says that word.
const steps = (list, wrap = (h) => h) => list.map((s) => (typeof s === 'string' ? { html: wrap(s) } : { on: s[0], html: wrap(s[1]) }));
/** Centre a board's content in the frame (the frame's HTML otherwise starts at the top). */
const centre = (height) => (h) => `<div style="height:${height}px;display:flex;flex-direction:column;justify-content:center;overflow:hidden">${h}</div>`;
/** Scenes shown inside a phone. */
export const ph = (...list) => ({ k: 'view', dev: 'phone', steps: steps(list) });
/** Scenes on a plain board. */
export const pl = (...list) => ({ k: 'view', dev: 'plain', steps: steps(list, centre(400)) });
/** Idea cards: [icon, label, /word/]. */
export const cards = (items, o = {}) => ({ k: 'cards', items, small: items.length > 4, ...o });
/** A wrong way (left) and a right way (right): [label, html]. */
export const cmp = (bad, good, dev = 'plain') => {
  const w = dev === 'plain' ? centre(330) : (h) => h;
  return { k: 'cmp', dev, bad: { label: bad[0], html: w(bad[1]) }, good: { label: good[0], html: w(good[1]) } };
};
/** Things joined by arrows: nodes [icon, label], edges [label]. */
export const flow = (nodes, edges, o = {}) => ({ k: 'flow', nodes, edges, ...o });
