// Builds the Jua intro video: narrates each chapter (Deepgram, warm female voice), renders
// JuaIntro, uploads mp4/vtt/jpg to Supabase storage (lesson-videos/site/), and writes the
// chapter list the About page uses. Usage: node scripts/intro/make-intro.mjs [--no-upload]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { getEnvVar } from '../env.mjs';
import { narrate } from '../hub/narrate.mjs';
import { alignToScript, spoken } from '../hub/align.mjs';
import { INTRO } from './intro-script.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WEB = path.join(ROOT, '..', 'web');
const FPS = 30, LEAD = 0.35, TAIL = 0.9;
const upload = !process.argv.includes('--no-upload');

const key = getEnvVar('DEEPGRAM_API_KEY', path.join(ROOT, '..', 'agent', '.env.local'));
const scenes = [];
for (const s of INTRO) {
  console.log(`voice: ${s.chapter}`);
  // Spell names the way they sound, for the voice only (captions keep the real spelling).
  const say = spoken(s.narration);
  const n = await narrate(say, path.join(ROOT, 'public', 'hub-audio'), key);
  scenes.push({
    id: s.id,
    chapter: s.chapter,
    headline: s.headline,
    kind: s.kind,
    items: s.items?.map(([icon, label, re]) => [icon, label, { source: re.source, flags: re.flags }]),
    weeks: s.weeks?.map(([icon, wk, label, re]) => [icon, wk, label, { source: re.source, flags: re.flags }]),
    next: s.next,
    audio: `hub-audio/${n.file}`,
    words: alignToScript(n.words, s.narration),
    durationInFrames: Math.ceil((LEAD + n.duration + TAIL) * FPS),
  });
}
if (!fs.existsSync(path.join(ROOT, 'public', 'hub-music', 'warm.wav'))) await import('../hub/make-music.mjs');

const props = { scenes };
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
const composition = await selectComposition({ serveUrl, id: 'JuaIntro', inputProps: props });
const out = path.join(ROOT, 'out', 'intro');
fs.mkdirSync(out, { recursive: true });
const mp4 = path.join(out, 'jua-intro.mp4');
console.log(`Rendering ${Math.round(composition.durationInFrames / FPS)} s…`);
let last = -1;
await renderMedia({
  serveUrl, composition, inputProps: props, codec: 'h264', crf: 23, x264Preset: 'medium', audioBitrate: '128k', outputLocation: mp4,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10) * 10; if (p !== last) console.log(`  ${(last = p)}%`); },
});
const jpg = path.join(out, 'jua-intro.jpg');
await renderStill({ serveUrl, composition, inputProps: props, frame: Math.round(2.6 * FPS), output: jpg, imageFormat: 'jpeg', jpegQuality: 82 });

// Captions and chapters.
const { captionLines } = await import('../../src/hub/captions.mjs');
const vt = (s) => new Date(s * 1000).toISOString().slice(11, 23);
let t0 = 0;
const cues = [];
const chapters = [];
for (const s of scenes) {
  chapters.push({ title: s.chapter, start: Math.round(t0 * 10) / 10 });
  for (const line of captionLines(s.words)) cues.push(`${vt(t0 + LEAD + line[0].s)} --> ${vt(t0 + LEAD + line.at(-1).e + 0.3)}\n${line.map((w) => w.w).join(' ')}`);
  t0 += s.durationInFrames / FPS;
}
const vtt = path.join(out, 'jua-intro.vtt');
fs.writeFileSync(vtt, `WEBVTT\n\n${cues.join('\n\n')}\n`);
console.log(`Done: ${(fs.statSync(mp4).size / 1048576).toFixed(1)} MB, ${Math.round(t0)} s`);

let base = null;
if (upload) {
  const URL_ = getEnvVar('NEXT_PUBLIC_SUPABASE_URL', path.join(WEB, '.env.local')).trim().replace(/\/+$/, '');
  const KEY = getEnvVar('SUPABASE_SERVICE_ROLE_KEY', path.join(WEB, '.env.local')).trim();
  const v = Date.now();
  for (const [file, type] of [[mp4, 'video/mp4'], [vtt, 'text/vtt'], [jpg, 'image/jpeg']]) {
    const name = `site/${path.basename(file)}`;
    const res = await fetch(`${URL_}/storage/v1/object/lesson-videos/${name}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, apikey: KEY, 'Content-Type': type, 'x-upsert': 'true', 'cache-control': 'max-age=3600' },
      body: fs.readFileSync(file),
    });
    if (!res.ok) throw new Error(`Upload ${name} failed: ${res.status} ${await res.text()}`);
    console.log(`uploaded ${name}`);
  }
  base = `${URL_}/storage/v1/object/public/lesson-videos/site`;
  fs.writeFileSync(
    path.join(WEB, 'src', 'content', 'intro-video.json'),
    `${JSON.stringify({ video: `${base}/jua-intro.mp4?v=${v}`, captions: `${base}/jua-intro.vtt?v=${v}`, poster: `${base}/jua-intro.jpg?v=${v}`, seconds: Math.round(t0 + 2), chapters }, null, 2)}\n`,
  );
  console.log('wrote apps/web/src/content/intro-video.json');
}
