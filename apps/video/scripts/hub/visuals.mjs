// Chooses an animated visual for each scene from its "Image:" and "On screen:" lines,
// so script writers describe the picture in plain words and the video animates it.
// A scene can force a choice with an optional line, e.g. `Visual: mouse:double`.
import fs from 'node:fs';
import path from 'node:path';

const DIAGRAMS = {
  'parts-of-a-computer': 'parts',
  'keyboard-main-keys': 'keyboard',
  'home-row-hands': 'keyboard',
  'holding-the-mouse': 'mouse',
  'window-buttons': 'window',
};

function partsHighlight(text) {
  const t = text.toLowerCase();
  return ['monitor', 'system unit', 'keyboard', 'mouse'].filter((p) => t.includes(p));
}

export function resolveVisual(scene, index, total, lessonDir) {
  const img = scene.image || '';
  const low = `${img} ${scene.onScreen} ${scene.title}`.toLowerCase();

  if (scene.visual) {
    const [kind, param = ''] = scene.visual.split(':').map((s) => s.trim());
    return { kind, param };
  }
  if (index === 0) return { kind: 'title' };
  if (index === total - 1 && /your turn|practi[cs]e|game/.test(low)) {
    return { kind: 'practice', param: /typ/.test(low) ? 'typing' : /label|drag each/.test(low) ? 'label' : 'balloons' };
  }
  if (/^tip\b/i.test(scene.onScreen) || /^tip\b/i.test(scene.title)) {
    if (/lift/.test(low)) return { kind: 'mouse', param: 'lift', tip: true };
    return { kind: 'tip' };
  }

  // A named picture file: use the real image when it exists, else a code-drawn diagram.
  const file = img.match(/([a-z0-9-]+)\.(webp|png|jpe?g|svg)/i);
  if (file) {
    const base = file[1];
    for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
      const p = path.join(lessonDir, 'images', `${base}.${ext}`);
      if (fs.existsSync(p)) return { kind: 'image', src: p };
    }
    const diagram = DIAGRAMS[base];
    if (diagram === 'parts') return { kind: 'parts', highlight: partsHighlight(img) };
    if (diagram === 'mouse') return { kind: 'mouse', param: 'hold' };
    if (diagram) return { kind: diagram, param: img };
  }

  if (/mouse|pointer|arrow moves|click|drag/.test(low)) {
    if (/double/.test(low)) return { kind: 'mouse', param: 'double' };
    if (/right[- ]?(button|click)/.test(low)) return { kind: 'mouse', param: 'right' };
    if (/drag|dropped|basket/.test(low)) return { kind: 'mouse', param: 'drag' };
    if (/lift/.test(low)) return { kind: 'mouse', param: 'lift' };
    if (/left button|click/.test(low)) return { kind: 'mouse', param: 'click' };
    return { kind: 'mouse', param: 'point' };
  }
  if (/keyboard|keys?\b|space bar|enter|backspace|shift/.test(low)) return { kind: 'keyboard', param: img };
  if (/monitor|system unit/.test(low)) return { kind: 'parts', highlight: partsHighlight(low) };
  if (/→|->|\bthen\b/.test(scene.onScreen)) return { kind: 'steps' };
  return { kind: 'text' };
}
