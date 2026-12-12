import Link from 'next/link';
import { ago, facilitatorContext, learnerProgress, myLearners } from '@/lib/facilitator';
import { fullName } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My learners · Jua Institute', robots: { index: false } };

const DAY = 86_400_000;

/** My learners: everyone in my programmes (and anyone who booked me), with progress and who needs a nudge. */
export default async function LearnersPage({ searchParams }: { searchParams: Promise<{ course?: string; q?: string; show?: string }> }) {
  const ctx = (await facilitatorContext())!;
  const sp = await searchParams;
  const all = await myLearners(ctx);
  const course = ctx.courses.find((c) => c.id === sp.course)?.id ?? '';
  const q = (sp.q ?? '').trim().toLowerCase().slice(0, 60);
  const p = await learnerProgress(ctx.admin, all.map((l) => l.id), ctx.courseIds);
  const now = new Date().getTime();
  const quiet = (id: string) => now - (p.last.get(id) ?? 0) > 7 * DAY;
  let list = all.filter((l) => (!course || l.courseIds.includes(course)) && (!q || `${l.first_name} ${l.last_name} ${l.email}`.toLowerCase().includes(q)));
  if (sp.show === 'quiet') list = list.filter((l) => quiet(l.id));
  const pct = (id: string, cids: string[]) => {
    const ids = cids.filter((c) => !course || c === course);
    const t = ids.reduce((n, c) => n + (p.total.get(c) ?? 0), 0);
    const d = ids.reduce((n, c) => n + (p.done.get(id)?.get(c) ?? 0), 0);
    return t ? Math.round((d / t) * 100) : 0;
  };
  const title = new Map(ctx.courses.map((c) => [c.id, c.title]));
  const link = (o: Record<string, string>) => `/facilitator/learners?${new URLSearchParams({ ...(course ? { course } : {}), ...(q ? { q } : {}), ...(sp.show ? { show: sp.show } : {}), ...o })}`;
  const quietCount = all.filter((l) => (!course || l.courseIds.includes(course)) && quiet(l.id)).length;

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold text-ink">My learners</h1>
      <p className="mt-1 text-ink/60">{ctx.seeAll ? 'Every programme (you are staff).' : ctx.courses.length ? `Learners in ${ctx.courses.map((c) => c.title).join(', ')}, and anyone who booked you.` : 'Jua has not assigned you a programme yet, so you see only learners who booked you.'}</p>
      <form action="/facilitator/learners" className="mt-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search by name or email" className="min-w-[14rem] flex-1 rounded-full border-2 border-border bg-white px-5 py-2.5 outline-none focus:border-gold" />
        {course && <input type="hidden" name="course" value={course} />}
        <button className="rounded-full bg-ink px-5 py-2.5 font-semibold text-white">Search</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={link({ course: '' })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${!course ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
          All
        </Link>
        {ctx.courses.map((c) => (
          <Link key={c.id} href={link({ course: c.id })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${course === c.id ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {c.title}
          </Link>
        ))}
        <Link href={link({ show: sp.show === 'quiet' ? '' : 'quiet' })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${sp.show === 'quiet' ? 'bg-amber text-white' : 'bg-white text-amber ring-1 ring-amber/40'}`}>
          Quiet for a week ({quietCount})
        </Link>
      </div>
      <div className="mt-6 overflow-x-auto rounded-3xl border border-border bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-card text-left text-xs uppercase tracking-[0.1em] text-tan">
            <tr>
              <th className="px-5 py-3">Learner</th>
              <th className="px-5 py-3">Programmes</th>
              <th className="px-5 py-3">Progress</th>
              <th className="px-5 py-3">This week</th>
              <th className="px-5 py-3">Last lesson</th>
            </tr>
          </thead>
          <tbody>
            {list.map((l) => {
              const v = pct(l.id, l.courseIds);
              return (
                <tr key={l.id} className="border-t border-border">
                  <td className="px-5 py-3">
                    <Link href={`/facilitator/learner/${l.id}`} className="font-semibold text-ink hover:text-amber">
                      {fullName(l) || l.email}
                    </Link>
                    {l.booked && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">booked you</span>}
                  </td>
                  <td className="px-5 py-3 text-ink/65">{l.courseIds.map((c) => title.get(c)).filter(Boolean).join(', ') || '—'}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-border">
                        <div className="h-full bg-gold" style={{ width: `${v}%` }} />
                      </div>
                      <span className="text-ink/60">{v}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-ink/65">{p.week.get(l.id) ?? 0} lessons</td>
                  <td className={`px-5 py-3 ${quiet(l.id) ? 'font-semibold text-amber' : 'text-ink/65'}`}>{ago(p.last.get(l.id))}</td>
                </tr>
              );
            })}
            {!list.length && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-ink/55">
                  No learners here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
