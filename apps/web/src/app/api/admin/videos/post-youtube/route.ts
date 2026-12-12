import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { getConnection, uploadFromUrl, youtubeConfigured } from '@/lib/youtube';

const SITE = 'https://juainstitute.tech';

/**
 * Staff: post a lesson's video to the connected YouTube channel.
 * body { nodeId } or { slug }, optional privacy ("unlisted" by default, so it can be checked
 * on YouTube before going public). Uploads here and now (a few MB), records a video_jobs row,
 * and answers { jobId, youtubeUrl } — the admin tables read the finished job.
 */
export async function POST(request: Request) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as { nodeId?: string; slug?: string; privacy?: string };
  const privacy = (['public', 'unlisted', 'private'].includes(body.privacy ?? '') ? body.privacy : 'unlisted') as 'public' | 'unlisted' | 'private';
  if (!body.nodeId && !body.slug) return NextResponse.json({ error: 'nodeId or slug is required' }, { status: 400 });

  if (!youtubeConfigured()) return NextResponse.json({ error: 'YouTube is not set up yet (YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET are missing).' }, { status: 503 });
  const admin = createAdminClient();
  const conn = await getConnection(admin);
  if (!conn) return NextResponse.json({ error: 'Connect the YouTube channel first (Admin → Videos → Connect YouTube).' }, { status: 409 });

  const q = admin.from('curriculum_nodes').select('*, course:courses(title), week:course_weeks(week_number, title)');
  const { data: node } = await (body.nodeId ? q.eq('id', body.nodeId) : q.eq('slug', body.slug!)).maybeSingle();
  if (!node) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
  if (!node.video_url || !/\.(mp4)(\?|$)/i.test(node.video_url)) return NextResponse.json({ error: 'This lesson has no video file to post yet.' }, { status: 409 });

  const course = Array.isArray(node.course) ? node.course[0] : node.course;
  const week = Array.isArray(node.week) ? node.week[0] : node.week;
  const description = [
    node.goal ? `In this lesson: ${node.goal}` : null,
    `${course?.title ?? 'Jua Institute'}${week ? ` · Week ${week.week_number}: ${week.title}` : ''}`,
    `Full lesson, practice and quiz: ${SITE}/learn/${node.slug}`,
    '',
    'Jua Institute: learning that reaches every village. Computer skills for rural Kenya, starting at our hub in Ogwedhi.',
    SITE,
  ]
    .filter((x) => x !== null)
    .join('\n');

  const { data: job } = await admin.from('video_jobs').insert({ node_id: node.id, kind: 'youtube_upload', status: 'running' }).select('id').single();
  try {
    const youtubeUrl = await uploadFromUrl(conn, {
      videoUrl: node.video_url,
      title: `${node.title} | ${course?.title ?? 'Jua Institute'}`,
      description,
      privacy,
      tags: ['Jua Institute', 'computer basics', 'digital skills', 'Kenya', course?.title ?? ''].filter(Boolean),
    });
    await admin.from('curriculum_nodes').update({ youtube_url: youtubeUrl }).eq('id', node.id);
    if (job) await admin.from('video_jobs').update({ status: 'succeeded', result_url: youtubeUrl, updated_at: new Date().toISOString() }).eq('id', job.id);
    return NextResponse.json({ jobId: job?.id ?? null, youtubeUrl, privacy });
  } catch (e) {
    const message = (e as Error).message;
    if (job) await admin.from('video_jobs').update({ status: 'failed', error: message.slice(0, 500), updated_at: new Date().toISOString() }).eq('id', job.id);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
