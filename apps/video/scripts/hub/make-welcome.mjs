// Builds a course welcome video (the lesson after the starting test) from its video-script.md, in
// the style of the Jua intro video: warm narrator, captions, and pictures timed to the words.
// Called by make-video.mjs for lessons whose front matter says `video: welcome`, so the admin
// "Generate" button and the GitHub workflow build it like any other lesson video.
//
// Script format, per scene:
//   ## Scene 3: Your path
//   Kind: open | cards | path | share | cta | live
//   Headline: Your six weeks
//   On screen: "…"                       (open: the tagline; share: the message; cta: the button)
//   Cards: keyboard | Type and save | type; globe | Find it online | internet
//   Weeks: computer | Week 1 | Meet the computer | one; …
//   Narration: …
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { getEnvVar } from '../env.mjs';
import { narrate } from './narrate.mjs';
import { alignToScript, spoken } from './align.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FPS = 30;
const LEAD = 0.35;
const TAIL = 0.9;

const cue = (word) => ({ source: `\\b${word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, flags: 'i' });

export function parseWelcome(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const body = raw.replace(/^---\n[\s\S]*?\n---\n/, '');
  return body
    .split(/^## /m)
    .slice(1)
    .map((chunk) => {
      const [head, ...rest] = chunk.split('\n');
      const field = (name) => rest.find((l) => l.startsWith(`${name}:`))?.slice(name.length + 1).trim() ?? '';
      const title = head.replace(/^Scene\s+\d+:\s*/i, '').trim();
      const list = (s) => s.split(';').map((x) => x.split('|').map((p) => p.trim())).filter((x) => x.length > 1);
      return {
        chapter: title,
        kind: field('Kind') || 'cards',
        headline: field('Headline') || title,
        onScreen: field('On screen').replace(/^"(.*)"$/, '$1'),
        items: list(field('Cards')).map(([icon, label, c]) => [icon, label, cue(c ?? label.split(' ')[0])]),
        weeks: list(field('Weeks')).map(([icon, wk, label, c]) => [icon, wk, label, cue(c ?? wk)]),
        narration: field('Narration'),
      };
    });
}

export async function makeWelcome(dir, id, { outDir, log = console.log } = {}) {
  const raw = parseWelcome(path.join(dir, 'video-script.md'));
  if (!raw.length) throw new Error(`No scenes in ${dir}/video-script.md`);
  const key = getEnvVar('DEEPGRAM_API_KEY', path.join(ROOT, '..', 'agent', '.env.local'));
  const scenes = [];
  for (const [i, s] of raw.entries()) {
    log(`  voice ${i + 1}/${raw.length}: ${s.chapter}`);
    const n = await narrate(spoken(s.narration), path.join(ROOT, 'public', 'hub-audio'), key);
    scenes.push({
      id: `s${i + 1}`,
      chapter: s.chapter,
      headline: s.headline,
      kind: s.kind,
      // The course name on the opening and closing scenes.
      title: s.kind === 'open' || s.kind === 'cta' ? s.headline : undefined,
      onScreen: s.onScreen,
      items: s.items,
      weeks: s.weeks,
      audio: `hub-audio/${n.file}`,
      words: alignToScript(n.words, s.narration),
      durationInFrames: Math.ceil((LEAD + n.duration + TAIL) * FPS),
    });
  }
  if (!fs.existsSync(path.join(ROOT, 'public', 'hub-music', 'warm.wav'))) await import('./make-music.mjs');

  const props = { scenes };
  log('Bundling…');
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
  const composition = await selectComposition({ serveUrl, id: 'JuaIntro', inputProps: props });
  fs.mkdirSync(outDir, { recursive: true });
  const mp4 = path.join(outDir, `${id}.mp4`);
  log(`Rendering ${Math.round(composition.durationInFrames / FPS)} s of video…`);
  let last = -1;
  await renderMedia({
    serveUrl,
    composition,
    inputProps: props,
    codec: 'h264',
    crf: 26,
    x264Preset: 'veryfast',
    audioBitrate: '96k',
    outputLocation: mp4,
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 10) * 10;
      if (p !== last) log(`  ${(last = p)}%`);
    },
  });
  const jpg = path.join(outDir, `${id}.jpg`);
  await renderStill({ serveUrl, composition, inputProps: props, frame: Math.round(2.6 * FPS), output: jpg, imageFormat: 'jpeg', jpegQuality: 82 });

  const { captionLines } = await import('../../src/hub/captions.mjs');
  const vt = (s) => new Date(s * 1000).toISOString().slice(11, 23);
  let t0 = 0;
  const cues = [];
  for (const s of scenes) {
    for (const line of captionLines(s.words)) cues.push(`${vt(t0 + LEAD + line[0].s)} --> ${vt(t0 + LEAD + line.at(-1).e + 0.3)}\n${line.map((w) => w.w).join(' ')}`);
    t0 += s.durationInFrames / FPS;
  }
  const vtt = path.join(outDir, `${id}.vtt`);
  fs.writeFileSync(vtt, `WEBVTT\n\n${cues.join('\n\n')}\n`);
  log(`Done: ${mp4} (${(fs.statSync(mp4).size / 1048576).toFixed(1)} MB, ${Math.round(t0)} s)`);
  return { id, mp4, vtt, jpg, seconds: t0 };
}
