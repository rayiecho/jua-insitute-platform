import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { PageHeader } from '@/components/admin/ui';
import { CourseStatusSelect } from '@/components/admin/CourseStatusSelect';
import { orderCourses } from '@/content/courses';
import { oldProgramIds } from '@/lib/courses/old';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Courses · Jua admin' };

export default async function CoursesAdminPage() {
  await assertAdminPage('content');
  const admin = createAdminClient();
  const [{ data: courses }, { data: nodes }, { data: weeks }, old] = await Promise.all([
    admin.from('courses').select('id, slug, title, tagline, status'),
    admin.from('curriculum_nodes').select('course_id, content_status, video_url, week_id, blocks').not('external_id', 'is', null),
    admin.from('course_weeks').select('course_id'),
    oldProgramIds(admin),
  ]);
  const rows = orderCourses(courses ?? []).map((c) => {
    const mine = (nodes ?? []).filter((n) => n.course_id === c.id && n.week_id);
    const withVideo = mine.filter((n) => ((n.blocks ?? []) as { type: string }[]).some((b) => b.type === 'video'));
    return {
      ...c,
      weeks: (weeks ?? []).filter((w) => w.course_id === c.id).length,
      lessons: mine.length,
      approved: mine.filter((n) => n.content_status !== 'draft').length,
      videos: withVideo.filter((n) => n.video_url).length,
      needVideos: withVideo.length,
    };
  });
  const order = { live: 0, coming_soon: 1, hidden: 2 } as Record<string, number>;
  rows.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));
  // Old programs (switched off, built before lesson files) go in a closed section at the bottom.
  const current = rows.filter((c) => !old.has(c.id));
  const past = rows.filter((c) => old.has(c.id));

  const table = (list: typeof rows) => (
    <div className="overflow-hidden rounded-2xl border border-border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-card text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">
          <tr>
            <th className="px-5 py-3">Course</th>
            <th className="px-5 py-3">Weeks</th>
            <th className="px-5 py-3">Lessons approved</th>
            <th className="px-5 py-3">Videos made</th>
            <th className="px-5 py-3">On the website</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {list.map((c) => (
            <tr key={c.id}>
              <td className="px-5 py-4">
                <p className="font-semibold text-ink">{c.title}</p>
                <p className="text-xs text-ink/50">{c.slug}</p>
              </td>
              <td className="px-5 py-4 tabular-nums">{c.weeks}</td>
              <td className="px-5 py-4 tabular-nums">{c.lessons ? `${c.approved} of ${c.lessons}` : <span className="text-ink/40">no lessons loaded</span>}</td>
              <td className="px-5 py-4 tabular-nums">{c.needVideos ? `${c.videos} of ${c.needVideos}` : '—'}</td>
              <td className="px-5 py-4">
                <CourseStatusSelect id={c.id} status={c.status} title={c.title} approved={c.approved} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses"
        description={
          <>
            Choose which courses learners and visitors see. A live course appears on the{' '}
            <Link href="/programs" target="_blank" className="font-semibold text-amber underline">
              Programs page
            </Link>{' '}
            straight away. New courses arrive hidden: approve their lessons in Lessons, make their videos in Videos, then make them live here.
          </>
        }
      />
      {table(current)}
      {past.length > 0 && (
        <details className="rounded-2xl border border-border bg-card/50 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink/70">Old programs ({past.length}): switched off, kept for records</summary>
          <p className="mb-3 mt-2 text-sm text-ink/55">Built before the current courses. Learners and staff pages leave them out; their records are kept. Choose Live to bring one back.</p>
          {table(past)}
        </details>
      )}
    </div>
  );
}
