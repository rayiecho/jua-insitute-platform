// Works through the queue of hub lesson video jobs (video_jobs, status "queued"):
// builds each video (make-video.mjs), uploads it with its captions and poster to the
// Supabase "lesson-videos" bucket, and attaches them to the lesson.
//
//   node scripts/hub/publish.mjs              process every queued hub job
//   node scripts/hub/publish.mjs itf-w01-l02  build and attach one lesson directly
//
// Runs on GitHub Actions (.github/workflows/lesson-videos.yml), started by the admin
// "Generate" buttons; also runs locally. Keeps going until the queue is empty, so jobs
// queued while it runs are picked up too.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getEnvVar } from '../env.mjs';
import { makeVideo } from './make-video.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const webEnv = path.join(ROOT, '..', 'web', '.env.local');
const URL_ = (process.env.SUPABASE_URL ?? getEnvVar('NEXT_PUBLIC_SUPABASE_URL', webEnv) ?? '').trim().replace(/\/+$/, '');
const KEY = (getEnvVar('SUPABASE_SERVICE_ROLE_KEY', webEnv) ?? '').trim();
const BUCKET = 'lesson-videos';

async function api(method, p, body, headers = {}) {
  const res = await fetch(`${URL_}${p}`, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, ...(body && !(body instanceof Buffer) ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body instanceof Buffer ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${p.split('?')[0]}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

async function upload(file, name, type) {
  await api('POST', `/storage/v1/object/${BUCKET}/hub/${name}`, fs.readFileSync(file), { 'Content-Type': type, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' });
  // The version stamp makes browsers fetch the new file after a re-generate.
  return `${URL_}/storage/v1/object/public/${BUCKET}/hub/${name}?v=${Date.now()}`;
}

async function buildAndAttach(externalId, log) {
  const out = await makeVideo(externalId, { log });
  const [video, poster] = await Promise.all([upload(out.mp4, `${externalId}.mp4`, 'video/mp4'), upload(out.jpg, `${externalId}.jpg`, 'image/jpeg')]);
  // The bucket must allow text/vtt for captions; without it the video still goes up (captions are burned in too).
  const captions = await upload(out.vtt, `${externalId}.vtt`, 'text/vtt').catch((e) => {
    log(`  captions file not uploaded (${e.message.includes('mime') ? 'the bucket does not allow text/vtt yet' : e.message})`);
    return null;
  });
  await api('PATCH', `/rest/v1/curriculum_nodes?external_id=eq.${encodeURIComponent(externalId)}`, { video_url: video, captions_url: captions, poster_url: poster }, { Prefer: 'return=minimal' });
  log(`Attached to lesson ${externalId}: ${video}`);
  return video;
}

async function nextJob() {
  const jobs = await api('GET', `/rest/v1/video_jobs?select=id,node:curriculum_nodes(external_id,title)&kind=eq.generate&status=eq.queued&order=created_at.asc&limit=20`);
  return jobs.find((j) => j.node?.external_id) ?? null;
}

const setJob = (id, fields) => api('PATCH', `/rest/v1/video_jobs?id=eq.${id}`, { ...fields, updated_at: new Date().toISOString() }, { Prefer: 'return=minimal' });

const direct = process.argv.slice(2);
if (direct.length) {
  for (const id of direct) await buildAndAttach(id, console.log);
} else {
  let done = 0;
  let failed = 0;
  for (let job = await nextJob(); job; job = await nextJob()) {
    const { external_id: id, title } = job.node;
    console.log(`\n=== ${title} (${id})`);
    await setJob(job.id, { status: 'running', error: null });
    try {
      const url = await buildAndAttach(id, console.log);
      await setJob(job.id, { status: 'succeeded', result_url: url });
      done++;
    } catch (err) {
      console.error(`FAILED ${id}:`, err.message);
      await setJob(job.id, { status: 'failed', error: String(err.message).slice(0, 500) });
      failed++;
    }
  }
  console.log(`\nQueue empty. ${done} video(s) made, ${failed} failed.`);
  if (failed) process.exitCode = 1;
}
