import Image from 'next/image';
import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { WaitlistForm } from '@/components/programs/WaitlistForm';
import { ButtonLink, CtaBand, Icon, PageHero, SectionTitle } from '@/components/site/blocks';
import { SITE } from '@/content/site';
import { courseOrder } from '@/lib/learn/progress';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Programs · Jua Institute',
  description: 'IT Fundamentals: from never touching a computer to real IT support skills, at a Jua hub with an AI tutor. Google Workspace is coming next.',
};

const LIVE_SLUG = 'it-program';
const NEXT_SLUG = 'google-workspace';
/** Week cover pictures. */
const WEEK_COVER: Record<number, string> = { 1: '/programs/it/week-01.webp', 2: '/programs/it/week-02.webp', 3: '/programs/it/week-03.webp', 4: '/programs/it/week-04.webp' };

export default async function ProgramsPage() {
  const supabase = createAdminClient();
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();

  const { data: courses } = await supabase.from('courses').select('id, slug, title, tagline, description, status').in('slug', [LIVE_SLUG, NEXT_SLUG]);
  const live = courses?.find((c) => c.slug === LIVE_SLUG && c.status === 'live');
  const next = courses?.find((c) => c.slug === NEXT_SLUG);

  const [order, { data: blocksRows }, { data: enrollment }, nextWeeks] = await Promise.all([
    live ? courseOrder(supabase, live.id) : Promise.resolve({ weeks: [], flat: [] }),
    live ? supabase.from('curriculum_nodes').select('blocks, video_url').eq('course_id', live.id).not('external_id', 'is', null).neq('content_status', 'draft') : Promise.resolve({ data: [] }),
    user && live ? supabase.from('enrollments').select('id').eq('user_id', user.id).eq('course_id', live.id).maybeSingle() : Promise.resolve({ data: null }),
    next ? supabase.from('course_weeks').select('id', { count: 'exact', head: true }).eq('course_id', next.id).eq('is_final_assessment', false) : Promise.resolve({ count: 0 }),
  ]);

  const { weeks, flat } = order;
  const teachingWeeks = weeks.filter((w) => !w.is_final_assessment);
  const byWeek = new Map<string, typeof flat>();
  for (const n of flat) if (n.week_id) byWeek.set(n.week_id, [...(byWeek.get(n.week_id) ?? []), n]);
  const openWeeks = teachingWeeks.filter((w) => (byWeek.get(w.id) ?? []).length > 0);
  const comingWeeks = weeks.filter((w) => !(byWeek.get(w.id) ?? []).length);
  const rows = (blocksRows ?? []) as { blocks: { type: string }[] | null; video_url: string | null }[];
  const practice = rows.reduce((n, r) => n + (r.blocks ?? []).filter((b) => b.type === 'try').length, 0);
  const videos = rows.filter((r) => r.video_url).length;
  const startHref = live ? `/programs/${live.slug}` : '/contact';

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Programs"
          title="Start with IT Fundamentals."
          intro="Our first course takes someone who has never touched a computer to confident, everyday use, and on towards real IT support skills. Google Workspace comes next."
        />

        {live && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <Reveal>
              <article className="overflow-hidden rounded-[2rem] border border-gold/60 bg-white shadow-sm lg:grid lg:grid-cols-[1.15fr_1fr]">
                <div className="p-8 sm:p-12">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-ink">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-amber" /> Open now
                    </span>
                    <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-semibold text-ink/60">Beginner · no experience needed</span>
                  </div>
                  <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">{live.title}</h2>
                  {live.tagline && <p className="mt-3 text-xl text-ink/80">{live.tagline}</p>}
                  <p className="mt-4 leading-relaxed text-ink/70">{live.description}</p>
                  <ul className="mt-6 flex flex-wrap gap-2 text-sm">
                    {[
                      `${teachingWeeks.length} weeks + final project`,
                      `${openWeeks.length} weeks open now (${flat.length} lessons)`,
                      ...(practice ? [`${practice} hands-on practice exercises`] : []),
                      ...(videos ? [`${videos} lesson videos`] : []),
                      'Free while we test',
                    ].map((c) => (
                      <li key={c} className="rounded-full bg-card px-3 py-1.5 text-ink/80 ring-1 ring-border">
                        {c}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <ButtonLink href={startHref} tone="dark">
                      {enrollment ? 'Continue learning' : 'See the course and start'} <Icon name="arrow" className="h-4 w-4" />
                    </ButtonLink>
                    <a href="#weeks" className="font-semibold text-tan hover:text-ink">
                      Week by week ↓
                    </a>
                  </div>
                </div>
                <div className="relative min-h-[260px] bg-white">
                  <Image src="/programs/it/cover.webp" alt="Learners of all ages at a Jua hub, working on computers while a facilitator helps" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-contain object-bottom p-4" priority />
                </div>
              </article>
            </Reveal>
          </section>
        )}

        {/* How a lesson works */}
        <section className="border-y border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <SectionTitle eyebrow="How learning works" title="Learn it, try it, prove it." />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['pin', 'At the hub', `Short ${SITE.hub.sessionMinutes}-minute sessions on our computers, in your own village, with a facilitator nearby.`],
                ['play', 'Watch and read', 'Every lesson has a short narrated video, simple words, pictures and a Swahili meaning for new words.'],
                ['grow', 'Practise for real', 'Hands-on exercises inside each lesson: label the computer, catch the falling balloons with the mouse, spot the scam, send a real-looking email.'],
                ['check', 'See your growth', 'A starting test on day one and a check-up in week 4 show exactly how far you have come, including your typing speed.'],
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

        {/* Week by week */}
        {live && (
          <section id="weeks" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionTitle eyebrow="IT Fundamentals" title="Week by week" intro="The first four weeks are open now. Each lesson opens once the one before it is done." />
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {openWeeks.map((w, i) => {
                const lessons = byWeek.get(w.id) ?? [];
                const cover = WEEK_COVER[w.week_number];
                return (
                  <Reveal key={w.id} delay={(i % 2) * 80}>
                    <article className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border bg-white">
                      <div className="relative h-40 bg-gradient-to-br from-gold/30 via-card to-white">
                        {cover ? (
                          <Image src={cover} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
                        ) : (
                          <Icon name="globe" className="absolute bottom-5 right-6 h-16 w-16 text-amber/40" />
                        )}
                        <span className="absolute left-5 top-5 rounded-full bg-ink px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold">Week {w.week_number}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-6">
                        <h3 className="font-serif text-2xl font-semibold text-ink">{w.title}</h3>
                        {w.summary && <p className="mt-2 text-sm leading-relaxed text-ink/65">{w.summary}</p>}
                        <ol className="mt-4 space-y-2">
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

            {comingWeeks.length > 0 && (
              <Reveal>
                <div className="mt-10 rounded-[1.75rem] border border-dashed border-border bg-card/60 p-6 sm:p-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-serif text-2xl font-semibold text-ink">
                      Weeks {comingWeeks[0].week_number} to {comingWeeks.at(-1)!.week_number}: towards IT support
                    </h3>
                    <span className="rounded-full bg-ink/5 px-3 py-1 text-xs font-semibold text-ink/60">Being written · open as learners reach them</span>
                  </div>
                  <ol className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {comingWeeks.map((w) => (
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
              <ButtonLink href={startHref}>{enrollment ? 'Continue learning' : 'Start week 1'}</ButtonLink>
            </div>
          </section>
        )}

        {/* Coming next */}
        {next && (
          <section className="border-t border-border bg-card">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <Reveal>
                <article className="grid gap-8 rounded-[2rem] border border-border bg-white p-8 sm:p-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-gold">
                        <Icon name="grid" className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-semibold text-ink/60">Coming next</span>
                    </div>
                    <h2 className="mt-5 font-serif text-3xl font-semibold text-ink">{next.title}</h2>
                    {next.tagline && <p className="mt-2 text-lg text-ink/75">{next.tagline}</p>}
                    <p className="mt-3 leading-relaxed text-ink/65">
                      For learners who finish IT Fundamentals: Gmail, Docs, Sheets, Drive and Slides for school, work and small business
                      {nextWeeks.count ? `, over about ${nextWeeks.count} weeks` : ''}.
                    </p>
                  </div>
                  <div className="rounded-3xl bg-card p-6">
                    <p className="font-semibold text-ink">Tell me when it opens</p>
                    <p className="mb-3 mt-1 text-sm text-ink/60">Leave your email and we will write to you once, when it starts.</p>
                    <WaitlistForm courseId={next.id} />
                  </div>
                </article>
              </Reveal>
            </div>
          </section>
        )}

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
        {!live && (
          <p className="pb-10 text-center text-ink/60">
            Our courses are being updated. <Link href="/contact">Contact us</Link> to hear when they open.
          </p>
        )}
      </main>
    </>
  );
}
