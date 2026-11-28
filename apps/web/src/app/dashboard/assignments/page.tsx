import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DashboardShell } from '@/components/dashboard/DashboardShell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Assignments & feedback · Jua Institute' };

/** Every graded assignment, with the AI's feedback and a link back to the lesson. */
export default async function AssignmentsPage() {
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) redirect('/login');

  const { data: submissions } = await createAdminClient()
    .from('student_assignments_progress')
    .select('id, grading_status, score_achieved, ai_feedback_report, updated_at, assignment:course_assignments(title, max_score, node:curriculum_nodes(title, slug, course:courses(title)))')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  return (
    <DashboardShell>
      <h1 className="font-serif text-3xl font-semibold text-ink">Assignments &amp; AI feedback</h1>
      <p className="mt-1 text-ink/60">Your graded work and what to improve. Open the lesson to try again: your best attempt counts.</p>

      {(!submissions || submissions.length === 0) && (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-white px-8 py-14 text-center">
          <p className="font-serif text-xl font-semibold text-ink">Nothing submitted yet</p>
          <p className="mt-1 text-ink/60">Assignments appear here as soon as you submit them, with the AI&apos;s feedback.</p>
        </div>
      )}

      <div className="mt-8 grid gap-4">
        {(submissions ?? []).map((s) => {
          const a = Array.isArray(s.assignment) ? s.assignment[0] : s.assignment;
          const node = Array.isArray(a?.node) ? a.node[0] : a?.node;
          const course = Array.isArray(node?.course) ? node.course[0] : node?.course;
          const max = a?.max_score ?? 100;
          const graded = s.grading_status === 'graded';
          const pct = graded ? Math.round(((s.score_achieved ?? 0) / max) * 100) : null;
          return (
            <article key={s.id} className="rounded-3xl border border-border bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">{course?.title}</p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{a?.title ?? 'Assignment'}</h2>
                </div>
                <span
                  className={`shrink-0 rounded-2xl px-3 py-1.5 text-center ${
                    pct === null ? 'bg-ink/5 text-ink/60' : pct >= 70 ? 'bg-emerald-50 text-emerald-800' : pct >= 40 ? 'bg-gold/20 text-ink' : 'bg-red-50 text-red-800'
                  }`}
                >
                  <span className="block font-serif text-xl font-semibold leading-none">{graded ? `${s.score_achieved ?? 0}/${max}` : '…'}</span>
                  <span className="text-[0.7rem] font-semibold uppercase">{graded ? 'score' : 'in progress'}</span>
                </span>
              </div>
              {s.ai_feedback_report && <p className="mt-4 whitespace-pre-line rounded-2xl bg-card p-4 leading-relaxed text-ink/80">{s.ai_feedback_report}</p>}
              {node?.slug && (
                <Link href={`/learn/${node.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-tan hover:text-ink">
                  Open the lesson and try again →
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </DashboardShell>
  );
}
