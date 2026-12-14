import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isUnlocked } from '@/lib/learn/progress';
import { PROJECT_MARK, stepsNeeded, type ProjectState } from '@/lib/learn/project';
import { WEIGHTS, learnerScores, type CourseScore } from '@/lib/learn/scores';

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

  // Assignments handed in from lessons (Content studio assignment blocks), marked by facilitators.
  const { data: lessonWork } = await admin
    .from('lesson_submissions')
    .select('id, block_id, status, submitted_at, score, feedback, updated_at, node:curriculum_nodes(title, slug, blocks, course:courses(title))')
    .eq('user_id', user.id)
    .not('block_id', 'like', '%--%') // capstone files are shown in the lesson, with their capstone
    .order('updated_at', { ascending: false });
  const scores = await learnerScores(admin, user.id);
  const WORK: Record<string, [string, string]> = {
    draft: ['Started, not handed in', 'bg-gold/20 text-ink'],
    submitted: ['Handed in, waiting to be marked', 'bg-blue-50 text-blue-800'],
    returned: ['Another try asked for', 'bg-red-50 text-red-800'],
    reviewed: ['Marked', 'bg-emerald-50 text-emerald-800'],
  };

  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Assignments &amp; feedback</h1>
      <p className="mt-1 text-ink/60">Your course projects and graded work, with feedback. Open the lesson to carry on: your best work counts.</p>

      {scores.map((c) => (
        <ScoreCard key={c.courseId} c={c} />
      ))}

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

      {!!lessonWork?.length && (
        <div className="mt-6 grid gap-4">
          {lessonWork.map((w) => {
            const node = one(w.node as unknown as { title: string; slug: string; blocks: { type: string; id?: string; title?: string; max_score?: number }[]; course: unknown } | null);
            const blk = node?.blocks?.find((b) => b.type === 'assignment' && b.id === w.block_id);
            const [label, tone] = WORK[w.status] ?? WORK.draft;
            return (
              <article key={w.id} className="rounded-3xl border border-border bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">
                      {one(node?.course as { title: string } | null)?.title} · {node?.title}
                    </p>
                    <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{blk?.title || 'Assignment'}</h2>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>
                    {label}
                    {w.score != null ? ` · ${w.score}${blk?.max_score ? `/${blk.max_score}` : ''}` : ''}
                  </span>
                </div>
                {w.feedback && <p className="mt-3 whitespace-pre-line rounded-2xl bg-card p-4 text-sm text-ink/85">{w.feedback}</p>}
                {node?.slug && (
                  <Link href={`/learn/${node.slug}`} className="mt-4 inline-flex rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">
                    Open the lesson →
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}

      {!scores.length && !todo.length && !current.length && !lessonWork?.length && (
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

const LESSON: Record<string, [string, string]> = {
  submitted: ['Submitted', 'bg-emerald-50 text-emerald-800'],
  in_progress: ['In progress', 'bg-gold/20 text-ink'],
  not_started: ['Not started', 'bg-ink/5 text-ink/55'],
};

/** One programme: the overall score, and every lesson assignment handed in so far. */
function ScoreCard({ c }: { c: CourseScore }) {
  const shown = c.lessons.filter((l) => l.status !== 'not_started');
  const ahead = c.lessons.length - shown.length;
  const a = Math.round(WEIGHTS.assignments * 100);
  const k = Math.round(WEIGHTS.capstone * 100);
  return (
    <section className="mt-6 rounded-3xl border border-border bg-white p-6">
      <div className="flex flex-wrap items-start gap-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">{c.title}</p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-ink">Your overall score</h2>
          <p className="mt-1 text-sm text-ink/65">
            Lesson assignments count {a}%, the capstone {c.capstone.kind === 'test' ? '(final test)' : '(final project)'} counts {k}%.
          </p>
        </div>
        <div className="rounded-2xl bg-ink px-5 py-3 text-center text-white">
          <p className="font-serif text-3xl font-semibold leading-none">{c.overall != null ? `${c.overall}%` : '…'}</p>
          <p className="mt-1 text-[0.7rem] font-semibold uppercase tracking-wide text-white/60">{c.overall != null ? 'overall so far' : 'after the capstone'}</p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-card p-4">
          <p className="text-sm text-ink/60">Lesson assignments ({a}%)</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-ink">{c.assignmentsPct != null ? `${c.assignmentsPct}%` : '—'}</p>
          <p className="text-xs text-ink/55">
            {c.submitted} of {c.lessons.length} submitted
          </p>
        </div>
        <div className="rounded-2xl bg-card p-4">
          <p className="text-sm text-ink/60">Capstone ({k}%)</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-ink">{c.capstone.pct != null ? `${c.capstone.pct}%` : '—'}</p>
          <p className="text-xs text-ink/55">{c.capstone.pct != null ? c.capstone.title : 'Opens in the last week of the programme'}</p>
        </div>
      </div>
      {shown.length > 0 && (
        <ul className="mt-5 divide-y divide-border rounded-2xl border border-border">
          {shown.map((l) => {
            const [label, tone] = LESSON[l.status];
            return (
              <li key={l.nodeId} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="w-16 shrink-0 text-xs font-semibold uppercase text-ink/45">{l.weekNumber ? `Week ${l.weekNumber}` : ''}</span>
                <Link href={`/learn/${l.slug}`} className="min-w-0 flex-1 font-medium text-ink hover:text-amber">
                  {l.title}
                </Link>
                {l.practices.total > 0 && (
                  <span className="text-xs text-ink/55">
                    practices {l.practices.done}/{l.practices.total}
                  </span>
                )}
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{label}</span>
                <b className="w-12 text-right text-ink">{l.pct != null && l.status !== 'not_started' ? `${l.pct}%` : ''}</b>
              </li>
            );
          })}
        </ul>
      )}
      {ahead > 0 && <p className="mt-3 text-sm text-ink/55">{ahead} more lesson assignment{ahead === 1 ? '' : 's'} to come. Each lesson&apos;s quiz and practices are saved here as you finish them.</p>}
    </section>
  );
}
