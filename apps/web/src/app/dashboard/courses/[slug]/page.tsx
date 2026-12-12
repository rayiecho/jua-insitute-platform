import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionButton } from '@/components/portal/ui';
import { CheckCircle, LessonTypeIcon, LockIcon } from '@/components/learn/LessonType';
import { portalLearner } from '@/lib/portal/core';
import { courseOrder, pretestBlocks } from '@/lib/learn/progress';
import { canJoin, loadAccess } from '@/lib/access';
import { isAdmin } from '@/lib/auth/guards';
import { GetAccessCard, day } from '@/components/access/GetAccess';
import { T } from '@/content/access-text';

export const dynamic = 'force-dynamic';

/** One course inside the portal: every week and lesson, with what is done, open and locked. */
export default async function PortalCourse({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { admin, learner, user } = await portalLearner(`/dashboard/courses/${slug}`);
  const { data: course } = await admin.from('courses').select('id, title, tagline, description, status').eq('slug', slug).maybeSingle();
  if (!course) notFound();
  const [{ weeks, flat }, { data: enr }, { data: done }] = await Promise.all([
    courseOrder(admin, course.id),
    admin.from('enrollments').select('id').eq('user_id', learner.id).eq('course_id', course.id).maybeSingle(),
    admin.from('lesson_completions').select('node_id').eq('user_id', learner.id),
  ]);
  if (course.status !== 'live' && !enr) notFound();
  const access = enr ? await loadAccess(admin, learner.id, course.id, { staff: isAdmin(user.email) }) : null;
  const may = enr ? null : await canJoin(admin, learner.id, course.id, { staff: isAdmin(user.email) });
  const nowWeek = access ? Math.max(1, ...weeks.map((w) => w.week_number).filter((n) => access.week(n).opensAt <= Date.now())) : 1;
  const finished = new Set((done ?? []).map((d) => d.node_id));
  const firstOpen = flat.findIndex((n) => !finished.has(n.id));
  const next = firstOpen >= 0 ? flat[firstOpen] : flat.at(-1);
  const pct = flat.length ? Math.round((flat.filter((n) => finished.has(n.id)).length / flat.length) * 100) : 0;
  return (
    <>
      <Link href="/dashboard/courses" className="text-sm font-semibold text-tan hover:text-ink">
        ← Course library
      </Link>
      <div className="mt-4 rounded-3xl bg-ink p-6 text-white sm:p-8">
        <h1 className="font-serif text-3xl font-semibold">{course.title}</h1>
        <p className="mt-2 max-w-2xl text-white/70">{course.tagline ?? course.description}</p>
        {enr ? (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="h-2 w-56 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-sm">{pct}% done</span>
            {next && (
              <Link href={`/learn/${next.slug}`} className="rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-ink">
                {pct ? 'Continue' : 'Start the course'}
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-5">
            {may && !may.ok ? (
              <div className="max-w-xl rounded-2xl bg-white/10 p-4 text-sm">
                <p>{may.message}</p>
                <Link href="/dashboard/access" className="mt-3 inline-block rounded-full bg-gold px-5 py-2 font-semibold text-ink">
                  Pay the fee or apply for a scholarship
                </Link>
              </div>
            ) : (
              <ActionButton url="/api/portal" action="enrol" extra={{ course_id: course.id }} label="Join this course" className="rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-ink disabled:opacity-50" />
            )}
          </div>
        )}
      </div>
      {access && access.status === 'free_only' && (
        <div className="mt-4 rounded-2xl bg-gold/15 px-5 py-3 font-semibold text-ink">
          {access.freeDaysLeft > 0 ? T.freeBanner(Math.min(nowWeek, access.settings.free_weeks), access.settings.free_weeks, access.freeDaysLeft) : T.freeOver}
          {!access.application && access.freeDaysLeft > 0 && access.freeDaysLeft <= 4 && <span className="mt-1 block text-sm font-normal">{access.freeDaysLeft <= 1 ? T.reminder13 : T.reminder10}</span>}
        </div>
      )}
      {access && (
        <div className="mt-4">
          <GetAccessCard a={access} />
        </div>
      )}
      <div className="mt-8 space-y-4">
        {weeks.map((w) => {
          const list = flat.filter((n) => n.week_id === w.id);
          if (!list.length) return null;
          const d = list.filter((n) => finished.has(n.id)).length;
          const ws = access?.week(w.week_number);
          const weekNote = ws && !ws.open ? (ws.reason === 'not_yet' ? T.opens(day(ws.opensAt)) : T.weekLocked) : ws?.via === 'free' ? 'Free' : null;
          return (
            <details key={w.id} open={list.some((n) => n.id === next?.id)} className="rounded-3xl border border-border bg-white">
              <summary className="flex cursor-pointer items-center gap-3 px-5 py-4">
                <span className="flex-1 font-serif text-lg font-semibold text-ink">
                  Week {w.week_number}: {w.title}
                </span>
                {weekNote && (
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${ws?.open ? 'bg-emerald-50 text-emerald-800' : 'bg-card text-ink/60'}`}>
                    {!ws?.open && <LockIcon className="h-3.5 w-3.5" />}
                    {weekNote}
                  </span>
                )}
                <span className="text-sm text-ink/55">
                  {d}/{list.length}
                </span>
              </summary>
              <ul className="divide-y divide-border border-t border-border">
                {list.map((n) => {
                  const isDone = finished.has(n.id);
                  const locked = !enr || pretestBlocks(flat, flat.indexOf(n), finished) || (!!ws && !ws.open);
                  const row = (
                    <span className={`flex items-center gap-3 px-5 py-3 ${locked ? 'text-ink/40' : 'text-ink'}`}>
                      <span className="flex h-7 w-7 items-center justify-center text-amber">{isDone ? <CheckCircle className="h-6 w-6" /> : locked ? <LockIcon /> : <LessonTypeIcon type={n.lesson_type} />}</span>
                      {n.title}
                    </span>
                  );
                  return (
                    <li key={n.id}>
                      {locked ? (
                        row
                      ) : (
                        <Link href={`/learn/${n.slug}`} className="block hover:bg-card">
                          {row}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </>
  );
}
