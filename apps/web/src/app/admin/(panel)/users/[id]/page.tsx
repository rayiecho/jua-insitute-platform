import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { StatCard } from '@/components/admin/ui';
import { LearnerRecords } from '@/components/admin/LearnerRecords';
import { ActionButton } from '@/components/portal/ui';
import { STATUS_LABEL, STATUS_TONE, ago, loadLearners } from '@/lib/admin/learners';

export const dynamic = 'force-dynamic';

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
const SUB_LABEL: Record<string, string> = { in_progress: 'Working on it', needs_revision: 'Needs another try', graded: 'Marked' };

/** One learner: progress week by week, quiz and practice results, typing speed, submissions, recent activity. */
export default async function LearnerPage({ params }: { params: Promise<{ id: string }> }) {
  await assertAdminPage('learning');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = createAdminClient();
  const { summaries, orders, completions, attempts, practice, submissions } = await loadLearners(admin, id);
  const me = summaries[0];
  if (!me) notFound();

  const done = new Map((completions.get(id) ?? []).map((c) => [c.node_id, c.completed_at]));
  const att = (attempts.get(id) ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const prac = (practice.get(id) ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const quizByNode = new Map<string, { best: number; total: number; tries: number }>();
  for (const a of att) {
    const q = quizByNode.get(a.node_id) ?? { best: 0, total: a.total, tries: 0 };
    quizByNode.set(a.node_id, { best: Math.max(q.best, a.score), total: a.total, tries: q.tries + 1 });
  }
  const pracByNode = new Map<string, { sim: string; data: Record<string, unknown> }>();
  for (const p of prac) pracByNode.set(p.node_id, p);
  const typing = prac.filter((p) => p.sim === 'typing-trainer' && typeof p.data?.wpm === 'number');
  const maxWpm = Math.max(30, ...typing.map((p) => Number(p.data.wpm)));

  // Lesson titles for the activity list (some may be in other courses).
  const ids = [...new Set([...done.keys(), ...att.map((a) => a.node_id), ...prac.map((p) => p.node_id)])];
  const { data: nodeRows } = ids.length ? await admin.from('curriculum_nodes').select('id, title, slug').in('id', ids) : { data: [] };
  const title = new Map((nodeRows ?? []).map((n) => [n.id, n.title as string]));
  const activity = [
    ...[...done.entries()].map(([node, at]) => ({ at, text: `Finished “${title.get(node) ?? 'a lesson'}”` })),
    ...att.map((a) => ({ at: a.created_at, text: `Quiz in “${title.get(a.node_id) ?? 'a lesson'}”: ${a.score}/${a.total}` })),
    ...prac.map((p) => ({ at: p.created_at, text: p.sim === 'typing-trainer' ? `Typing practice: ${p.data?.wpm} words a minute` : `Practice done in “${title.get(p.node_id) ?? 'a lesson'}”` })),
    ...(submissions as { updated_at: string; grading_status: string; assignment?: { title?: string } | { title?: string }[] }[]).map((s) => {
      const a = Array.isArray(s.assignment) ? s.assignment[0] : s.assignment;
      return { at: s.updated_at, text: `Assignment “${a?.title ?? ''}”: ${SUB_LABEL[s.grading_status] ?? s.grading_status}` };
    }),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 15);

  return (
    <div className="w-full max-w-6xl">
      <Link href="/admin/users" className="text-sm text-ink/55 hover:text-ink">
        ← All learners
      </Link>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-ink">{me.name || me.email}</h1>
          <p className="mt-1 text-ink/60">
            {me.email} · joined {new Date(me.joined).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · last active {ago(me.lastActive)}
          </p>
          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONE[me.status]}`}>{STATUS_LABEL[me.status]}</span>
        </div>
        <Link href={`/admin/inbox?to=${encodeURIComponent(me.email)}`} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
          Email this learner
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Progress" value={me.main ? `${me.main.pct}%` : '—'} sublabel={me.main ? `${me.main.done} of ${me.main.total} lessons · ${me.main.courseTitle}` : 'Not enrolled'} />
        <StatCard label="Quiz average" value={me.quizAvg != null ? `${me.quizAvg}%` : '—'} sublabel="best try on each quiz" />
        <StatCard
          label="Starting test → check-up"
          value={me.startScore ? `${me.startScore.score}${me.checkupScore ? ` → ${me.checkupScore.score}` : ''}` : '—'}
          sublabel={me.startScore ? `out of ${me.startScore.total}${me.checkupScore ? '' : ' · check-up in week 4'}` : 'starting test not taken'}
        />
        <StatCard label="Typing speed" value={me.wpmLast != null ? `${me.wpmLast} wpm` : '—'} sublabel={me.wpmFirst != null && me.wpmFirst !== me.wpmLast ? `started at ${me.wpmFirst}` : 'words per minute'} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {me.courses.map((c) => {
            const order = orders.get(c.courseId);
            if (!order) return null;
            const byWeek = new Map<string, typeof order.flat>();
            for (const n of order.flat) if (n.week_id) byWeek.set(n.week_id, [...(byWeek.get(n.week_id) ?? []), n]);
            const weeks = order.weeks.filter((w) => (byWeek.get(w.id) ?? []).length);
            return (
              <section key={c.courseId} className="overflow-hidden rounded-3xl border border-border bg-white">
                <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card px-5 py-4">
                  <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold text-ink">{c.courseTitle}</h2>
                  <span className="h-2 w-32 overflow-hidden rounded-full bg-border">
                    <span className="block h-full rounded-full bg-gold" style={{ width: `${c.pct}%` }} />
                  </span>
                  <span className="text-sm text-ink/70">
                    {c.done}/{c.total}
                  </span>
                </div>
                {weeks.map((w) => (
                  <div key={w.id} className="border-b border-border px-5 py-3 last:border-b-0">
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-tan">
                      Week {w.week_number}: {w.title}
                    </p>
                    <ul className="space-y-1.5">
                      {(byWeek.get(w.id) ?? []).map((n) => {
                        const finished = done.get(n.id);
                        const quiz = quizByNode.get(n.id);
                        const p = pracByNode.get(n.id);
                        const isCurrent = c.current?.id === n.id;
                        return (
                          <li key={n.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2 text-sm ${isCurrent ? 'bg-gold/15' : ''}`}>
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${finished ? 'bg-emerald-600 text-white' : isCurrent ? 'bg-ink text-gold' : 'bg-ink/5 text-ink/30'}`}>
                              {finished ? '✓' : isCurrent ? '▶' : ''}
                            </span>
                            <span className={`min-w-0 flex-1 ${finished || isCurrent ? 'text-ink' : 'text-ink/45'}`}>{n.title}</span>
                            {quiz && (
                              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${quiz.best / quiz.total >= 0.7 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                                quiz {quiz.best}/{quiz.total}
                                {quiz.tries > 1 ? ` · ${quiz.tries} tries` : ''}
                              </span>
                            )}
                            {p && <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-ink/70">{p.sim === 'typing-trainer' ? `${p.data.wpm} wpm` : 'practice done'}</span>}
                            <span className="w-28 text-right text-xs text-ink/45">{finished ? when(finished) : isCurrent ? 'now on this' : ''}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </section>
            );
          })}
          {!me.courses.length && <p className="rounded-3xl border border-dashed border-border p-8 text-center text-ink/55">This learner has not enrolled in a course yet.</p>}

          {submissions.length > 0 && (
            <section className="rounded-3xl border border-border bg-white p-5">
              <h2 className="mb-3 font-serif text-xl font-semibold text-ink">Assignments</h2>
              <ul className="divide-y divide-border">
                {(submissions as { id: string; grading_status: string; score_achieved: number | null; updated_at: string; ai_feedback_report?: string | null; assignment?: { title?: string; max_score?: number } | { title?: string; max_score?: number }[] }[]).map((s) => {
                  const a = Array.isArray(s.assignment) ? s.assignment[0] : s.assignment;
                  return (
                    <li key={s.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="min-w-0 flex-1 font-medium text-ink">{a?.title ?? 'Assignment'}</span>
                        <span className="text-xs text-ink/55">{SUB_LABEL[s.grading_status] ?? s.grading_status}</span>
                        {s.score_achieved != null && (
                          <b className="text-ink">
                            {s.score_achieved}/{a?.max_score ?? 100}
                          </b>
                        )}
                        <span className="text-xs text-ink/45">{when(s.updated_at)}</span>
                      </div>
                      {s.ai_feedback_report && <p className="mt-1 line-clamp-2 text-xs text-ink/55">{s.ai_feedback_report}</p>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <LearnerRecords userId={id} name={me.name || me.email} courses={me.courses.map((c) => ({ courseId: c.courseId, courseTitle: c.courseTitle }))} />
          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="font-serif text-lg font-semibold text-ink">Remove this learner</h2>
            <p className="mt-1 text-sm text-ink/60">For test accounts or someone who has left: the account moves to the recycle bin (super admin only). Restore it from Settings → Recycle bin.</p>
            <div className="mt-3">
              <ActionButton url="/api/admin/recycle" action="archive_learner" extra={{ id }} label="Move to recycle bin" ask={`Move ${me.name || me.email} to the recycle bin?`} go="/admin/users" />
            </div>
          </section>
          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="font-serif text-lg font-semibold text-ink">Typing speed</h2>
            {typing.length ? (
              <div className="mt-4 flex h-32 items-end gap-1.5">
                {typing.map((p, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${p.data.wpm} wpm · ${when(p.created_at)}`}>
                    <span className="text-[0.65rem] text-ink/55">{String(p.data.wpm)}</span>
                    <span className="w-full rounded-t-md bg-gold" style={{ height: `${(Number(p.data.wpm) / maxWpm) * 100}%` }} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink/55">No typing practice saved yet.</p>
            )}
          </section>
          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="font-serif text-lg font-semibold text-ink">Recent activity</h2>
            {activity.length ? (
              <ol className="mt-3 space-y-3">
                {activity.map((a, i) => (
                  <li key={i} className="border-l-2 border-gold/60 pl-3 text-sm">
                    <span className="block text-ink/85">{a.text}</span>
                    <span className="text-xs text-ink/45">{when(a.at)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-ink/55">Nothing yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
