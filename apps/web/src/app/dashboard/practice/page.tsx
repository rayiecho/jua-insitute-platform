import Link from 'next/link';
import { portalLearner } from '@/lib/portal/core';
import { oldProgramIds } from '@/lib/courses/old';
import { streak } from '@/lib/practice';
import { T } from '@/content/access-text';

export const dynamic = 'force-dynamic';

/** Practice across the learner's courses, with the streak. */
export default async function PracticeHome() {
  const { admin, learner } = await portalLearner('/dashboard/practice');
  const [{ data: enr }, old, st] = await Promise.all([admin.from('enrollments').select('course_id, course:courses(title, slug)').eq('user_id', learner.id).order('last_viewed_at', { ascending: false }), oldProgramIds(admin), streak(admin, learner.id).catch(() => ({ days: 0, today: false }))]);
  const courses = (enr ?? []).filter((e) => !old.has(e.course_id)).map((e) => (Array.isArray(e.course) ? e.course[0] : e.course) as { title: string; slug: string });
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">{T.practice.title}</h1>
      <p className="mt-1 text-ink/65">{T.practice.intro}</p>
      <div className="mt-5 rounded-3xl bg-ink p-5 text-white">
        <p className="font-serif text-3xl font-semibold">{st.days > 0 ? `🔥 ${T.practice.streak(st.days)}` : T.practice.noStreak}</p>
        {st.today && <p className="mt-1 text-white/70">{T.practice.done}</p>}
      </div>
      <div className="mt-6 grid gap-3">
        {courses.map((c) => (
          <Link key={c.slug} href={`/dashboard/practice/${c.slug}`} className="flex items-center justify-between rounded-3xl border border-border bg-white px-5 py-4 font-semibold text-ink hover:border-gold">
            {c.title} <span aria-hidden>→</span>
          </Link>
        ))}
        {!courses.length && <p className="text-ink/60">Join a course first, from the Course library.</p>}
      </div>
    </div>
  );
}
