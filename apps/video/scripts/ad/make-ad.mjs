// Builds one ad from the Ad studio (apps/web /admin/ads, table "ads"):
//   node scripts/ad/make-ad.mjs <ad id>          render, upload to lesson-videos/ads/<id>/, mark it ready
//   node scripts/ad/make-ad.mjs --test <file.json> render a local test ad into out/ad/ (no upload)
// Each scene's words are voiced by Deepgram (cached by voice + words), with the time of every
// word for the captions. Rendered in 9:16 and 16:9 (src/ad/JuaAd.jsx).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { getEnvVar } from '../env.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const webEnv = path.join(ROOT, '..', 'web', '.env.local');
const BUCKET = 'lesson-videos';
const FPS = 30;
const OVERLAP = 16;
const log = (...a) => console.log('[ad]', ...a);

const supa = () => ({
  url: (process.env.SUPABASE_URL ?? getEnvVar('NEXT_PUBLIC_SUPABASE_URL', webEnv)).trim().replace(/\/+$/, ''),
  key: getEnvVar('SUPABASE_SERVICE_ROLE_KEY', webEnv).trim(),
});
async function api(method, p, body, headers = {}) {
  const { url, key } = supa();
  const res = await fetch(`${url}${p}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, ...(body && !(body instanceof Buffer) ? { 'Content-Type': 'application/json', Prefer: 'return=minimal' } : {}), ...headers },
    body: body instanceof Buffer ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${p.split('?')[0]}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
const setAd = (id, row) => api('PATCH', `/rest/v1/ads?id=eq.${id}`, { ...row, updated_at: new Date().toISOString() });

/** Voice every scene and work out how long each one lasts. */
async function prepare(ad, pictureFor) {
  process.env.JUA_VIDEO_VOICE = ad.voice || 'aura-2-thalia-en';
  const { narrate } = await import('../hub/narrate.mjs');
  const { alignToScript } = await import('../hub/align.mjs');
  const apiKey = getEnvVar('DEEPGRAM_API_KEY', path.join(ROOT, '..', 'agent', '.env.local'));
  const audioDir = path.join(ROOT, 'public', 'hub-audio');
  const scenes = [];
  for (const [i, s] of ad.scenes.entries()) {
    const image = await pictureFor(s, i);
    const text = String(s.narration ?? '').trim();
    let audio = null, words = [], voiceSeconds = 0;
    if (text) {
      const n = await narrate(text, audioDir, apiKey);
      audio = `hub-audio/${n.file}`;
      words = alignToScript(n.words, text);
      voiceSeconds = n.duration;
    }
    // Long enough for the words plus a breath, never shorter than 3.4 s; plus the crossfade.
    const seconds = Math.max(3.4, voiceSeconds + 0.9);
    scenes.push({ image, headline: String(s.headline ?? '').trim() || null, motion: s.motion || 'auto', audio, words, voiceSeconds, frames: Math.round(seconds * FPS) + OVERLAP });
    log(`scene ${i + 1}: ${seconds.toFixed(1)} s${text ? '' : ' (no voice)'}`);
  }
  return scenes;
}

async function render(ad, scenes, outDir) {
  if (ad.music !== 'none' && !fs.existsSync(path.join(ROOT, 'public', 'hub-music', 'warm.wav'))) execFileSync('node', [path.join(ROOT, 'scripts', 'hub', 'make-music.mjs')], { stdio: 'inherit' });
  const props = { scenes, endLine: ad.end_line || 'Apply for Cohort 1', music: ad.music === 'none' ? null : 'hub-music/warm.wav' };
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
  fs.mkdirSync(outDir, { recursive: true });
  const files = {};
  for (const [id, name] of [['JuaAdVertical', 'vertical'], ['JuaAdWide', 'wide']]) {
    const composition = await selectComposition({ serveUrl, id, inputProps: props });
    const out = path.join(outDir, `${ad.id}-${name}.mp4`);
    log(`rendering ${name} (${(composition.durationInFrames / FPS).toFixed(1)} s)…`);
    await renderMedia({ serveUrl, composition, inputProps: props, codec: 'h264', crf: 18, outputLocation: out, audioBitrate: '192k', onProgress: ({ progress }) => process.stdout.write(`\r  ${Math.round(progress * 100)}%`) });
    process.stdout.write('\n');
    files[name] = out;
    if (name === 'vertical') {
      const poster = path.join(outDir, `${ad.id}-poster.jpg`);
      await renderStill({ serveUrl, composition, inputProps: props, frame: Math.min(Math.round(FPS * 1.8), composition.durationInFrames - 1), output: poster, imageFormat: 'jpeg', jpegQuality: 88 });
      files.poster = poster;
    }
  }
  return files;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--test') {
    // A local test ad: { id, scenes: [{ file, narration, headline, motion }], voice, music, end_line }
    const ad = JSON.parse(fs.readFileSync(args[1], 'utf8'));
    const dir = path.join(ROOT, 'public', 'ad', ad.id);
    fs.mkdirSync(dir, { recursive: true });
    const scenes = await prepare(ad, async (s, i) => {
      const name = `${i + 1}${path.extname(s.file)}`;
      fs.copyFileSync(s.file, path.join(dir, name));
      return `ad/${ad.id}/${name}`;
    });
    if (args[2] === '--props-only') {
      const out = path.join(ROOT, 'out', 'ad', `${ad.id}-props.json`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, JSON.stringify({ scenes, endLine: ad.end_line || 'Apply for Cohort 1', music: ad.music === 'none' ? null : 'hub-music/warm.wav' }));
      log('props:', out);
      return;
    }
    const files = await render(ad, scenes, path.join(ROOT, 'out', 'ad'));
    log('done:', files);
    return;
  }
  const id = args[0];
  if (!/^[0-9a-f-]{36}$/.test(id ?? '')) throw new Error('Give the ad id.');
  const [ad] = await api('GET', `/rest/v1/ads?select=*&id=eq.${id}`);
  if (!ad) throw new Error('Ad not found.');
  await setAd(id, { status: 'rendering', error: null });
  try {
    const { url } = supa();
    const dir = path.join(ROOT, 'public', 'ad', id);
    fs.mkdirSync(dir, { recursive: true });
    const scenes = await prepare(ad, async (s, i) => {
      if (!s.image) throw new Error(`Scene ${i + 1} has no picture.`);
      const res = await fetch(`${url}/storage/v1/object/public/${BUCKET}/${s.image}`);
      if (!res.ok) throw new Error(`Scene ${i + 1}: the picture could not be downloaded (${res.status}).`);
      const name = `${i + 1}.jpg`;
      fs.writeFileSync(path.join(dir, name), Buffer.from(await res.arrayBuffer()));
      return `ad/${id}/${name}`;
    });
    const files = await render(ad, scenes, path.join(ROOT, 'out', 'ad'));
    const up = async (file, name, type) => {
      await api('POST', `/storage/v1/object/${BUCKET}/ads/${id}/${name}`, fs.readFileSync(file), { 'Content-Type': type, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' });
      return `${url}/storage/v1/object/public/${BUCKET}/ads/${id}/${name}?v=${Date.now()}`;
    };
    const output = { vertical: await up(files.vertical, 'vertical.mp4', 'video/mp4'), wide: await up(files.wide, 'wide.mp4', 'video/mp4'), poster: await up(files.poster, 'poster.jpg', 'image/jpeg') };
    await setAd(id, { status: 'ready', output, rendered_at: new Date().toISOString() });
    log('ready:', output.vertical);
  } catch (e) {
    await setAd(id, { status: 'failed', error: String(e.message ?? e).slice(0, 500) }).catch(() => undefined);
    throw e;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
