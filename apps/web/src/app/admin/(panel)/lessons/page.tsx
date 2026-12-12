import { createAdminClient } from '@/lib/supabase/admin';
import { oldProgramIds } from '@/lib/courses/old';
import { assertAdminPage } from '@/lib/auth/guards';
import { PageHeader } from '@/components/admin/ui';
import { LessonApprovals, type ApprovalCourse } from '@/components/admin/LessonApprovals';

export default async function AdminLessonsPage() {
  await assertAdminPage('content');
  const supabase = createAdminClient();

  const [{ data: courses }, { data: weeks }, { data: nodes }] = await Promise.all([
    supabase.from('courses').select('id, title').order('created_at', { ascending: true }),
    supabase.from('course_weeks').select('id, course_id, week_number, title').order('week_number', { ascending: true }),
    // Hub lessons (loaded from content/courses/**) are the ones that go through review.
    supabase
      .from('curriculum_nodes')
      .select('id, external_id, title, slug, course_id, week_id, content_status, lesson_type, sequence_order')
      .not('external_id', 'is', null)
      .order('sequence_order', { ascending: true }),
  ]);

  const old = await oldProgramIds(supabase);
  const data: ApprovalCourse[] = (courses ?? [])
    .filter((c) => !old.has(c.id))
    .map((c) => ({
      id: c.id,
      title: c.title,
      weeks: (weeks ?? [])
        .filter((w) => w.course_id === c.id)
        .map((w) => ({
          id: w.id,
          label: `Week ${w.week_number}: ${w.title}`,
          lessons: (nodes ?? [])
            .filter((n) => n.week_id === w.id)
            .map((n) => ({
              id: n.id,
              externalId: n.external_id as string,
              title: n.title,
              slug: n.slug,
              isTest: n.lesson_type === 'quiz',
              status: (n.content_status ?? 'live') as string,
            })),
        }))
        .filter((w) => w.lessons.length > 0),
    }))
    .filter((c) => c.weeks.length > 0);

  return (
    <div className="w-full max-w-5xl">
      <PageHeader
        title="Lessons"
        description="New lessons arrive as drafts that only staff can see. Read them, then approve a whole course, a week, or just the lessons you tick, in one click."
      />
      <LessonApprovals courses={data} />
    </div>
  );
}
