import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { pageOf } from '@/lib/admin/paging';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { PROJECT_MARK, type ProjectState } from '@/lib/learn/project';
import { PRACTICE_DONE, practiceIndexes } from '@/lib/learn/practices';
import { WEIGHTS, learnerScores, scoreCache } from '@/lib/learn/scores';
import { oldProgramIds } from '@/lib/courses/old';
import type { SupabaseClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const STATUS: Record<string, { label: string; tone: string }> = {
  submitted: { label: 'Waiting for review', tone: 'bg-blue-50 text-blue-800' },
  needs_revision: { label: 'Needs another try', tone: 'bg-red-50 text-red-800' },
  in_progress: { label: 'Working on it', tone: 'bg-ink/5 text-ink/60' },
  graded: { label: 'Marked', tone: 'bg-emerald-50 text-emerald-800' },
};
const TABS = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Waiting for review' },
  { key: 'needs_revision', label: 'Needs another try' },
  { key: 'in_progress', label: 'Working on it' },
  { key: 'graded', label: 'Marked' },
];

type Sub = {
  id: string;
  grading_status: string;
  score_achieved: number | null;
  updated_at: string;
  ai_feedback_report: string | null;
  current_code_state: string | null;
  learner: { id: string; first_name: string; last_name: string; email: string } | null;
  assignment: { title: string; max_score: number; unit_test_suite_code: string | null; node: { title: string; course: { title: string } | null } | null } | null;
};
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

/** Assignment work from learners: what needs attention first, each linked to the learner's full progress. */
export default async function AdminSubmissionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('learning');
  const sp = await searchParams;
  const view = sp.view ?? 'lessons';
  if (view === 'lessons') return <Views view={view}>{await lessonsView(createAdminClient(), sp)}</Views>;
  if (view === 'scores') return <Views view={view}>{await scoresView(createAdminClient(), sp)}</Views>;
  const show = sp.show ?? 'all';
  const { data } = await createAdminClient()
    .from('student_assignments_progress')
    .select(
      'id, grading_status, score_achieved, updated_at, ai_feedback_report, current_code_state, learner:platform_users(id, first_name, last_name, email), assignment:course_assignments(title, max_score, unit_test_suite_code, node:curriculum_nodes(title, course:courses(title, status)))',
    )
    .order('updated_at', { ascending: false })
    .limit(300);

  const subs: Sub[] = (data ?? []).map((s) => {
    const a = one(s.assignment as unknown as Sub['assignment'] | Sub['assignment'][]);
    const node = a ? one(a.node as unknown as NonNullable<Sub['assignment']>['node'] | NonNullable<Sub['assignment']>['node'][]) : null;
    return {
      ...s,
      learner: one(s.learner as unknown as Sub['learner'] | Sub['learner'][]),
      assignment: a ? { ...a, node: node ? { ...node, course: one(node.course as unknown as { title: string } | { title: string }[]) } : null } : null,
    } as Sub;
  });
  // Work from old programs that are switched off is left out.
  const live = subs.filter((s) => (s.assignment?.node?.course as { status?: string } | null)?.status !== 'hidden');
  const order: Record<string, number> = { submitted: 0, needs_revision: 1, in_progress: 2, graded: 3 };
  const list = (show === 'all' ? live : live.filter((s) => s.grading_status === show)).sort((a, b) => (order[a.grading_status] ?? 3) - (order[b.grading_status] ?? 3) || b.updated_at.localeCompare(a.updated_at));
  const { items: rows, pager } = pageOf(list, sp);
  const count = (k: string) => (k === 'all' ? live.length : live.filter((s) => s.grading_status === k).length);

  return (
    <Views view="projects">
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === 'all' ? '/admin/submissions?view=projects' : `/admin/submissions?view=projects&show=${t.key}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === t.key ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
            {t.label} <span className="opacity-60">{count(t.key)}</span>
          </Link>
        ))}
      </div>
      {!list.length ? (
        <EmptyState title="Nothing here" text="Submissions appear when learners work on assignments." />
      ) : (
        <>
        <ul className="space-y-3">
          {rows.map((s) => {
            const st = STATUS[s.grading_status] ?? { label: s.grading_status, tone: 'bg-ink/5 text-ink/60' };
            const max = s.assignment?.max_score ?? 100;
            const pct = s.score_achieved != null ? Math.round((s.score_achieved / max) * 100) : null;
            return (
              <li key={s.id} className="rounded-2xl border border-border bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{s.assignment?.title ?? 'Assignment'}</p>
                    <p className="text-xs text-ink/55">
                      {[s.assignment?.node?.course?.title, s.assignment?.node?.title].filter(Boolean).join(' · ')}
                    </p>
                    {s.learner && (
                      <Link href={`/admin/users/${s.learner.id}`} className="mt-1 inline-block text-sm font-medium text-tan hover:text-ink">
                        {`${s.learner.first_name} ${s.learner.last_name}`.trim() || s.learner.email} →
                      </Link>
                    )}
                  </div>
                  <div className="w-40 text-right">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                    {pct != null && (
                      <div className="mt-2">
                        <b className="text-ink">
                          {s.score_achieved}/{max}
                        </b>
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-border">
                          <span className={`block h-full rounded-full ${pct >= 70 ? 'bg-emerald-600' : pct >= 40 ? 'bg-gold' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
                        </span>
                      </div>
                    )}
                    <span className="mt-1 block text-xs text-ink/45">{new Date(s.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
                {s.assignment?.unit_test_suite_code === PROJECT_MARK && <ProjectReview id={s.id} state={s.current_code_state} status={s.grading_status} feedback={s.ai_feedback_report} />}
                {s.assignment?.unit_test_suite_code !== PROJECT_MARK && s.ai_feedback_report && <p className="mt-3 line-clamp-2 rounded-xl bg-card px-3 py-2 text-sm text-ink/70">{s.ai_feedback_report}</p>}
              </li>
            );
          })}
        </ul>
        <UrlPager {...pager} noun="submissions" boxed />
        </>
      )}
    </Views>
  );
}

const VIEWS = [
  ['lessons', 'Lesson assignments'],
  ['projects', 'Final projects'],
  ['scores', 'Overall scores'],
] as const;

/** The page frame with its three views. */
function Views({ view, children }: { view: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-6xl">
      <PageHeader
        title="Submissions"
        description={`Every lesson's quiz and practices are saved as that lesson's assignment when the learner completes it. Overall score: ${WEIGHTS.assignments * 100}% lesson assignments, ${WEIGHTS.capstone * 100}% capstone (final project).`}
      />
      <div className="mb-6 flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-border sm:w-fit">
        {VIEWS.map(([k, l]) => (
          <Link key={k} href={`/admin/submissions?view=${k}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${view === k ? 'bg-ink text-white' : 'text-ink/65 hover:text-ink'}`}>
            {l}
          </Link>
        ))}
      </div>
      {children}
    </div>
  );
}

const name = (u: { first_name?: string | null; last_name?: string | null; email?: string | null } | undefined) => `${u?.first_name ?? ''} ${u?.last_name ?? ''}`.trim() || u?.email || 'Learner';

/** Lesson assignments handed in (lessons completed), newest first, with each learner's best quiz score. */
async function lessonsView(admin: SupabaseClient, sp: Record<string, string | undefined>) {
  const old = await oldProgramIds(admin);
  const { data } = await admin
    .from('lesson_completions')
    .select('user_id, node_id, completed_at, node:curriculum_nodes(title, slug, lesson_type, blocks, course_id, week:course_weeks(week_number), course:courses(title, status))')
    .order('completed_at', { ascending: false })
    .limit(2000);
  type Row = { user_id: string; node_id: string; completed_at: string; node: { title: string; slug: string; lesson_type: string; blocks: unknown; course_id: string; week: { week_number: number } | null; course: { title: string; status: string } | null } | null };
  const rows = ((data ?? []) as unknown as Row[])
    .map((r) => ({ ...r, node: one(r.node as unknown as Row['node'] | Row['node'][]) }))
    .map((r) => (r.node ? { ...r, node: { ...r.node, week: one(r.node.week as unknown as { week_number: number } | { week_number: number }[]), course: one(r.node.course as unknown as { title: string; status: string } | { title: string; status: string }[]) } } : r))
    .filter((r) => r.node && r.node.lesson_type !== 'quiz' && !old.has(r.node.course_id) && r.node.course?.status !== 'hidden' && Array.isArray(r.node.blocks) && (r.node.blocks as { type?: string }[]).some((b) => b.type === 'quiz' || b.type === 'try'));
  const { items, pager } = pageOf(rows, sp);
  const users = [...new Set(items.map((r) => r.user_id))];
  const nodes = [...new Set(items.map((r) => r.node_id))];
  const [{ data: people }, { data: tries }, { data: practised }] = users.length
    ? await Promise.all([
        admin.from('platform_users').select('id, first_name, last_name, email').in('id', users),
        admin.from('lesson_quiz_attempts').select('user_id, node_id, score, total').in('user_id', users).in('node_id', nodes),
        admin.from('practice_results').select('user_id, node_id, data').in('user_id', users).in('node_id', nodes).eq('sim', PRACTICE_DONE),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const who = new Map((people ?? []).map((p) => [p.id as string, p]));
  if (!rows.length) return <EmptyState title="No lesson assignments yet" text="They appear here as learners complete lessons: each lesson's quiz and practices together." />;
  return (
    <>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-white">
        {items.map((r) => {
          const mine = (tries ?? []).filter((t) => t.user_id === r.user_id && t.node_id === r.node_id && t.total > 0);
          const best = mine.reduce<{ s: number; t: number } | null>((b, t) => (!b || t.score / t.total > b.s / b.t ? { s: t.score, t: t.total } : b), null);
          const need = practiceIndexes(r.node!.blocks);
          const did = new Set((practised ?? []).filter((p) => p.user_id === r.user_id && p.node_id === r.node_id).map((p) => Number((p.data as { block?: unknown })?.block)));
          const pct = best ? Math.round((best.s / best.t) * 100) : null;
          return (
            <li key={`${r.user_id}-${r.node_id}`} className="flex flex-wrap items-center gap-4 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{r.node!.title}</p>
                <p className="text-xs text-ink/55">
                  {[r.node!.course?.title, r.node!.week?.week_number ? `Week ${r.node!.week.week_number}` : null].filter(Boolean).join(' · ')}
                </p>
                <Link href={`/admin/users/${r.user_id}`} className="text-sm font-medium text-tan hover:text-ink">
                  {name(who.get(r.user_id))} →
                </Link>
              </div>
              {need.length > 0 && (
                <span className="text-xs text-ink/60">
                  practices {need.filter((i) => did.has(i)).length}/{need.length}
                </span>
              )}
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Submitted</span>
              <span className="w-20 text-right">
                <b className={pct == null ? 'text-ink/40' : pct >= 70 ? 'text-emerald-700' : 'text-red-700'}>{best ? `${best.s}/${best.t}` : '—'}</b>
                <span className="block text-xs text-ink/45">{new Date(r.completed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <UrlPager {...pager} noun="lesson assignments" boxed />
    </>
  );
}

/** Each learner's overall score per programme: lesson assignments 60%, capstone 40%. */
async function scoresView(admin: SupabaseClient, sp: Record<string, string | undefined>) {
  const old = await oldProgramIds(admin);
  const { data: enr } = await admin.from('enrollments').select('user_id, course_id').limit(5000);
  const learners = [...new Set((enr ?? []).filter((e) => !old.has(e.course_id)).map((e) => e.user_id as string))];
  const { data: people } = learners.length ? await admin.from('platform_users').select('id, first_name, last_name, email').in('id', learners).is('archived_at', null) : { data: [] };
  const list = [...(people ?? [])].sort((a, b) => name(a).localeCompare(name(b)));
  const { items, pager } = pageOf(list, sp);
  const cache = scoreCache();
  const scored = await Promise.all(items.map(async (p) => ({ p, scores: await learnerScores(admin, p.id, cache) })));
  // The typing course (required for everyone): steps passed, out of 10 stages and the 1-minute test.
  const { data: typed } = items.length ? await admin.from('typing_results').select('user_id, stage').in('user_id', items.map((p) => p.id)).eq('passed', true) : { data: [] };
  const typing = (id: string) => new Set((typed ?? []).filter((t) => t.user_id === id).map((t) => t.stage)).size;
  if (!list.length) return <EmptyState title="No learners yet" text="Scores appear once learners are enrolled in programmes." />;
  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-card text-xs uppercase tracking-wider text-ink/55">
            <tr>
              <th className="px-4 py-3 font-semibold">Learner</th>
              <th className="px-4 py-3 font-semibold">Programme</th>
              <th className="px-4 py-3 font-semibold">Lesson assignments ({WEIGHTS.assignments * 100}%)</th>
              <th className="px-4 py-3 font-semibold">Capstone ({WEIGHTS.capstone * 100}%)</th>
              <th className="px-4 py-3 font-semibold">Overall</th>
              <th className="px-4 py-3 font-semibold">Typing (required)</th>
            </tr>
          </thead>
          <tbody>
            {scored.flatMap(({ p, scores }) =>
              (scores.length ? scores : [null]).map((c, i) => (
                <tr key={`${p.id}-${c?.courseId ?? 'none'}`} className="border-t border-border">
                  <td className="px-4 py-3">
                    {i === 0 && (
                      <Link href={`/admin/users/${p.id}`} className="font-semibold text-ink hover:text-amber">
                        {name(p)}
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink/75">{c?.title ?? 'No programme'}</td>
                  <td className="px-4 py-3">
                    {c ? (
                      <>
                        <b className="text-ink">{c.assignmentsPct != null ? `${c.assignmentsPct}%` : '—'}</b>{' '}
                        <span className="text-xs text-ink/50">
                          {c.submitted}/{c.lessons.length} submitted
                        </span>
                      </>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">{c ? <b className="text-ink">{c.capstone.pct != null ? `${c.capstone.pct}%` : '—'}</b> : null}</td>
                  <td className="px-4 py-3">{c ? <b className="font-serif text-lg text-ink">{c.overall != null ? `${c.overall}%` : '—'}</b> : null}</td>
                  <td className="px-4 py-3 text-ink/75">{i === 0 ? (typing(p.id) >= 11 ? <b className="text-emerald-700">Passed</b> : `${typing(p.id)} of 11`) : null}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink/50">The overall score shows once the capstone is started. The lesson assignments average counts the lessons submitted so far.</p>
      <UrlPager {...pager} noun="learners" boxed />
    </>
  );
}

/** A course project: the published link, the files, and marking it. */
function ProjectReview({ id, state, status, feedback }: { id: string; state: string | null; status: string; feedback: string | null }) {
  let p: ProjectState | null = null;
  try {
    p = JSON.parse(state ?? 'null');
  } catch {
    p = null;
  }
  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3 text-sm">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-ink/75">
        {p?.url ? (
          <a href={p.url} target="_blank" rel="noreferrer" className="font-semibold text-tan underline">
            Open the site ↗
          </a>
        ) : p?.simulator ? (
          <span>Published in the simulator (no real link)</span>
        ) : (
          <span>Not published yet</span>
        )}
        {p?.files && (
          <Link href={`/admin/submissions/${id}`} className="font-semibold text-tan underline">
            See the code
          </Link>
        )}
      </p>
      {status !== 'in_progress' && (
        <ActionForm url="/api/admin/portal" action="review_project" extra={{ id }} submit="Save and tell the learner" keep>
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
            <Field label="Result">
              <select name="status" defaultValue={status === 'needs_revision' ? 'needs_revision' : 'graded'} className={field}>
                <option value="graded">Marked: well done</option>
                <option value="needs_revision">Needs another try</option>
              </select>
            </Field>
            <Field label="Feedback for the learner">
              <textarea name="feedback" rows={2} maxLength={3000} defaultValue={feedback ?? ''} className={field} placeholder="What is good, and one thing to improve." />
            </Field>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
