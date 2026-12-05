import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isUnlocked } from '@/lib/learn/progress';
import { PROJECT_MARK, stepsNeeded, type ProjectState } from '@/lib/learn/project';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Assignments & feedback · Jua Institute' };

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));
const STATUS: Record<string, [string, string]> = {
  submitted: ['Submitted, waiting for review', 'bg-blue-50 text-blue-800'],
  needs_revision: ['Needs another try', 'bg-red-50 text-red-800'],
  graded: ['Marked', 'bg-emerald-50 text-emerald-800'],
  in_progress: ['In progress', 'bg-gold/20 text-ink'],
};

/** Course projects to do, and every assignment with its progress and feedback. */
export default async function AssignmentsPage() {
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) redirect('/login');
  const admin = createAdminClient();

  const [{ data: submissions }, { data: enr }] = await Promise.all([
    admin
      .from('student_assignments_progress')
      .select('id, grading_status, score_achieved, ai_feedback_report, current_code_state, updated_at, assignment:course_assignments(title, max_score, unit_test_suite_code, node_id, node:curriculum_nodes(title, slug, course:courses(title, status)))')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false }),
    admin.from('enrollments').select('course_id').eq('user_id', user.id),
  ]);

  // Work from old programs that are switched off is left out.
  const current = (submissions ?? []).filter((s) => {
    const a = one(s.assignment as unknown as { node: unknown });
    const n = one(a?.node as { course: unknown } | null);
    return one(n?.course as { status?: string } | null)?.status !== 'hidden';
  });
  // Course projects the learner has reached but not started: shown first, so they know.
  const started = new Set(current.map((s) => one(s.assignment as unknown as { node_id: string })?.node_id));
  const { data: finals } = enr?.length ? await admin.from('curriculum_nodes').select('id, title, slug, blocks, course:courses(title)').in('course_id', enr.map((e) => e.course_id)).eq('lesson_type', 'quiz') : { data: [] };
  const todo = [];
  for (const n of finals ?? []) {
    if (stepsNeeded(n.blocks) === null || started.has(n.id)) continue;
    if ((await isUnlocked(admin, user.id, n.id)).ok) todo.push(n);
  }

  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Assignments &amp; feedback</h1>
      <p className="mt-1 text-ink/60">Your course projects and graded work, with feedback. Open the lesson to carry on: your best work counts.</p>

      {todo.map((n) => (
        <article key={n.id} className="mt-6 rounded-3xl border-2 border-gold/60 bg-gold/10 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">{one(n.course as unknown as { title: string })?.title} · To do</p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-ink">Final project: {n.title.replace(/\s*and check-up test$/i, '')}</h2>
          <p className="mt-2 text-ink/75">Your course project is open. Build it step by step in the lesson; your certificate needs it.</p>
          <Link href={`/learn/${n.slug}`} className="mt-4 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
            Start the project →
          </Link>
        </article>
      ))}

      {!todo.length && !current.length && (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-white px-8 py-14 text-center">
          <p className="font-serif text-xl font-semibold text-ink">Nothing here yet</p>
          <p className="mt-1 text-ink/60">Course projects and assignments appear here when you reach them.</p>
        </div>
      )}

      <div className="mt-6 grid gap-4">
        {current.map((s) => {
          const a = one(s.assignment as unknown as { title: string; max_score: number; unit_test_suite_code: string | null; node: unknown });
          const node = one(a?.node as { title: string; slug: string; course: unknown } | null);
          const course = one(node?.course as { title: string } | null);
          const max = a?.max_score ?? 100;
          const isProject = a?.unit_test_suite_code === PROJECT_MARK;
          let state: ProjectState | null = null;
          if (isProject) {
            try {
              state = JSON.parse(s.current_code_state ?? 'null');
            } catch {
              state = null;
            }
          }
          const [label, tone] = STATUS[s.grading_status ?? 'in_progress'] ?? STATUS.in_progress;
          const graded = s.grading_status === 'graded';
          return (
            <article key={s.id} className="rounded-3xl border border-border bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">{course?.title}</p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{a?.title ?? 'Assignment'}</h2>
                  <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{label}</span>
                </div>
                <span className="shrink-0 rounded-2xl bg-card px-3 py-1.5 text-center">
                  <span className="block font-serif text-xl font-semibold leading-none text-ink">{isProject || graded ? `${s.score_achieved ?? 0}/${max}` : '…'}</span>
                  <span className="text-[0.7rem] font-semibold uppercase text-ink/55">{isProject ? 'steps' : graded ? 'score' : 'in progress'}</span>
                </span>
              </div>
              {state?.url && (
                <p className="mt-3 text-sm text-ink/70">
                  Your site:{' '}
                  <a href={state.url} target="_blank" rel="noreferrer" className="font-semibold text-tan underline">
                    {state.url}
                  </a>
                </p>
              )}
              {state?.simulator && !state.url && <p className="mt-3 text-sm text-ink/70">Published in the simulator.</p>}
              {s.ai_feedback_report && <p className="mt-4 whitespace-pre-line rounded-2xl bg-card p-4 leading-relaxed text-ink/80">{s.ai_feedback_report}</p>}
              {node?.slug && (
                <Link href={`/learn/${node.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-tan hover:text-ink">
                  {isProject && s.grading_status === 'in_progress' ? 'Carry on with the project →' : 'Open the lesson →'}
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
