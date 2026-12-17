// Compares the moving-picture models on one 7-second test ad (see apps/web/src/lib/adVideoModels.ts).
// Test ad, 7 s, 9:16: village → expensive town training centre → back home where Jua is.
// Each scene starts from the last frame of the one before, so the woman stays the same.
//   node adtest.mjs draft|final
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

//   node adtest.mjs draft|final [pruna/p-video|lightricks/ltx-2-5-fast|alibaba/wan-2.7-i2v] [hd]
const MODE = process.argv[2] === 'final' ? 'final' : 'draft';
const MODEL = process.argv[3] ?? 'pruna/p-video';
const HD = process.argv[4] === 'hd';
const TAG = `${MODE}-${MODEL.split('/')[1]}${HD ? '-1080p' : ''}`;
const FF = 'C:/Users/HP/Documents/ai-tutor-platform/apps/video/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
const KEY = fs.readFileSync('C:/Users/HP/Documents/ai-tutor-platform/apps/web/.env.local', 'utf8').match(/^JUA_INTERNAL_KEY=(.*)$/m)[1].trim();
const OUT = `C:/Users/HP/Downloads/Jua ad test (moving)/${TAG}`;
fs.mkdirSync(OUT, { recursive: true });

const LOOK = 'Warm stylised animated illustration, soft gold, burnt amber and charcoal colours, gentle light, smooth natural motion, rural Kenya, no text, no letters, no logos.';
const WOMAN = 'a young Kenyan woman of about 20, dark skin, short natural hair wrapped in a gold headscarf, amber dress, carrying a small cloth bag';
const SCENES = [
  { s: 3, prompt: `${WOMAN} walks away from her small village of mud-and-iron-roof homes along a red dirt road, and the road leads into a busy market town with traffic and tall buildings. The camera follows her from behind, then she looks up at the town. ${LOOK}` },
  { s: 2, prompt: `The same woman stops in front of a shiny glass training college building in town, students in smart clothes walking in. She looks at the few coins in her open palm, her smile fades, she shakes her head gently and turns around to walk back home. ${LOOK}` },
  { s: 2, prompt: `The same woman back in her village under a big shady tree, where a friendly Jua tutor shows a group of young villagers a laptop; she joins them, sits down and smiles with relief and hope, warm golden sunset light. ${LOOK}` },
];

async function clip(i, sc, image) {
  const body = { prompt: sc.prompt, path: `ad-test/${TAG}-scene-${i + 1}.mp4`, seconds: sc.s, model: MODEL, vertical: true, hd: HD, draft: MODE === 'draft', seed: 2027 + i, ...(image ? { image } : {}) };
  for (let t = 0; t < 4; t++) {
    try {
      const res = await fetch('https://juainstitute.tech/api/internal/video', { method: 'POST', headers: { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const r = await res.json();
      if (r.error) throw Object.assign(new Error(r.error), { final: /budget|Forbidden|credit|balance|billing|unauthor/i.test(r.error) });
      const file = path.join(OUT, `scene-${i + 1}.mp4`);
      const v = await fetch(r.url.split('?')[0]);
      fs.writeFileSync(file, Buffer.from(await v.arrayBuffer()));
      console.log(`scene ${i + 1}: ${sc.s}s, $${r.cost.toFixed(3)} (this month: $${r.month.usd.toFixed(3)} of $${r.month.cap})`);
      return file;
    } catch (e) {
      console.log(`scene ${i + 1} try ${t + 1}: ${e.message.slice(0, 300)}`);
      if (e.final || t === 3) throw e;
      await new Promise((z) => setTimeout(z, 5000));
    }
  }
}

// Pictures go to the models as web addresses (LTX and Wan need https): saved in Jua's file store.
async function publish(file, name) {
  for (let t = 0; t < 4; t++) {
    const res = await fetch(`https://juainstitute.tech/api/internal/files?bucket=lesson-videos&path=${encodeURIComponent(`drafts/video/ad-test/${name}`)}`, { method: 'PUT', headers: { authorization: `Bearer ${KEY}`, 'content-type': 'image/jpeg' }, body: fs.readFileSync(file) }).catch(() => null);
    if (res?.ok) return (await res.json()).publicUrl;
    await new Promise((z) => setTimeout(z, 3000));
  }
  throw new Error(`could not save ${name}`);
}
// The same first picture for every model (made once with the free designer): START=<path to a jpg>.
let prev = process.env.START ? await publish(process.env.START, 'start.jpg') : null;
if (!prev && MODEL === 'alibaba/wan-2.7-i2v') throw new Error('Wan needs a starting picture: set START to a jpg.');
const files = [];
for (const [i, sc] of SCENES.entries()) {
  const file = await clip(i, sc, prev);
  files.push(file);
  // The last frame starts the next scene.
  const frame = path.join(OUT, `scene-${i + 1}-last.jpg`);
  execFileSync(FF, ['-y', '-sseof', '-0.1', '-i', file, '-frames:v', '1', '-q:v', '3', frame], { stdio: 'ignore' });
  prev = await publish(frame, `${TAG}-scene-${i + 1}-last.jpg`);
}
// Joined, same size and frame rate.
const list = path.join(OUT, 'list.txt');
fs.writeFileSync(list, files.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
execFileSync(FF, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,fps=24', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(OUT, 'jua-ad-test-7s.mp4')], { stdio: 'ignore' });
console.log('joined →', path.join(OUT, 'jua-ad-test-7s.mp4'));
