import Image from 'next/image';
import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, CtaBand, Icon, PageHero, Rays, SectionTitle } from '@/components/site/blocks';
import { SITE } from '@/content/site';
import { courseOrder } from '@/lib/learn/progress';
import { JsonLd, courseJsonLd } from '@/lib/seo';
import { courseLook, orderCourses } from '@/content/courses';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Programs: courses in computers, work tools, websites, phones, AI and English',
  description: 'Six courses, one path: start with IT Fundamentals, then Google Workspace or Web Basics, with everyday courses on phones, mobile money and safety, AI for everyday life, and English Level 1.',
};

/** A colour and app letter for each Workspace week, from its title. */
function weekApp(title: string) {
  const t = title.toLowerCase();
  if (/drive|account/.test(t)) return { c: '#1a73e8', l: 'Drive' };
  if (/doc|cv/.test(t)) return { c: '#4285f4', l: 'Docs' };
  if (/slide/.test(t)) return { c: '#f4b400', l: 'Slides' };
  if (/gmail|calendar/.test(t)) return { c: '#d93025', l: 'Gmail' };
  if (/form/.test(t)) return { c: '#7248b9', l: 'Forms' };
  if (/capstone|project/.test(t)) return { c: '#C97A2B', l: 'Project' };
  return { c: '#0f9d58', l: 'Sheets' };
}

export default async function ProgramsPage() {
  const supabase = createAdminClient();
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();

  // Every live course, in path order (src/content/courses.ts); a new course appears once it is live.
  const { data: rows } = await supabase.from('courses').select('id, slug, title, tagline, description, status').eq('status', 'live');
  const courses = await Promise.all(
    orderCourses(rows ?? []).map(async (c, idx) => {
      if (!c.slug) return null;
      const p = courseLook(c.slug, idx);
      const [order, { data: blocks }, { data: enrollment }] = await Promise.all([
        courseOrder(supabase, c.id),
        supabase.from('curriculum_nodes').select('blocks, video_url').eq('course_id', c.id).not('external_id', 'is', null).neq('content_status', 'draft'),
        user ? supabase.from('enrollments').select('id').eq('user_id', user.id).eq('course_id', c.id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      const byWeek = new Map<string, typeof order.flat>();
      for (const n of order.flat) if (n.week_id) byWeek.set(n.week_id, [...(byWeek.get(n.week_id) ?? []), n]);
      const teaching = order.weeks.filter((w) => !w.is_final_assessment);
      const list = (blocks ?? []) as { blocks: { type: string }[] | null; video_url: string | null }[];
      return {
        ...p,
        course: c,
        weeks: order.weeks,
        byWeek,
        openWeeks: order.weeks.filter((w) => (byWeek.get(w.id) ?? []).length),
        comingWeeks: order.weeks.filter((w) => !(byWeek.get(w.id) ?? []).length),
        teachingCount: teaching.length,
        hasFinal: order.weeks.some((w) => w.is_final_assessment),
        lessons: order.flat.length,
        practice: list.reduce((n, r) => n + (r.blocks ?? []).filter((b) => b.type === 'try').length, 0),
        videos: list.filter((r) => r.video_url).length,
        enrolled: Boolean(enrollment),
      };
    }),
  );
  const live = courses.filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {live.map((c) => (
          <JsonLd key={c.slug} data={courseJsonLd({ slug: c.slug, title: c.course.title, description: c.course.description, weeks: c.weeks.length })} />
        ))}
        <PageHero
          eyebrow="Programs"
          title={`${["No", "One", "Two", "Three", "Four", "Five", "Six"][live.length] ?? live.length} course${live.length === 1 ? "" : "s"}. One path from your first click to real work.`}
          intro="Start with IT Fundamentals, even if you have never touched a computer. Then go further for work, or learn everyday skills alongside. Pick a course to see what you will learn."
        >
          {/* Every course at a glance; each jumps to its full outline below. */}
          <nav aria-label="Our courses" className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {live.map((c) => (
              <a
                key={c.slug}
                href={`#${c.anchor}`}
                className="group flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 transition hover:-translate-y-0.5 hover:border-gold/60 hover:bg-white/[0.1]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold text-ink">
                  <Icon name={c.icon} className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-gold">{c.step}</span>
                  <span className="mt-0.5 block font-serif text-lg font-semibold leading-snug text-white">{c.course.title}</span>
                  {c.short && <span className="mt-1 hidden text-sm sm:block leading-snug text-white/65">{c.short}</span>}
                  <span className="mt-2 block text-xs text-white/50">
                    {c.weeks.length} weeks · {c.lessons} lessons{c.enrolled ? ' · You are enrolled' : ''}
                  </span>
                </span>
                <span className="mt-1 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-gold" aria-hidden>
                  →
                </span>
              </a>
            ))}
          </nav>
        </PageHero>

        {/* The path: step 1 → step 2 */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2">
            {live.map((c, i) => (
              <Reveal key={c.slug} delay={i * 100}>
                <article className={`relative flex h-full flex-col overflow-hidden rounded-[2rem] border bg-white shadow-sm ${i === 0 ? 'border-gold/70' : 'border-border'}`}>
                  <div className="relative aspect-[16/9] bg-card">
                    {c.cover ? (
                      <Image src={c.cover} alt={c.coverAlt} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" priority={i === 0} />
                    ) : (
                      // Until a cover picture is made: the Jua sun on the brand colours.
                      <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-ink via-ink to-amber">
                        <Rays className="absolute -bottom-24 -right-16 h-80 w-80 opacity-60" />
                      </div>
                    )}
                    <span className={`absolute left-5 top-5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${i === 0 ? 'bg-gold text-ink' : 'bg-ink text-gold'}`}>{c.step}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-7 sm:p-9">
                    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-ink">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-amber" /> Open now
                    </span>
                    <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink">{c.course.title}</h2>
                    {c.course.tagline && <p className="mt-2 text-lg text-ink/75">{c.course.tagline}</p>}
                    <p className="mt-3 leading-relaxed text-ink/65">{c.course.description}</p>
                    <ul className="mt-5 flex flex-wrap gap-2 text-sm">
                      {[
                        `${c.teachingCount} weeks${c.hasFinal ? ' + final project' : ''}`,
                        c.comingWeeks.length ? `${c.openWeeks.length} weeks open now (${c.lessons} lessons)` : `${c.lessons} lessons`,
                        ...(c.practice ? [`${c.practice} hands-on practices`] : []),
                        ...(c.videos ? [`${c.videos} lesson videos`] : []),
                      ].map((x) => (
                        <li key={x} className="rounded-full bg-card px-3 py-1.5 text-ink/80 ring-1 ring-border">
                          {x}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-wrap items-center gap-4 pt-7">
                      <ButtonLink href={`/programs/${c.slug}`} tone={i === 0 ? 'dark' : 'gold'}>
                        {c.enrolled ? 'Continue learning' : i === 0 ? 'Start here' : 'See the course'} <Icon name="arrow" className="h-4 w-4" />
                      </ButtonLink>
                      <a href={`#${c.anchor}`} className="font-semibold text-tan hover:text-ink">
                        Week by week ↓
                      </a>
                    </div>
                  </div>
                  {i === 0 && live.length > 1 && (
                    <span aria-hidden className="absolute -right-5 top-1/3 z-10 hidden h-10 w-10 items-center justify-center rounded-full bg-gold text-xl font-bold text-ink shadow lg:flex">
                      →
                    </span>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-ink/60">
            One Jua fee of US$50 opens every course, and the first 2 weeks are free. Jua Foundation Scholarships cover all, 80% or 50% of it:{' '}
            <a href="/financial-aid" className="font-semibold text-tan underline">
              scholarships
            </a>
            . Learners who already use a computer well can start with Google Workspace.
          </p>
        </section>

        {/* How a lesson works */}
        <section className="border-y border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <SectionTitle eyebrow="How learning works" title="Learn it, try it, prove it." />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['pin', 'At the hub', `Short ${SITE.hub.sessionMinutes}-minute sessions on our computers, in your own village, with a facilitator nearby.`],
                ['play', 'Watch and read', 'Every lesson has a short narrated video that shows each click, simple words, pictures and a Swahili meaning for new words.'],
                ['grow', 'Practise for real', 'Hands-on practice inside each lesson: spot the scam, send an email, make a folder in Drive, add up the duka stock in Sheets, build a presentation.'],
                ['check', 'See your growth', 'A starting test and a check-up show how far you have come, and your typing speed grows week by week.'],
              ].map(([icon, title, text], i) => (
                <Reveal key={title} delay={i * 70}>
                  <div className="h-full rounded-3xl bg-white p-6 ring-1 ring-border">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-gold">
                      <Icon name={icon} className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-serif text-xl font-semibold text-ink">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/70">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-sm text-ink/60">An AI tutor explains, answers questions and runs live classes all the way through.</p>
          </div>
        </section>

        {/* Week by week, for each course */}
        {live.map((c, ci) => (
          <section key={c.slug} id={c.anchor} className={`scroll-mt-24 ${ci % 2 ? 'border-y border-border bg-card/60' : ''}`}>
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              <SectionTitle eyebrow={c.step} title={`${c.course.title}, week by week`} intro={c.comingWeeks.length ? 'The first weeks are open now. Each lesson opens once the one before it is done.' : 'Each lesson opens once the one before it is done.'} />
              <div className={`mt-10 grid gap-5 ${Object.keys(c.weekCovers).length ? 'md:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {c.openWeeks.map((w, i) => {
                  const lessons = c.byWeek.get(w.id) ?? [];
                  const cover = c.weekCovers[w.week_number];
                  const app = weekApp(w.title);
                  return (
                    <Reveal key={w.id} delay={(i % 3) * 70}>
                      <article className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-border bg-white">
                        {cover ? (
                          <div className="relative h-40">
                            <Image src={cover} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
                            <span className="absolute left-5 top-5 rounded-full bg-ink px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold">Week {w.week_number}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 px-6 pt-6">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ background: w.is_final_assessment ? '#17140F' : app.c }}>
                              {w.is_final_assessment ? '★' : w.week_number}
                            </span>
                            <span className="text-xs font-bold uppercase tracking-[0.14em] text-tan">{w.is_final_assessment ? 'Final project' : `Week ${w.week_number} · ${app.l}`}</span>
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-6 pt-4">
                          <h3 className="font-serif text-xl font-semibold text-ink">{w.title}</h3>
                          {w.summary && <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{w.summary}</p>}
                          <ol className="mt-4 space-y-1.5">
                            {lessons.map((l) => (
                              <li key={l.id} className="flex items-start gap-2.5 text-sm text-ink/85">
                                <Icon name={l.lesson_type === 'quiz' ? 'check' : 'arrow'} className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                                {l.title}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
              {c.comingWeeks.length > 0 && (
                <Reveal>
                  <div className="mt-8 rounded-[1.5rem] border border-dashed border-border bg-card/60 p-6 sm:p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h3 className="font-serif text-2xl font-semibold text-ink">
                        Weeks {c.comingWeeks[0].week_number} to {c.comingWeeks.at(-1)!.week_number}{c.later ? `: ${c.later}` : ''}
                      </h3>
                      <span className="rounded-full bg-ink/5 px-3 py-1 text-xs font-semibold text-ink/60">Being written · open as learners reach them</span>
                    </div>
                    <ol className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {c.comingWeeks.map((w) => (
                        <li key={w.id} className="flex gap-3 text-sm text-ink/75">
                          <span className="w-7 shrink-0 font-serif font-semibold text-tan">{w.is_final_assessment ? '★' : w.week_number}</span>
                          {w.title}
                        </li>
                      ))}
                    </ol>
                  </div>
                </Reveal>
              )}
              <div className="mt-8">
                <ButtonLink href={`/programs/${c.slug}`}>{c.enrolled ? 'Continue learning' : `Start ${c.course.title}`}</ButtonLink>
              </div>
            </div>
          </section>
        ))}

        <CtaBand
          title="Want Jua in your school or community?"
          text="Talk to us. We will work out together how Jua can reach your learners."
          actions={
            <>
              <ButtonLink href="/contact" tone="dark">
                Talk to us
              </ButtonLink>
              <ButtonLink href="/hubs#request" tone="outline">
                Request a hub
              </ButtonLink>
            </>
          }
        />
        {!live.length && (
          <p className="pb-10 text-center text-ink/60">
            Our courses are being updated. <Link href="/contact">Contact us</Link> to hear when they open.
          </p>
        )}
      </main>
    </>
  );
}
