// Works through the queue of hub lesson video jobs (video_jobs, status "queued"):
// builds each video (make-video.mjs), uploads it with its captions and poster to the
// "lesson-videos" files (Supabase or Cloudflare R2, see ../jua-store.mjs), and attaches them to the lesson.
//
//   node scripts/hub/publish.mjs              process every queued hub job
//   node scripts/hub/publish.mjs itf-w01-l02  build and attach one lesson directly
//
// Runs on GitHub Actions (.github/workflows/lesson-videos.yml), started by the admin
// "Generate" buttons; also runs locally. Keeps going until the queue is empty, so jobs
// queued while it runs are picked up too.
import fs from 'node:fs';
import { putPublic, select, update } from '../jua-store.mjs';
import { makeVideo } from './make-video.mjs';

async function upload(file, name, type) {
  // The version stamp makes browsers fetch the new file after a re-generate.
  return putPublic(`hub/${name}`, fs.readFileSync(file), type);
}

async function buildAndAttach(externalId, log) {
  const out = await makeVideo(externalId, { log });
  const [video, poster] = await Promise.all([upload(out.mp4, `${externalId}.mp4`, 'video/mp4'), upload(out.jpg, `${externalId}.jpg`, 'image/jpeg')]);
  // The bucket must allow text/vtt for captions; without it the video still goes up (captions are burned in too).
  const captions = await upload(out.vtt, `${externalId}.vtt`, 'text/vtt').catch((e) => {
    log(`  captions file not uploaded (${e.message.includes('mime') ? 'the bucket does not allow text/vtt yet' : e.message})`);
    return null;
  });
  await update('curriculum_nodes', { external_id: externalId }, { video_url: video, captions_url: captions, poster_url: poster });
  log(`Attached to lesson ${externalId}: ${video}`);
  return video;
}

async function nextJob() {
  const jobs = await select('video_jobs', { select: 'id,node:curriculum_nodes(external_id,title)', eq: { kind: 'generate', status: 'queued' }, order: ['created_at', true], limit: 20 });
  return jobs.find((j) => j.node?.external_id) ?? null;
}

const setJob = (id, fields) => update('video_jobs', { id }, { ...fields, updated_at: new Date().toISOString() });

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
