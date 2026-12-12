import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { pageOf } from '@/lib/admin/paging';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { PROJECT_MARK, type ProjectState } from '@/lib/learn/project';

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
    <div className="w-full max-w-6xl">
      <PageHeader title="Submissions" description="Assignment work from learners, with what needs another try first. Click a learner to see all their progress." />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === 'all' ? '/admin/submissions' : `/admin/submissions?show=${t.key}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === t.key ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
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
    </div>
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
