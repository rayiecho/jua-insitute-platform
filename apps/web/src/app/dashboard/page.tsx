import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { courseOrder } from '@/lib/learn/progress';
import { isAdmin } from '@/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();

  if (!user) redirect('/login');

  const admin = createAdminClient();

  const [{ data: learner }, { data: enrollments }] = await Promise.all([
    admin.from('platform_users').select('first_name').eq('id', user.id).maybeSingle(),
    admin
      .from('enrollments')
      .select('course_id, enrolled_at, last_viewed_at, last_viewed_node_id, course:courses(title, slug)')
      .eq('user_id', user.id)
      .order('last_viewed_at', { ascending: false, nullsFirst: false }),
  ]);

  const courseIds = (enrollments ?? []).map((e) => e.course_id);

  // Each course in true learning order (week by week), drafts left out for learners:
  // the same order the lesson pages and the unlock rules use.
  const staff = isAdmin(user.email);
  const orders = await Promise.all(courseIds.map((id) => courseOrder(admin, id, { includeDrafts: staff })));
  const [{ data: completions }, { data: submissions }] = await Promise.all([
    admin.from('lesson_completions').select('node_id').eq('user_id', user.id),
    admin
      .from('student_assignments_progress')
      .select(
        'id, grading_status, score_achieved, ai_feedback_report, updated_at, assignment:course_assignments(title, max_score, node:curriculum_nodes(title, slug, course_id, course:courses(title)))',
      )
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false }),
  ]);

  const completedIds = new Set((completions ?? []).map((c) => c.node_id));
  const nodesByCourse = new Map(courseIds.map((id, i) => [id, orders[i].flat]));

  const gradedSubmissions = (submissions ?? []).filter((s) => s.grading_status === 'graded' && s.score_achieved != null);
  const avgScorePct =
    gradedSubmissions.length > 0
      ? Math.round(
          (gradedSubmissions.reduce((sum, s) => {
            const a = Array.isArray(s.assignment) ? s.assignment[0] : s.assignment;
            const max = a?.max_score || 100;
            return sum + (s.score_achieved ?? 0) / max;
          }, 0) /
            gradedSubmissions.length) *
            100,
        )
      : null;
  const totalLessonsDone = completedIds.size;
  const firstName = learner?.first_name ?? 'there';

  return (
    <DashboardShell>
      <h1 className="font-serif text-3xl font-semibold text-ink">Hello, {firstName}</h1>
      <p className="mt-1 text-sm text-ink/60">
        {totalLessonsDone > 0
          ? `You've completed ${totalLessonsDone} lesson${totalLessonsDone === 1 ? '' : 's'}. Keep going!`
          : "You haven't completed a lesson yet — let's get started."}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Programs" value={String(enrollments?.length ?? 0)} />
        <StatCard label="Lessons done" value={String(totalLessonsDone)} />
        <StatCard label="Submissions" value={String(submissions?.length ?? 0)} />
        <StatCard label="Avg. score" value={avgScorePct != null ? `${avgScorePct}%` : '—'} />
      </div>

      <h2 className="mt-10 font-serif text-xl font-semibold text-ink">Continue learning</h2>

      {(!enrollments || enrollments.length === 0) && (
        <div className="mt-4 rounded-2xl border border-border bg-card px-8 py-14 text-center">
          <p className="text-ink/60">You haven&apos;t enrolled in a program yet.</p>
          <Link href="/programs" className="mt-4 inline-flex rounded bg-gold px-6 py-3 text-sm font-semibold text-ink">
            Browse programs
          </Link>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3">
        {(enrollments ?? []).map((enrollment) => {
          const course = Array.isArray(enrollment.course) ? enrollment.course[0] : enrollment.course;
          const courseNodes = nodesByCourse.get(enrollment.course_id) ?? [];
          const doneCount = courseNodes.filter((n) => completedIds.has(n.id)).length;
          const total = courseNodes.length;
          const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
          // Continue = the first lesson not yet finished (or the last one, once all are done).
          const continueNode = courseNodes.find((n) => !completedIds.has(n.id)) ?? courseNodes.at(-1);

          return (
            <div
              key={enrollment.course_id}
              className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gold/15 font-serif text-xl font-semibold text-gold-dark">
                {(course?.title ?? 'P').charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-medium text-ink">{course?.title ?? 'Program'}</h3>
                <p className="text-xs text-ink/50">
                  {doneCount}/{total} lessons complete
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background">
                  <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
                </div>
              </div>
              {continueNode && (
                <Link
                  href={`/learn/${continueNode.slug}`}
                  className="shrink-0 rounded bg-gold px-4 py-2 text-sm font-semibold text-ink"
                >
                  Continue
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <Link href="/dashboard/assignments" className="mt-10 flex items-center gap-4 rounded-2xl border border-border bg-card p-5 hover:border-gold">
        <span className="flex-1">
          <span className="block font-serif text-lg font-semibold text-ink">Assignments &amp; AI feedback</span>
          <span className="text-sm text-ink/60">
            {(submissions ?? []).length ? `${(submissions ?? []).length} submitted${avgScorePct != null ? ` · average ${avgScorePct}%` : ''}` : 'Nothing submitted yet'}
          </span>
        </span>
        <span className="text-sm font-semibold text-tan">Open →</span>
      </Link>
    </DashboardShell>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 text-center">
      <p className="font-serif text-2xl font-semibold text-ink">{value}</p>
      <p className="mt-0.5 text-xs text-ink/50">{label}</p>
    </div>
  );
}
