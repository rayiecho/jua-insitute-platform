import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/site/blocks';
import { courseLook, orderCourses } from '@/content/courses';
import { courseRecords, portalLearner } from '@/lib/portal/core';
import { courseOrder } from '@/lib/learn/progress';

export const dynamic = 'force-dynamic';

/** Every open course, inside the portal. */
export default async function CourseLibrary() {
  const { admin, learner } = await portalLearner('/dashboard/courses');
  const [{ data }, records] = await Promise.all([admin.from('courses').select('id, slug, title, tagline').eq('status', 'live'), courseRecords(admin, learner.id)]);
  const courses = await Promise.all(
    orderCourses(data ?? []).map(async (c, i) => {
      const { weeks, flat } = await courseOrder(admin, c.id);
      return { ...c, look: courseLook(c.slug ?? '', i), weeks: weeks.length, lessons: flat.length, mine: records.find((r) => r.courseId === c.id) };
    }),
  );
  type Row = (typeof courses)[number];
  const started = courses.filter((c) => c.mine && (c.mine.pct > 0 || c.mine.certificateId));
  const rest = courses.filter((c) => !started.includes(c));
  const card = (c: Row) => {
    const pct = c.mine?.pct ?? 0;
    const done = Boolean(c.mine?.certificateId);
    return (
      <Link key={c.id} href={`/dashboard/courses/${c.slug}`} className="group flex min-w-0 items-center gap-4 rounded-2xl border border-border bg-white p-3 pr-4 transition hover:border-gold hover:shadow-sm">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-ink via-ink to-amber text-gold">
          {c.look.cover ? <Image src={c.look.cover} alt="" fill sizes="64px" className="object-cover" /> : <Icon name={c.look.icon} className="h-7 w-7" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-tan">{c.look.step}</p>
          <h2 className="line-clamp-2 font-serif text-lg font-semibold leading-snug text-ink">{c.title}</h2>
          <p className="truncate text-sm text-ink/60">{c.look.short || c.tagline}</p>
          <p className="mt-0.5 text-xs text-ink/45">
            {c.weeks} weeks · {c.lessons} lessons
          </p>
        </div>
        {c.mine && (pct > 0 || done) ? (
          <div className="relative h-12 w-12 shrink-0" title={done ? 'Completed' : `${pct}% done`}>
            <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-border" />
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className={done ? 'text-emerald-600' : 'text-gold'} strokeDasharray={`${(done ? 100 : pct) * 0.974} 100`} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[0.7rem] font-bold text-ink">{done ? '✓' : `${pct}%`}</span>
          </div>
        ) : (
          <span className="shrink-0 text-lg text-tan transition group-hover:translate-x-0.5" aria-hidden>
            →
          </span>
        )}
      </Link>
    );
  };
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Course library</h1>
      <p className="mt-1 text-ink/60">Open a course to see its lessons, week by week.</p>
      {started.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-ink/50">Continue learning</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{started.map(card)}</div>
        </section>
      )}
      <section className="mt-8">
        {started.length > 0 && <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-ink/50">All courses</h2>}
        <div className="mt-3 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{rest.map(card)}</div>
      </section>
    </>
  );
}
