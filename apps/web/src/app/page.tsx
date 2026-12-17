import { TypingSpotlight } from '@/components/site/TypingSpotlight';
import { NewProgrammes } from '@/components/site/NewProgrammes';
import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { SunriseScene } from '@/components/site/SunriseScene';
import { ButtonLink, CtaBand, Eyebrow, Icon, SectionTitle } from '@/components/site/blocks';
import { NUMBERS, PROBLEMS, SITE } from '@/content/site';
import { FounderName, FounderPhoto } from '@/components/site/Founder';
import { HONESTY, Positioning } from '@/components/site/Positioning';
import { createAdminClient } from '@/lib/supabase/admin';
import { ScanToJoin } from '@/components/site/ScanToJoin';
import { siteSettings } from '@/lib/site-settings';
import { programmeSettings } from '@/lib/programme';
import { COHORT, DATES, FEE, LEAVE, PHASES, TIERS } from '@/content/programme';

export const metadata = {
  title: { absolute: 'Jua Institute | AI-tutored learning hubs in rural Kenya' },
  description: SITE.description,
};

const PROBLEM_ICONS = ['laptop', 'signal', 'road'];
// Settings (stats on/off, places) can change at any time.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const admin = createAdminClient();
  const [site, cfg] = await Promise.all([siteSettings(admin), programmeSettings(admin)]);
  const places = TIERS.reduce((n, t) => n + cfg.places[t.key], 0);
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pt-0">
            <div className="py-6 lg:py-24">
              <Reveal>
                <a href="/apply#apply" className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold hover:text-ink">
                  Cohort 1 begins {COHORT.startsLabel} · {places} places · Applications close {COHORT.closesLabel}
                </a>
              </Reveal>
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
                  <ButtonLink href="/apply#apply">
                    Apply for Cohort 1 2027 <Icon name="arrow" className="h-4 w-4" />
                  </ButtonLink>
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

        {/* New programmes for Cohort 1 */}
        <NewProgrammes tone="card" />

        {/* The typing course: try it right here */}
        <TypingSpotlight />

        {/* Numbers strip (hidden for now: Admin → Public site) */}
        {site.show_stats && (
        <section className="border-b border-border bg-card">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:px-8">
            {NUMBERS.map((n, i) => (
              <Reveal key={n.label} delay={i * 80} className="text-center lg:border-l lg:border-border lg:first:border-l-0">
                <dt className="font-serif text-4xl font-semibold text-ink sm:text-5xl">{n.value}</dt>
                <dd className="mt-1 text-sm text-ink/65">{n.label}</dd>
              </Reveal>
            ))}
          </dl>
        </section>
        )}

        {/* What is the Jua Programme? (Regan's positioning statement, short) */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 pt-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <SectionTitle title="What is the Jua Programme?" />
          <Reveal>
            <Positioning short />
            <a href="/about#who-we-are" className="mt-5 inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
              Who we are <Icon name="arrow" className="h-4 w-4" />
            </a>
          </Reveal>
        </section>

        {/* No laptop? Code on your phone: Jua Code studio */}
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-gold">
                  <span className="font-mono">{'</>'}</span> Jua Code studio · part of the Jua Programme
                </span>
                <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Don&rsquo;t have a laptop? Jua Code studio has you covered.</h2>
                <p className="mt-3 text-lg text-white/75">Use your phone to learn to code and build real projects: websites you can share with anyone. Then visit our hub to put it into practice on a computer, with a facilitator beside you.</p>
                <ul className="mt-7 space-y-3">
                  {[
                    ['A real code editor on your phone', 'HTML, CSS and JavaScript, with colours, and tags that close themselves.'],
                    ['The keys phone keyboards hide', 'One tap for < > { } ; and more, right under your code.'],
                    ['Your page, one tap away', 'Switch between your code, your page and the console. Nothing covers your work.'],
                  ].map(([title, text]) => (
                    <li key={title} className="flex gap-3">
                      <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-ink">
                        <Icon name="check" className="h-3.5 w-3.5" />
                      </span>
                      <span>
                        <span className="block font-semibold">{title}</span>
                        <span className="text-white/65">{text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink href="/programs#web-basics" tone="gold">
                    See how it works <Icon name="arrow" className="h-4 w-4" />
                  </ButtonLink>
                  <ButtonLink href="/hubs" tone="outline-light">
                    Visit the hub
                  </ButtonLink>
                </div>
              </div>
              <PhoneCode />
            </div>
          </Reveal>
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

        {/* How it works: the cohort's 3 phases */}
        <section id="how-it-works" className="scroll-mt-20 bg-ink text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <Eyebrow light>How it works</Eyebrow>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">How a cohort runs</h2>
              <p className="mt-4 text-lg text-white/70">Everyone in a cohort starts on the same day, learns together and graduates together.</p>
            </Reveal>
            <ol className="mt-12 grid gap-5 lg:grid-cols-3">
              {PHASES.map(([when, phase, what], i) => (
                <Reveal key={phase} delay={i * 100}>
                  <li className="relative h-full rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                    <span className="w-fit rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">{when}</span>
                    <h3 className="mt-5 font-serif text-2xl font-semibold">{phase}</h3>
                    <p className="mt-2 leading-relaxed text-white/70">{what}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* What you leave with */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle title="What you leave with" intro="The Jua Programme is the start of a journey, not a one-off class." />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {LEAVE.map(([icon, t, d], i) => (
              <Reveal key={t} delay={i * 60}>
                <article className="h-full rounded-[2rem] border border-border bg-white p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-amber">
                    <Icon name={icon} />
                  </span>
                  <h3 className="mt-4 font-serif text-xl font-semibold text-ink">{t}</h3>
                  <p className="mt-2 leading-relaxed text-ink/75">{d}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <p className="mx-auto -mt-12 max-w-7xl px-4 pb-16 text-sm italic text-ink/60 sm:px-6 lg:px-8">{HONESTY}</p>

        {/* Fees and scholarships · Key dates */}
        <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-8">
          <div className="rounded-[2rem] bg-card p-8 sm:p-10">
            <h2 className="font-serif text-3xl font-semibold text-ink">Fees and scholarships</h2>
            <p className="mt-3 text-ink/75">
              The Jua Programme fee is <b className="text-ink">US${FEE.usd} (about KSh {FEE.kes}) for the full 3 months.</b> That&apos;s everything: classes, the platform, the AI tutor, mentoring and your certificate. We never want money to decide who learns.
            </p>
            <table className="mt-6 w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-ink/50">
                <tr>
                  <th className="pb-2 font-semibold">Each cohort of {places} includes</th>
                  <th className="pb-2 font-semibold">Places</th>
                  <th className="pb-2 font-semibold">You pay</th>
                </tr>
              </thead>
              <tbody>
                {TIERS.map((t) => (
                  <tr key={t.key} className="border-t border-border">
                    <th scope="row" className="py-3 pr-3 font-semibold text-ink">
                      {t.name}
                    </th>
                    <td className="py-3 pr-3 font-serif text-xl font-semibold text-amber">{cfg.places[t.key]}</td>
                    <td className="py-3 text-ink/75">{t.pay}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rounded-[2rem] bg-ink p-8 text-white sm:p-10">
            <h2 className="font-serif text-3xl font-semibold">Key dates: {COHORT.name}</h2>
            <dl className="mt-5 divide-y divide-white/10">
              {DATES.map(([k, v, strong]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className={strong ? 'font-semibold' : 'text-white/70'}>{k}</dt>
                  <dd className={strong ? 'font-semibold text-gold' : 'text-white/90'}>{v}</dd>
                </div>
              ))}
            </dl>
            <ButtonLink href="/apply#apply" className="mt-6">
              Apply for Cohort 1 2027 <Icon name="arrow" className="h-4 w-4" />
            </ButtonLink>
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
                    <span className="text-sm text-ink/60">{SITE.founder.role}</span>
                  </span>
                </span>
                <Link href="/about" className="inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
                  Read our story <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* QR codes: apply, share, and join the groups and channels */}
        <ScanToJoin tone="card" />

        <CtaBand
          title="Talent is everywhere in rural Africa. Jua makes sure opportunity reaches it too."
          actions={
            <>
              <ButtonLink href="/apply#apply" tone="dark">
                Apply for Cohort 1 2027
              </ButtonLink>
              <ButtonLink href="/get-involved" tone="outline">
                Partner with us
              </ButtonLink>
            </>
          }
        />
      </main>
    </>
  );
}

/** A phone showing the Jua phone editor (drawn, so it always matches the real one). */
function PhoneCode() {
  const line = (n: number, parts: [string, string][]) => (
    <div key={n} className="flex gap-3">
      <span className="w-4 text-right text-ink/30">{n}</span>
      <span>
        {parts.map(([c, t], i) => (
          <span key={i} style={{ color: c }}>
            {t}
          </span>
        ))}
      </span>
    </div>
  );
  const tag = '#b3261e';
  const attr = '#7a3e8f';
  const str = '#1b7a3c';
  const ink = '#17140F';
  return (
    <div className="mx-auto w-full max-w-[17rem]" aria-label="Jua Code studio on a phone" role="img">
      <div className="rounded-[2.4rem] border-[6px] border-[#2c2823] bg-[#2c2823] p-1 shadow-2xl">
        <div className="overflow-hidden rounded-[1.9rem] bg-ink">
          <div className="flex justify-center py-2">
            <span className="h-1.5 w-16 rounded-full bg-white/20" />
          </div>
          <div className="flex gap-1 px-2 pb-1.5 font-mono text-[10px]">
            <span className="rounded bg-[#fbfaf7] px-2 py-1 text-ink">index.html</span>
            <span className="px-2 py-1 text-white/60">style.css</span>
          </div>
          <div className="grid grid-cols-3 gap-1 px-2 pb-2 text-[10px] font-semibold">
            <span className="rounded bg-gold py-1 text-center text-ink">Code</span>
            <span className="rounded bg-white/10 py-1 text-center text-white/70">Page</span>
            <span className="rounded bg-white/10 py-1 text-center text-white/70">Console</span>
          </div>
          <div className="space-y-0.5 bg-[#fbfaf7] px-2 py-3 font-mono text-[10.5px] leading-[1.55]">
            {line(1, [[tag, '<h1>'], [ink, 'Mama Grace’s Duka'], [tag, '</h1>']])}
            {line(2, [[tag, '<p>'], [ink, 'Fresh bread daily'], [tag, '</p>']])}
            {line(3, [[tag, '<a '], [attr, 'href'], [ink, '='], [str, '"https://wa.me/…"'], [tag, '>']])}
            {line(4, [[ink, '  Order on WhatsApp']])}
            {line(5, [[tag, '</a>']])}
            {line(6, [[tag, '<button '], [attr, 'id'], [ink, '='], [str, '"total"'], [tag, '>']])}
            {line(7, [[ink, '  Add up the bill'], [tag, '</button>']])}
            {line(8, [[ink, '']])}
          </div>
          <div className="flex gap-1 bg-[#26221B] px-2 py-2 font-mono text-[10px] text-white">
            {['Tab', '<', '>', '/', '=', '" "', '</>'].map((k) => (
              <span key={k} className="rounded border border-white/15 bg-white/10 px-1.5 py-1">
                {k}
              </span>
            ))}
          </div>
          <div className="h-24 bg-[#3a352d]" />
        </div>
      </div>
    </div>
  );
}
