import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

const REPO = 'rayiecho/jua-insitute-platform';
const WORKFLOW = 'lesson-videos.yml';

/**
 * Hub lesson videos. Queues a "generate" job per lesson, then asks GitHub Actions to run the
 * video builder (.github/workflows/lesson-videos.yml), which works through the queue and
 * attaches each finished video to its lesson.
 *   body { nodeIds: string[] }  or  { missing: true }  (every hub lesson without a video)
 */
export async function POST(request: Request) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as { nodeIds?: string[]; missing?: boolean };
  const admin = createAdminClient();

  let query = admin.from('curriculum_nodes').select('id, video_url, blocks').not('external_id', 'is', null);
  if (body.nodeIds?.length) query = query.in('id', body.nodeIds);
  else if (!body.missing) return NextResponse.json({ error: 'nodeIds or missing is required' }, { status: 400 });
  const { data: nodes, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // Only lessons that have a video (a starting test, for example, has none).
  const hasVideo = (b: unknown) => Array.isArray(b) && b.some((x) => (x as { type?: string })?.type === 'video');
  const targets = (nodes ?? []).filter((n) => hasVideo(n.blocks) && (!body.missing || !n.video_url));
  if (!targets.length) return NextResponse.json({ jobs: [], message: 'Every lesson already has a video.' });

  // Don't queue a lesson twice.
  const { data: active } = await admin.from('video_jobs').select('node_id').eq('kind', 'generate').in('status', ['queued', 'running']).in('node_id', targets.map((t) => t.id));
  const busy = new Set((active ?? []).map((a) => a.node_id));
  const fresh = targets.filter((t) => !busy.has(t.id));
  const { data: jobs, error: jobError } = fresh.length
    ? await admin.from('video_jobs').insert(fresh.map((t) => ({ node_id: t.id, kind: 'generate', status: 'queued' }))).select('id, node_id')
    : { data: [], error: null };
  if (jobError) return NextResponse.json({ error: jobError.message }, { status: 500 });

  const token = process.env.GITHUB_ACTIONS_TOKEN;
  if (!token) {
    return NextResponse.json({ jobs, started: false, message: 'Queued. The video builder is not connected yet (GITHUB_ACTIONS_TOKEN is not set), so it will start once it is.' }, { status: 202 });
  }
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'jua-institute-admin' },
    body: JSON.stringify({ ref: 'master' }),
  });
  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json({ jobs, started: false, message: `Queued, but GitHub did not start the builder (${res.status}): ${text.slice(0, 200)}` }, { status: 202 });
  }
  return NextResponse.json({ jobs, started: true, message: `Building ${fresh.length} video(s). Each takes a few minutes.` });
}
