/** Groups narration words into short caption lines (at most 7 words, broken at sentence ends). */
export function captionLines(words) {
  const lines = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 7 || /[.!?]$/.test(w.w) || (cur.length >= 4 && /,$/.test(w.w))) {
      lines.push(cur);
      cur = [];
    }
  }
  if (cur.length) lines.push(cur);
  return lines;
}
