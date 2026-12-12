import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { pageOf } from '@/lib/admin/paging';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader, StatCard } from '@/components/admin/ui';
import { courseOrder } from '@/lib/learn/progress';
import { ago } from '@/lib/admin/learners';

export const dynamic = 'force-dynamic';

const TABS = [
  { key: 'live', label: 'Open courses' },
  { key: 'coming_soon', label: 'Coming next' },
] as const;

type Enr = { id: string; user_id: string; course_id: string; enrolled_at: string; last_viewed_at: string | null; learner: { first_name: string; last_name: string; email: string } | null };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

/** Who is enrolled in what, with each learner's progress. Open courses first; old programs kept apart. */
export default async function AdminEnrollmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('learning');
  const sp = await searchParams;
  const show = (sp.show === 'coming_soon' ? 'coming_soon' : 'live') as (typeof TABS)[number]['key'];
  const admin = createAdminClient();

  const [{ data: courses }, { data: rows }, { data: completions }] = await Promise.all([
    admin.from('courses').select('id, title, status').order('created_at'),
    admin.from('enrollments').select('id, user_id, course_id, enrolled_at, last_viewed_at, learner:platform_users(first_name, last_name, email)').order('enrolled_at', { ascending: false }),
    admin.from('lesson_completions').select('user_id, node_id, completed_at'),
  ]);
  const enrollments = (rows ?? []).map((r) => ({ ...r, learner: one(r.learner as Enr['learner'] | NonNullable<Enr['learner']>[]) })) as Enr[];
  const statusOf = new Map((courses ?? []).map((c) => [c.id, c.status as string]));
  const count = (k: string) => enrollments.filter((e) => (statusOf.get(e.course_id) ?? 'hidden') === k).length;
  const shown = (courses ?? []).filter((c) => c.status === show);

  const doneBy = new Map<string, Map<string, string>>();
  for (const c of completions ?? []) {
    if (!doneBy.has(c.user_id)) doneBy.set(c.user_id, new Map());
    doneBy.get(c.user_id)!.set(c.node_id, c.completed_at);
  }
  const groups = await Promise.all(
    shown.map(async (c) => {
      const { flat } = await courseOrder(admin, c.id);
      const list = enrollments
        .filter((e) => e.course_id === c.id)
        .map((e) => {
          const done = doneBy.get(e.user_id) ?? new Map<string, string>();
          const n = flat.filter((x) => done.has(x.id)).length;
          const lastDone = [...flat.filter((x) => done.has(x.id)).map((x) => done.get(x.id)!), e.last_viewed_at ?? ''].sort().at(-1) || null;
          return { ...e, done: n, total: flat.length, pct: flat.length ? Math.round((n / flat.length) * 100) : 0, last: lastDone };
        });
      return { course: c, list };
    }),
  );
  // Newest enrolment first, so a new learner is at the top.
  const visible = groups.filter((g) => g.list.length).sort((a, b) => b.list[0].enrolled_at.localeCompare(a.list[0].enrolled_at));
  const all = visible.flatMap((g) => g.list);
  const started = all.filter((e) => e.done > 0);

  return (
    <div className="w-full max-w-6xl">
      <PageHeader title="Enrolments" description="Who is enrolled in each course and how far they have got. Old programs that are no longer on the website are kept under Past programs." />

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === 'live' ? '/admin/enrollments' : `/admin/enrollments?show=${t.key}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === t.key ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
            {t.label} <span className="opacity-60">{count(t.key)}</span>
          </Link>
        ))}
      </div>

      {show === 'live' && (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Enrolled" value={String(all.length)} sublabel="in open courses" />
          <StatCard label="Started" value={String(started.length)} sublabel="finished at least one lesson" />
          <StatCard label="Average progress" value={`${started.length ? Math.round(started.reduce((n, e) => n + e.pct, 0) / started.length) : 0}%`} sublabel="among those who started" />
        </div>
      )}

      {!visible.length ? (
        <EmptyState title="No enrolments here" text={show === 'coming_soon' ? 'People join the waitlist for courses that are coming next (see Waitlist).' : 'Nobody is enrolled in these courses.'} />
      ) : (
        <div className="space-y-8">
          {visible.map(({ course, list }, ci) => {
            const { items, pager } = pageOf(list, sp, `c${ci}`);
            return (
            <section key={course.id} className="overflow-hidden rounded-3xl border border-border bg-white">
              <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card px-5 py-4">
                <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold text-ink">{course.title}</h2>
                <span className="text-sm text-ink/60">{list.length} enrolled</span>
              </div>
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-[0.1em] text-tan">
                  <tr>
                    <th className="px-5 py-2.5">Learner</th>
                    <th className="px-4 py-2.5">Progress</th>
                    <th className="hidden px-4 py-2.5 sm:table-cell">Enrolled</th>
                    <th className="px-4 py-2.5">Last active</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((e) => (
                    <tr key={e.id} className="border-t border-border hover:bg-card/50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/users/${e.user_id}`} className="font-semibold text-ink hover:text-amber">
                          {e.learner ? `${e.learner.first_name} ${e.learner.last_name}`.trim() || e.learner.email : '—'}
                        </Link>
                        <span className="block text-xs text-ink/50">{e.learner?.email}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-28 overflow-hidden rounded-full bg-border">
                            <span className="block h-full rounded-full bg-gold" style={{ width: `${e.pct}%` }} />
                          </span>
                          <span className="text-xs text-ink/70">
                            {e.done}/{e.total}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-ink/60 sm:table-cell">{new Date(e.enrolled_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td className="px-4 py-3 text-ink/70">{e.last ? ago(e.last) : 'Not started'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <UrlPager {...pager} noun="learners" />
            </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
