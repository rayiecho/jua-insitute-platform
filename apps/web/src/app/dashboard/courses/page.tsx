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
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Course library</h1>
      <p className="mt-1 text-ink/60">Open a course to see its lessons, week by week.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((c) => (
          <Link key={c.id} href={`/dashboard/courses/${c.slug}`} className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-white hover:border-gold">
            <div className="relative flex aspect-[16/8] items-center justify-center bg-gradient-to-br from-ink via-ink to-amber text-gold">{c.look.cover ? <Image src={c.look.cover} alt="" fill sizes="400px" className="object-cover" /> : <Icon name={c.look.icon} className="h-16 w-16" />}</div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-tan">{c.look.step}</p>
              <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{c.title}</h2>
              <p className="mt-1 flex-1 text-sm text-ink/65">{c.look.short || c.tagline}</p>
              <p className="mt-3 text-xs text-ink/50">
                {c.weeks} weeks · {c.lessons} lessons
              </p>
              {c.mine ? (
                <div className="mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-border">
                    <div className="h-full bg-gold" style={{ width: `${c.mine.pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-ink/70">{c.mine.certificateId ? 'Completed' : `${c.mine.pct}% done`}</p>
                </div>
              ) : (
                <span className="mt-3 text-sm font-semibold text-tan">See the course →</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
