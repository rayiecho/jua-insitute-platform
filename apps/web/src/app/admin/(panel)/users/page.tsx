import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { pageOf } from '@/lib/admin/paging';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader, StatCard } from '@/components/admin/ui';
import { STATUS_LABEL, STATUS_TONE, ago, loadLearners } from '@/lib/admin/learners';

export const dynamic = 'force-dynamic';

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'Everyone' },
  { key: 'on_track', label: 'On track' },
  { key: 'nudge', label: 'Needs a nudge' },
  { key: 'not_started', label: 'Not started' },
  { key: 'finished', label: 'Finished' },
];

/** Every learner, how far they are, and who needs a nudge. */
export default async function AdminLearnersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('learning');
  const sp = await searchParams;
  const show = sp.show ?? 'all';
  const { summaries } = await loadLearners(createAdminClient());

  const count = (k: string) => (k === 'all' ? summaries.length : summaries.filter((s) => s.status === k).length);
  const list = show === 'all' ? summaries : summaries.filter((s) => s.status === show);
  const { items: rows, pager } = pageOf(list, sp);
  const activeWeek = summaries.filter((s) => s.activeThisWeek).length;
  const started = summaries.filter((s) => s.main && s.main.done > 0);
  const avgPct = started.length ? Math.round(started.reduce((n, s) => n + (s.main?.pct ?? 0), 0) / started.length) : 0;
  const grew = summaries.filter((s) => s.startScore && s.checkupScore);

  return (
    <div className="w-full max-w-6xl">
      <PageHeader title="Learners" description="How far each learner has come, what they are on now, and who has gone quiet. Click a name to see everything about that learner." />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Learners" value={String(summaries.length)} sublabel={`${count('not_started')} not started yet`} />
        <StatCard label="Active this week" value={String(activeWeek)} sublabel="did a lesson, quiz or practice" />
        <StatCard label="Average progress" value={`${avgPct}%`} sublabel="of their course, among those who started" />
        <StatCard
          label="Growth (start → week 4)"
          value={grew.length ? `+${Math.round(grew.reduce((n, s) => n + (s.checkupScore!.score / s.checkupScore!.total - s.startScore!.score / s.startScore!.total), 0) / grew.length * 100)} pts` : '—'}
          sublabel={grew.length ? `${grew.length} learner(s) took both tests` : 'once learners reach the week 4 check-up'}
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key === 'all' ? '/admin/users' : `/admin/users?show=${f.key}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === f.key ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
            {f.label} <span className="opacity-60">{count(f.key)}</span>
          </Link>
        ))}
      </div>

      {!list.length ? (
        <EmptyState title="Nobody here" text="No learners match this filter yet." />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-card text-left text-xs uppercase tracking-[0.1em] text-tan">
              <tr>
                <th className="px-5 py-3">Learner</th>
                <th className="px-4 py-3">Progress</th>
                <th className="hidden px-4 py-3 lg:table-cell">Now on</th>
                <th className="hidden px-4 py-3 md:table-cell">Quizzes</th>
                <th className="hidden px-4 py-3 md:table-cell">Typing</th>
                <th className="px-4 py-3">Last active</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-t border-border align-middle hover:bg-card/50">
                  <td className="px-5 py-3">
                    <Link href={`/admin/users/${s.id}`} className="font-semibold text-ink hover:text-amber">
                      {s.name || s.email}
                    </Link>
                    <span className="block text-xs text-ink/50">{s.email}</span>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${STATUS_TONE[s.status]}`}>{STATUS_LABEL[s.status]}</span>
                  </td>
                  <td className="px-4 py-3">
                    {s.main ? (
                      <>
                        <span className="block text-xs text-ink/60">{s.main.courseTitle}</span>
                        <span className="mt-1 flex items-center gap-2">
                          <span className="h-2 w-28 overflow-hidden rounded-full bg-border">
                            <span className="block h-full rounded-full bg-gold" style={{ width: `${s.main.pct}%` }} />
                          </span>
                          <span className="text-xs text-ink/70">
                            {s.main.done}/{s.main.total}
                          </span>
                        </span>
                      </>
                    ) : (
                      <span className="text-xs italic text-ink/40">Not enrolled</span>
                    )}
                  </td>
                  <td className="hidden max-w-[14rem] px-4 py-3 text-ink/75 lg:table-cell">{s.main?.current?.title ?? (s.main ? 'All done' : '—')}</td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    {s.quizAvg != null ? <b className="text-ink">{s.quizAvg}%</b> : <span className="text-ink/40">—</span>}
                    {s.startScore && (
                      <span className="block text-xs text-ink/55">
                        test {s.startScore.score}/{s.startScore.total}
                        {s.checkupScore ? ` → ${s.checkupScore.score}/${s.checkupScore.total}` : ''}
                      </span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-ink/75 md:table-cell">
                    {s.wpmLast != null ? (
                      <>
                        <b className="text-ink">{s.wpmLast}</b> wpm
                        {s.wpmFirst != null && s.wpmFirst !== s.wpmLast && <span className="block text-xs text-ink/55">from {s.wpmFirst}</span>}
                      </>
                    ) : (
                      <span className="text-ink/40">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink/70">{ago(s.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <UrlPager {...pager} noun="learners" />
        </div>
      )}
    </div>
  );
}
