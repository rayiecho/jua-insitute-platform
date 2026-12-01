// Captions: the script's exact words with the timings speech recognition measured, and the
// spellings the voice should say (names it would otherwise mispronounce).

/** Caption words come from the script (exact spelling of names), timings from speech recognition. */
export function alignToScript(heard, script) {
  const want = script.split(/\s+/).filter(Boolean);
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
  const n = heard.length, m = want.length;
  // Word-level edit distance, then walk back to pair each script word with a heard word's time.
  const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (norm(heard[i - 1].w) === norm(want[j - 1]) ? 0 : 1));
  const out = new Array(m);
  let i = n, j = m;
  while (j > 0) {
    if (i > 0 && D[i][j] === D[i - 1][j - 1] + (norm(heard[i - 1].w) === norm(want[j - 1]) ? 0 : 1)) {
      out[j - 1] = { w: want[j - 1], s: heard[i - 1].s, e: heard[i - 1].e };
      i--; j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) i--;
    else {
      const ref = heard[Math.max(0, i - 1)] ?? { s: 0, e: 0.3 };
      out[j - 1] = { w: want[j - 1], s: ref.e, e: ref.e + 0.2 };
      j--;
    }
  }
  return out;
}

/** Text for the voice only: say names the way they sound. Captions keep the real spelling. */
export function spoken(text) {
  return text.replace(/\bJua\b/g, 'Joo-ah').replace(/Ayiecho/g, 'Ah-yeh-cho');
}
