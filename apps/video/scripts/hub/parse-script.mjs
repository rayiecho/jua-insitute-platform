// Reads a lesson's video-script.md (format: docs/LESSON_CONTENT_SPEC.md section 6)
// into { meta, scenes: [{ n, title, onScreen, image, narration }] }.
import fs from 'node:fs';

export function parseVideoScript(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = {};
  if (fm) {
    for (const line of fm[1].split('\n')) {
      const m = line.match(/^([a-z_]+):\s*(.*)$/i);
      if (m) meta[m[1]] = m[2].trim();
    }
  }
  const body = fm ? raw.slice(fm[0].length) : raw;
  const scenes = [];
  for (const chunk of body.split(/^## /m).slice(1)) {
    const [head, ...rest] = chunk.split('\n');
    const hm = head.match(/^Scene\s+(\d+):\s*(.*)$/i);
    if (!hm) continue;
    const field = (name) => {
      const m = rest.join('\n').match(new RegExp(`^${name}:\\s*([\\s\\S]*?)(?=\\n[A-Z][A-Za-z ]+:|$)`, 'm'));
      return m ? m[1].trim() : '';
    };
    const unquote = (s) => s.replace(/^"(.*)"$/s, '$1').replace(/^"([^"]*)"\s*\+.*$/s, '$1').replace(/\\"/g, '"');
    scenes.push({
      n: Number(hm[1]),
      title: hm[2].trim(),
      onScreen: unquote(field('On screen')),
      image: field('Image'),
      narration: field('Narration'),
      visual: field('Visual'), // optional explicit override, e.g. "mouse:double"
    });
  }
  if (!scenes.length) throw new Error(`No "## Scene N:" sections found in ${file}`);
  for (const s of scenes) if (!s.narration) throw new Error(`Scene ${s.n} in ${file} has no Narration`);
  return { meta, scenes };
}
