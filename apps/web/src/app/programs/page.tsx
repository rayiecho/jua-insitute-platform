import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ProgramCard } from '@/components/programs/ProgramCard';
import { ButtonLink, CtaBand, Icon, PageHero, SectionTitle } from "@/components/site/blocks";
import { CONFIRM, SITE } from '@/content/site';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Programs · Jua Institute',
  description: 'Hub learning with an AI tutor, live now in Ogwedhi village. A voice tutor on basic phones and a skills rebuild for university students are coming soon.',
};

export default async function ProgramsPage() {
  const supabase = createAdminClient();
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();

  const [{ data: enrollments }, { data: courses }, { data: nodes }, { data: weeks }] = await Promise.all([
    user ? supabase.from('enrollments').select('course_id').eq('user_id', user.id) : Promise.resolve({ data: [] as { course_id: string }[] }),
    supabase.from('courses').select('id, title, description, tagline, difficulty_level, status, slug').order('created_at', { ascending: true }),
    supabase.from('curriculum_nodes').select('course_id'),
    supabase.from('course_weeks').select('course_id, week_number, title, is_final_assessment').order('week_number', { ascending: true }),
  ]);
  const enrolled = new Set((enrollments ?? []).map((e) => e.course_id));
  const lessonCounts = new Map<string, number>();
  for (const n of nodes ?? []) lessonCounts.set(n.course_id, (lessonCounts.get(n.course_id) ?? 0) + 1);
  const weeksByCourse = new Map<string, { weekNumber: number; title: string; isFinal: boolean }[]>();
  for (const w of weeks ?? []) {
    const list = weeksByCourse.get(w.course_id) ?? [];
    list.push({ weekNumber: w.week_number, title: w.title, isFinal: w.is_final_assessment });
    weeksByCourse.set(w.course_id, list);
  }
  const library = (courses ?? [])
    .filter((c) => c.status === 'live')
    .map((c) => ({ ...c, lessonCount: lessonCounts.get(c.id) ?? 0, weeks: weeksByCourse.get(c.id) ?? [] }));

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Programs"
          title="One program running today. Two more on the way."
          intro="Everything starts at the hub: short, focused sessions with an AI tutor, on our computers, in the learner's own village."
        />

        {/* Live program */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <article className="overflow-hidden rounded-[2rem] border border-gold/60 bg-white shadow-sm lg:grid lg:grid-cols-[1.1fr_1fr]">
              <div className="p-8 sm:p-12">
                <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-ink">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber" /> Live now
                </span>
                <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">Hub learning with the AI tutor</h2>
                <p className="mt-4 text-lg leading-relaxed text-ink/70">
                  Learners walk into a Jua hub, log in on our computers and learn with an AI tutor that explains, asks questions and runs live classes.
                </p>
                <div className="mt-8">
                  <ButtonLink href="/hubs" tone="dark">
                    Visit our first hub <Icon name="arrow" className="h-4 w-4" />
                  </ButtonLink>
                </div>
              </div>
              <dl className="grid gap-px bg-border sm:grid-cols-2">
                {[
                  ['users', 'Who', 'Young people and adults in the village, from school pupils to school leavers and small traders.'],
                  ['pin', 'Where', 'At a Jua hub, on our computers.'],
                  ['clock', 'How', `Short ${SITE.hub.sessionMinutes}-minute sessions on the Jua learning app, with an AI tutor that explains, asks questions and runs live classes.`],
                  ['grow', 'What they learn', CONFIRM.subjects.show ? CONFIRM.subjects.value : 'Digital skills, study support and practical skills for work and business.'],
                  ['heart', 'Cost', 'Free while we test the program.'],
                ].map(([icon, k, v]) => (
                  <div key={k} className="bg-card p-6 last:sm:col-span-2">
                    <dt className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-tan">
                      <Icon name={icon} className="h-4 w-4" /> {k}
                    </dt>
                    <dd className="mt-2 leading-relaxed text-ink/80">{v}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </Reveal>

          {/* Coming soon */}
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Reveal delay={80}>
              <article className="h-full rounded-[2rem] border border-border bg-white p-8 sm:p-10">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-gold">
                    <Icon name="phone" />
                  </span>
                  <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-semibold text-ink/60">Coming soon</span>
                </div>
                <h3 className="mt-6 font-serif text-2xl font-semibold text-ink">Voice AI tutor on basic phones</h3>
                <ul className="mt-4 space-y-2 text-ink/75">
                  <li className="flex gap-2">
                    <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                    Learn by talking to an AI tutor on any phone, no smartphone or internet bundle needed.
                  </li>
                  <li className="flex gap-2">
                    <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                    For learners who live too far from a hub.
                  </li>
                  {CONFIRM.voiceTutorPrice.show && (
                    <li className="flex gap-2">
                      <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                      Planned price: {CONFIRM.voiceTutorPrice.value}.
                    </li>
                  )}
                </ul>
              </article>
            </Reveal>
            <Reveal delay={160}>
              <article className="h-full rounded-[2rem] border border-border bg-white p-8 sm:p-10">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-gold">
                    <Icon name="compass" />
                  </span>
                  <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-semibold text-ink/60">Coming soon</span>
                </div>
                <h3 className="mt-6 font-serif text-2xl font-semibold text-ink">Skills rebuild for university students</h3>
                <ul className="mt-4 space-y-2 text-ink/75">
                  <li className="flex gap-2">
                    <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                    For university students who want to rebuild key skills.
                  </li>
                  <li className="flex gap-2">
                    <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                    Starts with a short diagnostic test, then a personal learning path based on the results.
                  </li>
                </ul>
              </article>
            </Reveal>
          </div>
        </section>

        {/* The course library inside the app */}
        {library.length > 0 && (
          <section className="border-t border-border bg-card">
            <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <SectionTitle
                  eyebrow="Inside the Jua learning app"
                  title="The course library"
                  intro="Learners work through these courses with the AI tutor, step by step. Open any course to see its full syllabus."
                />
                <Reveal>
                  <a href="/assess" className="inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
                    Not sure where to start? Take the placement check <Icon name="arrow" className="h-4 w-4" />
                  </a>
                </Reveal>
              </div>
              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {library.map((p, i) => (
                  <Reveal key={p.id} delay={(i % 4) * 70}>
                    <ProgramCard program={p} enrolled={enrolled.has(p.id)} />
                  </Reveal>
                ))}
              </div>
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
      </main>
    </>
  );
}

