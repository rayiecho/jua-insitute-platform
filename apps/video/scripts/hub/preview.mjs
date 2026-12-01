// Quick look at a lesson's scenes without narrating: renders one still per scene (at about 70%
// of the scene), with word timings estimated from the script. For checking the pictures only.
// Usage: node scripts/hub/preview.mjs <lesson folder or id> [more…] [--out dir] [--at 0.7]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { parseVideoScript } from './parse-script.mjs';
import { resolveVisual, carryWorkspace } from './visuals.mjs';
import { findLessonDir, lessonPracticeData } from './make-video.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FPS = 30;
const args = process.argv.slice(2);
const take = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args.splice(i, 2)[1] : def;
};
const outDir = take('--out', path.join(ROOT, 'out', 'preview'));
const atFrac = Number(take('--at', '0.7'));
fs.mkdirSync(outDir, { recursive: true });

const audio = fs.readdirSync(path.join(ROOT, 'public', 'hub-audio')).find((f) => f.endsWith('.mp3'));
// Pictures must be in public/ before bundling.
for (const arg of args) {
  const imgs = path.join(findLessonDir(arg), 'images');
  if (!fs.existsSync(imgs)) continue;
  fs.mkdirSync(path.join(ROOT, 'public', 'hub-assets', 'preview'), { recursive: true });
  for (const f of fs.readdirSync(imgs)) fs.copyFileSync(path.join(imgs, f), path.join(ROOT, 'public', 'hub-assets', 'preview', f));
}
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });

for (const arg of args) {
  const dir = findLessonDir(arg);
  const { scenes: raw } = parseVideoScript(path.join(dir, 'video-script.md'));
  const scenes = raw.map((s, i) => {
    const words = s.narration.split(/\s+/).map((w, k) => ({ w, s: k * 0.36, e: k * 0.36 + 0.3 }));
    const dur = words.length * 0.36 + 1.2;
    return { title: s.title, onScreen: s.onScreen, narration: s.narration, audio: `hub-audio/${audio}`, words, visual: resolveVisual(s, i, raw.length, dir, lessonPracticeData(dir)), durationInFrames: Math.ceil(dur * FPS) };
  });
  for (const sc of scenes) {
    if (!sc.visual.src) continue;
    sc.visual = { ...sc.visual, src: `hub-assets/preview/${path.basename(sc.visual.src)}` };
  }
  carryWorkspace(scenes.map((sc) => sc.visual));
  const props = { scenes, lessonTitle: path.basename(dir), lessonLabel: 'Preview', courseLabel: 'IT Fundamentals', music: null };
  const composition = await selectComposition({ serveUrl, id: 'HubLesson', inputProps: props });
  let from = 0;
  for (const [i, sc] of scenes.entries()) {
    const frame = from + Math.round(sc.durationInFrames * atFrac);
    from += sc.durationInFrames;
    if (i === 0 && !sc.visual.src) continue;
    const file = path.join(outDir, `${path.basename(dir).slice(0, 9)}-s${i + 1}-${sc.visual.kind}${sc.visual.param ? `-${String(sc.visual.param).replace(/[^a-z0-9-]+/gi, '_').slice(0, 20)}` : ''}.jpg`);
    await renderStill({ serveUrl, composition, inputProps: props, frame, output: file, imageFormat: 'jpeg', jpegQuality: 70, scale: 0.5 });
    console.log(path.basename(file));
  }
}
