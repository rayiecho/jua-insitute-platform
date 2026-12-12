import Link from 'next/link';
import { PageHeader } from '@/components/admin/ui';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { orderCourses } from '@/content/courses';

export const dynamic = 'force-dynamic';

/** Content studio: every programme, its weeks and lessons, edited in the browser. */
export default async function StudioPage() {
  await assertAdminPage('content');
  const admin = createAdminClient();
  const [{ data: courses }, { data: weeks }, { data: nodes }, { count: media }] = await Promise.all([
    admin.from('courses').select('id, slug, title, status'),
    admin.from('course_weeks').select('course_id'),
    admin.from('curriculum_nodes').select('course_id, content_status, week_id').not('week_id', 'is', null),
    admin.from('media_assets').select('id', { count: 'exact', head: true }),
  ]);
  const list = orderCourses((courses ?? []).filter((c) => c.status !== 'hidden' || true) as { id: string; slug: string; title: string; status: string }[]);
  return (
    <div className="w-full max-w-6xl">
      <PageHeader
        title="Content studio"
        description="Build and edit programmes in the browser: weeks, lessons and every kind of block (text, video, PDFs, quizzes, essays, puzzles, practice). Lessons you save here are never overwritten by file loads."
        action={
          <Link href="/admin/studio/media" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
            Media library {media != null ? `(${media})` : ''}
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => {
          const ls = (nodes ?? []).filter((n) => n.course_id === c.id);
          const drafts = ls.filter((n) => n.content_status === 'draft').length;
          return (
            <Link key={c.id} href={`/admin/studio/${c.id}`} className="rounded-3xl border border-border bg-white p-6 transition hover:border-gold hover:shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">{c.status === 'live' ? 'Live' : c.status}</p>
              <p className="mt-1 font-serif text-xl font-semibold text-ink">{c.title}</p>
              <p className="mt-2 text-sm text-ink/60">
                {(weeks ?? []).filter((w) => w.course_id === c.id).length} weeks · {ls.length} lessons{drafts ? ` · ${drafts} draft${drafts > 1 ? 's' : ''}` : ''}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
