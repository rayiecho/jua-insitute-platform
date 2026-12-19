import Image from 'next/image';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, CtaBand, Eyebrow, Icon, PageHero, SectionTitle } from '@/components/site/blocks';
import { BELIEFS, CONFIRM, SITE } from '@/content/site';
import { FounderName, FounderPhoto } from '@/components/site/Founder';
import { HONESTY, Positioning } from '@/components/site/Positioning';
import { IntroVideo, type IntroVideoData } from '@/components/site/IntroVideo';
import intro from '@/content/intro-video.json';
import { createAdminClient } from '@/lib/supabase/admin';
import { ScanToJoin } from '@/components/site/ScanToJoin';
import { siteSettings } from '@/lib/site-settings';
import { OurTutors } from '@/components/site/OurTutors';

export const metadata = {
  title: 'Our story',
  description: 'Why Jua exists: learning that comes to the village. No trip to town, no internet bundle, no heavy device.',
};

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  // The intro video (old model) and the team are hidden for now: Admin → Public site.
  const admin = createAdminClient();
  const [site, { data: tutors }] = await Promise.all([siteSettings(admin), admin.from('programme_tutors').select('programme_slug').in('status', ['certified', 'live'])]);
  const certified = (tutors ?? []).map((t) => t.programme_slug as string);
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero eyebrow="Our story" title="Learning that comes to the village." />

        {/* The intro video: what Jua is, what you get, the founder and the vision */}
        {site.show_intro_video && (intro as IntroVideoData).chapters.length > 0 && (
          <section id="intro-video" className="scroll-mt-24 border-b border-border bg-card">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
              <Reveal>
                <Eyebrow>Watch · Jua in {Math.round((intro as IntroVideoData).seconds / 60)} minutes</Eyebrow>
                <h2 className="mb-8 mt-3 max-w-3xl font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">What Jua is, what you get, and where we are going.</h2>
              </Reveal>
              <IntroVideo data={intro as IntroVideoData} />
            </div>
          </section>
        )}

        {/* Why Jua exists */}
        <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-8">
          <div>
            <Reveal>
              <Eyebrow>Why Jua exists</Eyebrow>
            </Reveal>
            <div className="mt-6 space-y-6 font-serif text-xl leading-relaxed text-ink sm:text-2xl">
              <Reveal delay={60}>
                <p>
                  In Ogwedhi, 20 shillings buys about 250 MB of data. It&rsquo;s gone in minutes. For many young people here, that&rsquo;s a day&rsquo;s earnings spent on a
                  few minutes online.
                </p>
              </Reveal>
              <Reveal delay={120}>
                <p>
                  Most young people in the village have never owned a laptop. The few digital hubs that exist are in town, a costly trip away, and they expect learners to
                  bring their own computer.
                </p>
              </Reveal>
              <Reveal delay={180}>
                <p className="text-amber">
                  So Jua came to the village. In Ogwedhi, young people now walk into our learning hub, sit at a computer and learn digital skills with an AI tutor. No trip to
                  town, no internet bundle, no heavy device. Just learning, close to home.
                </p>
              </Reveal>
            </div>
            <Reveal delay={240}>
              <div className="mt-8 flex items-center gap-4 border-l-4 border-gold pl-4">
                <FounderPhoto className="h-14 w-14" />
                <p>
                  <FounderName className="block font-semibold text-ink" />
                  <span className="text-ink/60">{SITE.founder.role}</span>
                  <a href={`mailto:${SITE.founder.email}`} className="block text-sm font-semibold text-tan hover:text-ink">
                    {SITE.founder.email}
                  </a>
                </p>
              </div>
            </Reveal>
          </div>
          <Reveal delay={100}>
            <div className="sticky top-24 rounded-[2rem] bg-card p-8">
              <Image src="/brand/jua-logo.jpg" alt="Jua Institute logo" width={600} height={600} className="mx-auto w-56 rounded-2xl mix-blend-multiply" />
              <p className="mt-4 text-center text-ink/70">
                <span className="font-semibold text-ink">&ldquo;Jua&rdquo; means &ldquo;sun&rdquo; in Swahili.</span> Like the sun, learning should reach everyone, wherever they
                live.
              </p>
            </div>
          </Reveal>
        </section>

        {/* Who we are: Regan's positioning statement (full) */}
        <section id="who-we-are" className="scroll-mt-20 border-y border-border bg-card">
          <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
            <SectionTitle title="Who we are" />
            <Reveal delay={80}>
              <Positioning className="mt-8 space-y-5 text-lg leading-relaxed text-ink/80 sm:text-xl" />
            </Reveal>
            <p className="mt-8 text-sm italic text-ink/60">{HONESTY}</p>
          </div>
        </section>

        {/* Mission and vision */}
        <section className="bg-ink text-white">
          <div className={`mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:px-8 ${CONFIRM.vision.show ? 'md:grid-cols-2' : ''}`}>
            <Reveal>
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.04] p-8 sm:p-10">
                <Eyebrow light>Our mission</Eyebrow>
                <p className="mt-4 font-serif text-2xl leading-snug sm:text-3xl">
                  To give every young person in rural Africa access to quality learning and digital skills, close to home and at a price families can afford.
                </p>
              </div>
            </Reveal>
            {CONFIRM.vision.show && (
              <Reveal delay={100}>
                <div className="h-full rounded-3xl border border-white/10 bg-white/[0.04] p-8 sm:p-10">
                  <Eyebrow light>Our vision</Eyebrow>
                  <p className="mt-4 font-serif text-2xl leading-snug sm:text-3xl">{CONFIRM.vision.text}</p>
                  <p className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-gold px-5 py-3 font-semibold text-ink">
                    <span className="font-serif text-2xl">1,000</span> underserved villages across Africa by 2040
                  </p>
                </div>
              </Reveal>
            )}
          </div>
        </section>

        {/* What we believe */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="What we believe" title="Four ideas we build on." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {BELIEFS.map((b, i) => (
              <Reveal key={b} delay={i * 80}>
                <div className="flex h-full gap-4 rounded-3xl border border-border bg-white p-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/20 text-amber">
                    <Icon name="check" className="h-5 w-5" />
                  </span>
                  <p className="text-lg font-medium leading-snug text-ink">{b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Our AI tutors: the certified ones, from the database */}
        <OurTutors certified={certified} />

        {/* Team */}
        {site.show_team && (
        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <SectionTitle eyebrow="Team" title="The people behind Jua." />
            <div className="mt-10 grid max-w-4xl gap-5 sm:grid-cols-2">
              <Reveal>
                <div className="h-full overflow-hidden rounded-3xl border border-border bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SITE.founder.photo} alt={SITE.founder.name} className="aspect-[4/3] w-full object-cover" style={{ objectPosition: '58% 28%' }} />
                  <div className="p-7">
                    <h3 className="font-serif text-xl font-semibold text-ink">
                      <FounderName />
                    </h3>
                    <p className="font-medium text-tan">{SITE.founder.role}</p>
                    <p className="mt-2 text-ink/70">Software engineering student at African Leadership University, Kigali.</p>
                    <a href={SITE.founder.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-tan hover:text-ink">
                      Visit Regan&rsquo;s website <Icon name="arrow" className="h-4 w-4" />
                    </a>
                    <a href={`mailto:${SITE.founder.email}`} className="mt-2 block text-sm font-semibold text-tan hover:text-ink">
                      {SITE.founder.email}
                    </a>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={80}>
                <div className="h-full overflow-hidden rounded-3xl border border-border bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SITE.cofounder.photo} alt={SITE.cofounder.name} className="aspect-[4/3] w-full object-cover" style={{ objectPosition: '50% 6%' }} />
                  <div className="p-7">
                    <h3 className="font-serif text-xl font-semibold text-ink">{SITE.cofounder.name}</h3>
                    <p className="font-medium text-tan">{SITE.cofounder.role}</p>
                    <a href={SITE.cofounder.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-tan hover:text-ink">
                      Reagan on LinkedIn <Icon name="arrow" className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </Reveal>
              {CONFIRM.team.show &&
                CONFIRM.team.members.map((m, i) => (
                  <Reveal key={m.name} delay={(i + 1) * 80}>
                    <div className="h-full rounded-3xl border border-border bg-white p-7">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-ink font-serif text-2xl font-semibold text-gold">
                        {m.name
                          .split(' ')
                          .map((w) => w[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <h3 className="mt-5 font-serif text-xl font-semibold text-ink">{m.name}</h3>
                      <p className="font-medium text-tan">{m.role}</p>
                    </div>
                  </Reveal>
                ))}
            </div>
          </div>
        </section>
        )}

        {/* QR codes: apply, share, and join the groups and channels */}
        <ScanToJoin tone="white" />

        <CtaBand
          title="Want Jua in your school or community?"
          text="We are opening more village hubs. Tell us where, or help us build the next one."
          actions={
            <>
              <ButtonLink href="/get-involved" tone="dark">
                Get involved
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
