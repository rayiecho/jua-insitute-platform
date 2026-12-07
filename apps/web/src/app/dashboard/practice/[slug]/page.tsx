import Link from 'next/link';
import { notFound } from 'next/navigation';
import { portalLearner } from '@/lib/portal/core';
import { isAdmin } from '@/lib/auth/guards';
import { cardsOf, dailySet, practicePool, publicCard, publicQuestion, shuffle, streak, type GItem, type QItem } from '@/lib/practice';
import { T } from '@/content/access-text';
import { PracticeRunner, TaskDone, TutorPractice, type PItem } from '@/components/practice/PracticeRunner';
import { day } from '@/components/access/GetAccess';

export const dynamic = 'force-dynamic';

type Sp = { mode?: string; week?: string; lesson?: string };

/** Practice for one course, only from open weeks: daily set, quizzes, flashcards, hands-on, AI tutor, weekly challenge. */
export default async function CoursePractice({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Sp> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const { admin, learner, user } = await portalLearner(`/dashboard/practice/${slug}`);
  const { data: course } = await admin.from('courses').select('id, title').eq('slug', slug).maybeSingle();
  if (!course) notFound();
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', learner.id).eq('course_id', course.id).maybeSingle();
  if (!enr) notFound();
  const pool = await practicePool(admin, learner.id, course.id, { staff: isAdmin(user.email) });
  const cards = await cardsOf(admin, learner.id, course.id).catch(() => new Map());
  const base = `/dashboard/practice/${slug}`;
  const qs = (list: (QItem | GItem)[]): PItem[] => list.map((i) => (i.kind === 'q' ? publicQuestion(i) : publicCard(i)));
  const week = Number(sp.week) || 0;
  const back = (
    <Link href={base} className="text-sm font-semibold text-tan hover:text-ink">
      ← {course.title}: practice
    </Link>
  );

  // ---- a running mode
  if (sp.mode === 'daily') {
    const set = dailySet(pool, cards).filter((i): i is QItem | GItem => i.kind !== 't');
    return (
      <div>
        {back}
        <h1 className="my-4 font-serif text-2xl font-semibold text-ink">{T.practice.daily}</h1>
        <PracticeRunner courseId={course.id} items={qs(set)} back={base} />
      </div>
    );
  }
  if (sp.mode === 'quiz') {
    const list = shuffle(pool.items.filter((i): i is QItem => i.kind === 'q' && (sp.lesson ? i.slug === sp.lesson : i.week === week)));
    return (
      <div>
        {back}
        <h1 className="my-4 font-serif text-2xl font-semibold text-ink">{list[0]?.lesson && sp.lesson ? list[0].lesson : `Week ${week} quiz`}</h1>
        <PracticeRunner courseId={course.id} items={qs(list)} back={base} />
      </div>
    );
  }
  if (sp.mode === 'cards') {
    const list = shuffle(pool.items.filter((i): i is GItem => i.kind === 'g' && i.week === week));
    return (
      <div>
        {back}
        <h1 className="my-4 font-serif text-2xl font-semibold text-ink">{T.practice.flashcards}: week {week}</h1>
        <PracticeRunner courseId={course.id} items={qs(list)} back={base} />
      </div>
    );
  }
  if (sp.mode === 'challenge') {
    const list = shuffle(pool.items.filter((i): i is QItem => i.kind === 'q' && i.week === week)).slice(0, 10);
    return (
      <div>
        {back}
        <h1 className="my-4 font-serif text-2xl font-semibold text-ink">
          {T.practice.challenge}: week {week}
        </h1>
        <p className="mb-4 text-ink/65">Ten mixed questions from the whole week. Get 8 right to pass.</p>
        <PracticeRunner courseId={course.id} items={qs(list)} back={base} challengeWeek={week} />
      </div>
    );
  }
  if (sp.mode === 'tutor' && pool.weeks.find((w) => w.n === week)?.open) {
    const lessons = pool.tutorNotes.filter((n) => n.week === week).map((n) => n.lesson);
    return (
      <div>
        {back}
        <h1 className="my-4 font-serif text-2xl font-semibold text-ink">{T.practice.tutor}</h1>
        <TutorPractice courseId={course.id} week={week} first={`Hello! Let's practise week ${week}: ${lessons.slice(0, 3).join(', ')}${lessons.length > 3 ? '…' : ''}. I will ask you short questions. Say "ready" to start!`} />
      </div>
    );
  }

  // ---- the practice home for this course
  const st = await streak(admin, learner.id).catch(() => ({ days: 0, today: false }));
  const open = pool.weeks.filter((w) => w.open);
  const due = dailySet(pool, cards).length;
  const passed = (n: number) => cards.has(`c:${course.id}:w${n}`);
  const progress = (n: number) => {
    const list = pool.items.filter((i) => i.week === n && i.kind !== 't');
    return list.length ? Math.round((list.filter((i) => (cards.get(i.key)?.right_count ?? 0) > 0).length / list.length) * 100) : 0;
  };
  const tile = 'flex items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 text-sm font-semibold text-ink hover:border-gold';
  const nextLocked = pool.weeks.find((w) => !w.open);
  return (
    <div className="max-w-3xl">
      <Link href="/dashboard/practice" className="text-sm font-semibold text-tan hover:text-ink">
        ← Practice
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-ink">{course.title}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-ink px-4 py-2 font-semibold text-white">{st.days > 0 ? `🔥 ${T.practice.streak(st.days)}` : T.practice.noStreak}</span>
        {nextLocked && <span className="text-sm text-ink/60">Week {nextLocked.n} {pool.access.week(nextLocked.n).reason === 'not_yet' ? `opens ${day(pool.access.week(nextLocked.n).opensAt)}` : 'needs access'}</span>}
      </div>

      <Link href={`${base}?mode=daily`} className="mt-6 flex items-center justify-between rounded-3xl bg-gold px-6 py-5 text-ink">
        <span>
          <span className="block font-serif text-2xl font-semibold">{T.practice.daily}</span>
          <span className="text-sm">{due ? `${due} items · ${T.practice.dailyHint}` : 'Open a lesson first, then come back.'}</span>
        </span>
        <span className="text-2xl" aria-hidden>
          →
        </span>
      </Link>

      <div className="mt-8 space-y-6">
        {open
          .slice()
          .reverse()
          .map((w) => {
            const items = pool.items.filter((i) => i.week === w.n);
            const quizN = items.filter((i) => i.kind === 'q').length;
            const cardN = items.filter((i) => i.kind === 'g').length;
            const tasks = items.filter((i) => i.kind === 't');
            const p = progress(w.n);
            return (
              <section key={w.n} className="rounded-3xl border border-border bg-card/40 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Week {w.n}: {w.title}
                  </h2>
                  <span className="text-sm font-semibold text-ink/60">{p}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                  <div className="h-full bg-gold" style={{ width: `${p}%` }} />
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {quizN > 0 && (
                    <Link href={`${base}?mode=quiz&week=${w.n}`} className={tile}>
                      {T.practice.quizzes} <span className="font-normal text-ink/55">{quizN} questions →</span>
                    </Link>
                  )}
                  {cardN > 0 && (
                    <Link href={`${base}?mode=cards&week=${w.n}`} className={tile}>
                      {T.practice.flashcards} <span className="font-normal text-ink/55">{cardN} words →</span>
                    </Link>
                  )}
                  <Link href={`${base}?mode=tutor&week=${w.n}`} className={tile}>
                    {T.practice.tutor} <span aria-hidden>→</span>
                  </Link>
                  {quizN >= 5 && (
                    <Link href={`${base}?mode=challenge&week=${w.n}`} className={tile}>
                      {T.practice.challenge} <span className="font-normal text-ink/55">{passed(w.n) ? 'Passed ✓' : 'Not yet →'}</span>
                    </Link>
                  )}
                </div>
                {tasks.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-semibold text-ink/70">{T.practice.handsOn}</p>
                    <ul className="space-y-2">
                      {tasks.map((t) => (
                        <li key={t.key} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm">
                          <span>{t.lesson}</span>
                          <TaskDone courseId={course.id} href={`/learn/${t.slug}#practice`} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            );
          })}
        {!open.length && <p className="text-ink/60">Your first week opens when you join the course.</p>}
      </div>
    </div>
  );
}
