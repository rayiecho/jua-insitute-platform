import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LessonEditor } from '@/components/admin/studio/LessonEditor';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Block } from '@/lib/learn/blocks';

export const dynamic = 'force-dynamic';

/** Edit one lesson in the content studio. */
export default async function StudioLesson({ params }: { params: Promise<{ id: string }> }) {
  await assertAdminPage('content');
  const { id } = await params;
  const admin = createAdminClient();
  const [{ data: n }, { data: versions }] = await Promise.all([
    admin.from('curriculum_nodes').select('id, title, goal, duration_min, content_status, slug, blocks, video_url, lesson_type, course_id, week:course_weeks(week_number, title), course:courses(title)').eq('id', id).maybeSingle(),
    admin.from('curriculum_node_versions').select('id, saved_at, saved_by, title').eq('node_id', id).order('saved_at', { ascending: false }).limit(30),
  ]);
  if (!n) notFound();
  const week = (Array.isArray(n.week) ? n.week[0] : n.week) as { week_number: number; title: string } | null;
  const course = (Array.isArray(n.course) ? n.course[0] : n.course) as { title: string } | null;
  return (
    <div className="w-full max-w-6xl">
      <Link href={`/admin/studio/${n.course_id}`} className="text-sm font-semibold text-tan hover:text-ink">
        ← {course?.title}
        {week ? ` · Week ${week.week_number}: ${week.title}` : ''}
      </Link>
      <div className="mt-4">
        <LessonEditor lesson={{ id: n.id, title: n.title, goal: n.goal ?? '', duration_min: n.duration_min, content_status: n.content_status ?? 'live', slug: n.slug, blocks: (n.blocks ?? []) as Block[], video_url: n.video_url, lesson_type: n.lesson_type }} versions={versions ?? []} />
      </div>
    </div>
  );
}
