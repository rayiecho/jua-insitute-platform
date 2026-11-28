import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { SunriseScene } from '@/components/site/SunriseScene';
import { ButtonLink, CtaBand, Eyebrow, Icon, SectionTitle } from '@/components/site/blocks';
import { NUMBERS, PROBLEMS, SITE, STEPS } from '@/content/site';
import { FounderName, FounderPhoto } from '@/components/site/Founder';

export const metadata = {
  title: 'Jua Institute · Learning that reaches every village',
  description: SITE.description,
};

const PROBLEM_ICONS = ['laptop', 'signal', 'road'];
const STEP_ICONS = ['walk', 'login', 'tutor', 'grow'];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pt-0">
            <div className="py-6 lg:py-24">
              <Reveal>
                <Eyebrow light>Jua means sun · Kisumu County, Kenya</Eyebrow>
              </Reveal>
              <Reveal delay={80}>
                <h1 className="mt-5 font-serif text-[2.6rem] font-semibold leading-[1.04] sm:text-6xl">
                  Learning that reaches <span className="text-gold">every village.</span>
                </h1>
              </Reveal>
              <Reveal delay={160}>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl">
                  Jua Institute brings AI-tutored learning to rural Kenya. No trip to town, no internet bundle, no laptop of your own.
                </p>
              </Reveal>
              <Reveal delay={240}>
                <div className="mt-9 flex flex-wrap gap-3">
                  <ButtonLink href="/get-involved">Partner with us</ButtonLink>
                  <ButtonLink href="#how-it-works" tone="outline-light">
                    See how it works
                  </ButtonLink>
                </div>
              </Reveal>
            </div>
            <Reveal delay={120} className="-mx-4 sm:mx-0">
              <SunriseScene className="block h-auto w-full" />
            </Reveal>
          </div>
        </section>

        {/* Numbers strip */}
        <section className="border-b border-border bg-card">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
            {NUMBERS.map((n, i) => (
              <Reveal key={n.label} delay={i * 80} className="text-center lg:border-l lg:border-border lg:first:border-l-0">
                <dt className="font-serif text-4xl font-semibold text-ink sm:text-5xl">{n.value}</dt>
                <dd className="mt-1 text-sm text-ink/65">{n.label}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        {/* The problem */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="The problem" title="Talent is in every village. The tools are not." />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PROBLEMS.map((p, i) => (
              <Reveal key={p.title} delay={i * 100}>
                <div className="h-full rounded-3xl border border-border bg-white p-7 shadow-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-amber">
                    <Icon name={PROBLEM_ICONS[i]} />
                  </div>
                  <h3 className="mt-5 font-serif text-2xl font-semibold text-ink">{p.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink/70">{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 bg-ink text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <Eyebrow light>How it works</Eyebrow>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Four steps, in the learner&rsquo;s own village.</h2>
            </Reveal>
            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <Reveal key={s.title} delay={i * 100}>
                  <li className="relative h-full rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold font-serif text-lg font-semibold text-ink">{i + 1}</span>
                      <Icon name={STEP_ICONS[i]} className="h-7 w-7 text-gold" />
                    </div>
                    <h3 className="mt-6 font-serif text-xl font-semibold">{s.title}</h3>
                    <p className="mt-2 leading-relaxed text-white/70">{s.text}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Founder's words */}
        <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <figure className="relative rounded-[2rem] bg-card px-7 py-12 sm:px-14">
              <span className="absolute -top-6 left-8 font-serif text-8xl leading-none text-gold" aria-hidden>
                &ldquo;
              </span>
              <blockquote className="font-serif text-2xl leading-snug text-ink sm:text-3xl">
                In my village, 20 shillings buys about 250 MB of data. It&rsquo;s gone in minutes. So we built Jua: learning that comes to the village.
              </blockquote>
              <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <span className="flex items-center gap-3">
                  <FounderPhoto />
                  <span>
                    <FounderName className="block font-semibold text-ink" />
                    <span className="text-sm text-ink/60">Founder</span>
                  </span>
                </span>
                <Link href="/about" className="inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
                  Read our story <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </figcaption>
            </figure>
          </Reveal>
        </section>

        <CtaBand
          title="Talent is everywhere in rural Africa. Jua makes sure opportunity reaches it too."
          actions={
            <>
              <ButtonLink href="/get-involved" tone="dark">
                Partner with us
              </ButtonLink>
              <ButtonLink href="/contact" tone="outline">
                Contact us
              </ButtonLink>
            </>
          }
        />
      </main>
    </>
  );
}
