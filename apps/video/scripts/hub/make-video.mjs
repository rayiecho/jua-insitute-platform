// Builds one hub lesson video from its video-script.md:
//   node scripts/hub/make-video.mjs <lesson folder or lesson id> [--out <dir>]
// Narration (Deepgram) is cached per scene, so a re-run after a script edit only
// re-voices the scenes that changed. Writes <id>.mp4, <id>.vtt and <id>.jpg.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { getEnvVar } from '../env.mjs';
import { parseVideoScript } from './parse-script.mjs';
import { resolveVisual, carryWorkspace } from './visuals.mjs';
import { narrate } from './narrate.mjs';
import { alignToScript, spoken } from './align.mjs';
import YAML from 'yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPO = path.resolve(ROOT, '..', '..');
const CONTENT = path.join(REPO, 'content', 'courses');
const FPS = 30;
const LEAD = 0.35;
const TAIL = 0.7;

function frontmatter(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  const out = {};
  for (const line of (m?.[1] ?? '').split('\n')) {
    const kv = line.match(/^([a-z_]+):\s*(.+)$/i);
    if (kv) out[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return out;
}

export function findLessonDir(arg) {
  if (fs.existsSync(path.join(arg, 'video-script.md'))) return path.resolve(arg);
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        const hit = walk(p);
        if (hit) return hit;
      } else if (e.name === 'lesson.md' && frontmatter(p).id === arg) return dir;
    }
    return null;
  };
  const hit = walk(CONTENT);
  if (!hit) throw new Error(`No lesson folder or lesson id "${arg}" found under content/courses`);
  return hit;
}

const vttTime = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`;
};

/** The lesson's first practice block (type, mode, start data), so Workspace scenes show the same data. */
export function lessonPracticeData(dir) {
  try {
    const md = fs.readFileSync(path.join(dir, 'lesson.md'), 'utf8').replace(/\r\n/g, '\n');
    const m = md.match(/:::try\n([\s\S]*?)\n:::/);
    if (!m) return null;
    const b = YAML.parse(m[1]);
    return { sim: b.type, mode: b.mode, start: b.start ?? {}, steps: b.steps };
  } catch {
    return null;
  }
}
const COURSE_LABEL = { 'it-fundamentals': 'IT Fundamentals', 'google-workspace': 'Google Workspace' };
/** The course name shown in a video: course.yml's course.title, else the known names. */
function courseLabel(dir) {
  const folder = path.resolve(dir, '..', '..');
  try {
    const cfg = YAML.parse(fs.readFileSync(path.join(folder, 'course.yml'), 'utf8'));
    if (cfg?.course?.title) return cfg.course.title;
  } catch {
    // no course.yml
  }
  return COURSE_LABEL[path.basename(folder)] ?? 'Jua Institute';
}

export async function makeVideo(arg, { outDir = path.join(ROOT, 'out', 'hub'), log = console.log } = {}) {
  const dir = findLessonDir(arg);
  const lesson = frontmatter(path.join(dir, 'lesson.md'));
  const id = lesson.id ?? path.basename(dir);
  // A course welcome (after the starting test) is made in the style of the Jua intro video.
  if (lesson.video === 'welcome') {
    log(`Welcome video ${id}: ${lesson.title}`);
    const { makeWelcome } = await import('./make-welcome.mjs');
    return makeWelcome(dir, id, { outDir, log });
  }
  const { scenes: raw } = parseVideoScript(path.join(dir, 'video-script.md'));
  log(`Lesson ${id}: ${lesson.title} (${raw.length} scenes)`);

  const key = getEnvVar('DEEPGRAM_API_KEY', path.join(ROOT, '..', 'agent', '.env.local'));
  const audioDir = path.join(ROOT, 'public', 'hub-audio');
  const assetDir = path.join(ROOT, 'public', 'hub-assets', id);
  fs.mkdirSync(assetDir, { recursive: true });

  const practice = lessonPracticeData(dir);
  const scenes = [];
  for (const [i, s] of raw.entries()) {
    log(`  voice ${i + 1}/${raw.length}: ${s.title}`);
    const n = await narrate(spoken(s.narration), audioDir, key);
    let visual = resolveVisual(s, i, raw.length, dir, practice);
    if (visual.src && (visual.kind === 'image' || visual.kind === 'title')) {
      const name = path.basename(visual.src);
      fs.copyFileSync(visual.src, path.join(assetDir, name));
      visual = { ...visual, src: `hub-assets/${id}/${name}` };
    }
    scenes.push({
      title: s.title,
      onScreen: s.onScreen,
      narration: s.narration,
      audio: `hub-audio/${n.file}`,
      words: alignToScript(n.words, s.narration),
      visual,
      durationInFrames: Math.ceil((LEAD + n.duration + TAIL) * FPS),
    });
  }

  carryWorkspace(scenes.map((sc) => sc.visual));
  const props = {
    scenes,
    lessonTitle: String(lesson.title).replace(/^["'](.*)["']$/, '$1'),
    lessonLabel: lesson.week ? `Week ${lesson.week} · Lesson ${lesson.order}` : 'Lesson',
    courseLabel: courseLabel(dir),
  };

  if (!fs.existsSync(path.join(ROOT, 'public', 'hub-music', 'warm.wav'))) {
    log('Making the background music…');
    await import('./make-music.mjs');
  }

  log('Bundling…');
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
  const composition = await selectComposition({ serveUrl, id: 'HubLesson', inputProps: props });
  fs.mkdirSync(outDir, { recursive: true });
  const mp4 = path.join(outDir, `${id}.mp4`);
  log(`Rendering ${Math.round(composition.durationInFrames / FPS)} s of video…`);
  let last = -1;
  const render = (concurrency) =>
    renderMedia({
      serveUrl,
      composition,
      inputProps: props,
      codec: 'h264',
      crf: 28,
      x264Preset: 'veryfast',
      audioBitrate: '96k',
      outputLocation: mp4,
      ...(concurrency ? { concurrency } : {}),
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 10) * 10;
        if (pct !== last) log(`  ${(last = pct)}%`);
      },
    });
  try {
    await render();
  } catch (e) {
    // The headless browser sometimes dies under memory pressure ("Target closed"): try once more, gently.
    log(`  render failed (${e.message.split('\n')[0]}); retrying with one browser tab…`);
    last = -1;
    await render(1);
  }

  // Poster: the first content scene, once its picture has animated in.
  const posterFrame = scenes[0].durationInFrames + Math.round(2.5 * FPS);
  const jpg = path.join(outDir, `${id}.jpg`);
  await renderStill({ serveUrl, composition, inputProps: props, frame: Math.min(posterFrame, composition.durationInFrames - 1), output: jpg, imageFormat: 'jpeg', jpegQuality: 80 });

  // Captions file, same lines as the burned-in captions.
  const { captionLines } = await import('../../src/hub/captions.mjs');
  let t0 = 0;
  const cues = [];
  for (const s of scenes) {
    for (const line of captionLines(s.words)) {
      cues.push(`${vttTime(t0 + LEAD + line[0].s)} --> ${vttTime(t0 + LEAD + line.at(-1).e + 0.3)}\n${line.map((w) => w.w).join(' ')}`);
    }
    t0 += s.durationInFrames / FPS;
  }
  const vtt = path.join(outDir, `${id}.vtt`);
  fs.writeFileSync(vtt, `WEBVTT\n\n${cues.join('\n\n')}\n`);

  const mb = (fs.statSync(mp4).size / 1048576).toFixed(1);
  log(`Done: ${mp4} (${mb} MB)`);
  return { id, mp4, vtt, jpg, seconds: composition.durationInFrames / FPS };
}

if (process.argv[1] && path.basename(process.argv[1]) === 'make-video.mjs') {
  const args = process.argv.slice(2);
  const oi = args.indexOf('--out');
  const outDir = oi >= 0 ? args.splice(oi, 2)[1] : undefined;
  if (!args.length) {
    console.error('Usage: node scripts/hub/make-video.mjs <lesson folder or id> [--out dir]');
    process.exit(1);
  }
  for (const a of args) {
    await makeVideo(a, { outDir }).catch((e) => {
      console.error(`FAILED ${a}:`, e.message);
      process.exitCode = 1;
    });
  }
}
