import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { EnrollAndStartButton } from '@/components/programs/EnrollAndStartButton';
import { ProgramSyllabus } from '@/components/programs/ProgramSyllabus';
import { ProgressRing, LessonTypeIcon } from '@/components/learn/LessonType';
import { Icon, Rays } from '@/components/site/blocks';
import { courseOrder } from '@/lib/learn/progress';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await createAdminClient().from('courses').select('title, tagline').eq('slug', slug).maybeSingle();
  return data ? { title: `${data.title} course`, description: data.tagline ?? undefined, alternates: { canonical: `/programs/${slug}` } } : {};
}

export default async function ProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createAdminClient();

  const { data: course } = await supabase
    .from('courses')
    .select('id, title, description, tagline, difficulty_level')
    .eq('slug', slug)
    .eq('status', 'live')
    .maybeSingle();
  if (!course) notFound();

  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();

  const [{ weeks, flat }, { data: completions }, { data: enrollment }, { data: videoNodes }] = await Promise.all([
    courseOrder(supabase, course.id),
    user ? supabase.from('lesson_completions').select('node_id').eq('user_id', user.id) : Promise.resolve({ data: [] as { node_id: string }[] }),
    user ? supabase.from('enrollments').select('last_viewed_node_id').eq('user_id', user.id).eq('course_id', course.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('curriculum_nodes').select('id').eq('course_id', course.id).not('video_url', 'is', null),
  ]);

  const completedSet = new Set((completions ?? []).map((c) => c.node_id));
  const courseDone = flat.filter((n) => completedSet.has(n.id)).length;
  const pct = flat.length ? Math.round((courseDone / flat.length) * 100) : 0;
  const lockedIds = user ? flat.filter((_, i) => flat.slice(0, i).some((e) => !completedSet.has(e.id))).map((n) => n.id) : [];
  // Where to pick up: the first lesson not yet done (that is what's unlocked next).
  const nextUp = flat.find((n) => !completedSet.has(n.id)) ?? flat[flat.length - 1];
  const enrolled = Boolean(enrollment);

  const nodesByWeek: Record<string, typeof flat> = {};
  for (const n of flat) if (n.week_id) (nodesByWeek[n.week_id] ??= []).push(n);
  const teachingWeeks = weeks.filter((w) => !w.is_final_assessment);
  const counts = flat.reduce<Record<string, number>>((a, n) => ((a[n.lesson_type] = (a[n.lesson_type] ?? 0) + 1), a), {});

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Header */}
        <section className="relative overflow-hidden bg-ink text-white">
          <Rays className="pointer-events-none absolute -right-28 -top-28 h-[440px] w-[440px] opacity-[0.14]" />
          <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:px-8 lg:pt-14">
            <div>
              <Link href="/programs" className="inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white">
                <Icon name="arrow" className="h-4 w-4 rotate-180" /> Course library
              </Link>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Course · {course.difficulty_level}</p>
              <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.08] sm:text-5xl">{course.title}</h1>
              {course.tagline && <p className="mt-4 text-xl text-white/80">{course.tagline}</p>}
              <div className="mt-6 flex flex-wrap gap-2 text-sm">
                {[
                  `${teachingWeeks.length} weeks${weeks.some((w) => w.is_final_assessment) ? ' + final' : ''}`,
                  `${flat.length} lessons`,
                  ...(videoNodes?.length ? [`${videoNodes.length} videos`] : []),
                  ...(counts.quiz ? [`${counts.quiz} quizzes`] : []),
                  'AI tutor + live classes',
                ].map((c) => (
                  <span key={c} className="rounded-full bg-white/10 px-3 py-1.5 text-white/85">
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {/* Action card */}
            <div className="self-end rounded-[1.75rem] bg-white p-6 text-ink shadow-xl sm:p-7">
              {enrolled ? (
                <>
                  <div className="flex items-center gap-4">
                    <ProgressRing pct={pct} />
                    <div>
                      <p className="font-serif text-xl font-semibold">Your progress</p>
                      <p className="text-sm text-ink/60">
                        {courseDone} of {flat.length} lessons complete
                      </p>
                    </div>
                  </div>
                  {nextUp && (
                    <Link href={`/learn/${nextUp.slug}`} className="mt-6 flex items-center gap-3 rounded-2xl bg-gold p-4 font-semibold text-ink hover:bg-amber hover:text-white">
                      <LessonTypeIcon type={nextUp.lesson_type} className="h-5 w-5 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold uppercase tracking-wide opacity-70">{pct === 100 ? 'Review' : 'Continue'}</span>
                        <span className="block truncate">{nextUp.title}</span>
                      </span>
                      <Icon name="arrow" className="h-5 w-5 shrink-0" />
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <p className="font-serif text-xl font-semibold">Start learning today</p>
                  <p className="mt-1 text-sm text-ink/60">Learn step by step with an AI tutor that explains, asks questions and checks your work.</p>
                  <p className="mt-3 rounded-2xl bg-card px-4 py-3 text-sm text-ink">
                    <b>US$50 Jua fee</b> (about KES 6,500) opens every course · <b>first 2 weeks free</b>. Jua Foundation Scholarships cover all, 80% or 50%.{' '}
                    <a href="/financial-aid" className="font-semibold text-tan underline">
                      Scholarships
                    </a>
                  </p>
                  {flat[0] && (
                    <EnrollAndStartButton
                      courseId={course.id}
                      firstLessonHref={`/learn/${flat[0].slug}`}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3.5 font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-60"
                    />
                  )}
                  <p className="mt-3 text-center text-xs text-ink/45">
                    Already started?{' '}
                    <Link href="/login" className="font-semibold text-tan hover:text-ink">
                      Sign in
                    </Link>
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_340px] lg:px-8">
          <div className="min-w-0">
            <h2 className="font-serif text-2xl font-semibold text-ink">Course outline</h2>
            <p className="mb-6 mt-1 text-ink/60">Each lesson opens once the one before it is done, so every step is learned before the next.</p>
            {weeks.length > 0 && (
              <ProgramSyllabus weeks={weeks} nodesByWeek={nodesByWeek} completedIds={[...completedSet]} lockedIds={lockedIds} currentId={enrolled ? nextUp?.id : null} />
            )}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-border bg-white p-6">
              <h2 className="font-serif text-lg font-semibold text-ink">About this course</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{course.description}</p>
            </div>
            {teachingWeeks.length > 0 && (
              <div className="rounded-3xl border border-border bg-card p-6">
                <h2 className="font-serif text-lg font-semibold text-ink">What you&rsquo;ll learn</h2>
                <ul className="mt-3 space-y-2.5">
                  {teachingWeeks.slice(0, 8).map((w) => (
                    <li key={w.id} className="flex gap-2.5 text-sm text-ink/80">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                      {w.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
