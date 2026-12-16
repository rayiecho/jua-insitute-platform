import { NewProgrammes } from '@/components/site/NewProgrammes';
import { SamePageLinks } from '@/components/site/SamePageLinks';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon, Rays, SectionTitle } from '@/components/site/blocks';
import { ProgrammeApply } from '@/components/programme/ProgrammeApply';
import { Positioning } from '@/components/site/Positioning';
import { COHORT, DATES, FEE, LEAVE, PHASES, SCREEN, TIERS, WEEKLY, guidanceLink, programmeOpen } from '@/content/programme';
import { createAdminClient } from '@/lib/supabase/admin';
import { programmeSettings } from '@/lib/programme';
import { paystackReady } from '@/lib/paystack';
import { orderCourses } from '@/content/courses';

/** Each visitor sees the answers of the screening questions in their own order. */
function shuffled<T>(list: readonly T[]): T[] {
  const a = [...list];
  const r = crypto.getRandomValues(new Uint32Array(a.length));
  for (let i = a.length - 1; i > 0; i--) {
    const j = r[i] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const dynamic = 'force-dynamic';
export const metadata = {
  title: `Apply to the Jua Programme: ${COHORT.name} starts ${COHORT.startsLabel}`,
  description: `A 3-month programme for young Africans: practical digital skills, live classes, an AI tutor, experienced mentors and coaches for your mission, and connections to scholarships and funders. US$${FEE.usd}, with Jua Foundation Scholarships for 90 of 100 places. Apply by ${COHORT.closesLabel}.`,
  alternates: { canonical: '/apply' },
};

const STEPS = [
  ['Your details', 'Type your email twice, then tell us about yourself.'],
  ['Join the guidance group', 'Our Cohort 1 applications guidance group on WhatsApp, for updates, tips and answers while you apply.'],
  ['Choose how you will fund it', "Self-sponsor, or apply for financial aid: answer 4 quick questions and we'll show you which funding option fits you best."],
  ['Complete your application', 'Including a short essay (or voice note) about your mission and commitment.'],
  ['Get your answer', "Self-sponsored: pay and receive your admission letter straight away. Financial aid: we'll email your decision once we've reviewed your application."],
  ['Get ready', `Orientation runs ${COHORT.orientationLabel}, and the programme starts ${COHORT.startsLabel}.`],
];

const RULES = [
  ['One application per person.', 'Repeated applications lead to automatic disqualification.'],
  ['Your suggested funding option is not your final award.', 'Final awards depend on your full application and the places available.'],
  ['Write in your own words.', 'Essays written by AI tools are not allowed. Shortlisted applicants may be asked to discuss their essay in a short call.'],
  ['Tell the truth.', 'False information means your place or scholarship is withdrawn.'],
  ['Keep your commitment.', "Scholarships can be withdrawn for repeated missed weeks without explanation, dishonesty or disrespect. You'll always receive a warning first, except in cases of false information."],
];

const FAQ = [
  ['Is this just another online course?', "No. It's a 3-month cohort with live classes, an AI tutor, facilitators, experienced mentors and coaches for your mission, and opportunities after you graduate."],
  ['Do I need a laptop?', 'No. You can learn on your phone or at a Jua hub.'],
  ['What language is it taught in?', 'English, with Kiswahili support from the tutor and facilitators.'],
  ['Will I get a certificate?', 'Yes, a Jua Institute Certificate of Completion when you complete the programme and your final project.'],
  ['Can I get my scholarship withdrawn?', "Only if you don't keep your commitment, give false information or break the Code of Conduct, and you'll be warned first (except for false information)."],
  ["What if I can't pay the full US$50 at once?", 'Self-sponsored learners can pay in 2 instalments. If paying is hard, apply for financial aid.'],
];

/** Jumps straight to the application form further down the page. */
function ApplyNow({ className = '' }: { className?: string }) {
  return (
    <ButtonLink href="#apply" className={className}>
      Start your application <Icon name="arrow" className="h-4 w-4" />
    </ButtonLink>
  );
}

/** Beside the form: the three places every applicant is advised to join or follow. */
function JoinUs({ group, linkedin, channel }: { group: string; linkedin: string; channel: string }) {
  const items = [
    { href: group, name: `${COHORT.name} Application Group`, what: 'Our WhatsApp group for applicants: updates, tips and answers to your questions while you apply.', cta: 'Join the group', tone: 'bg-[#25D366] text-white' },
    { href: linkedin, name: 'Jua Institute on LinkedIn', what: 'Follow our page for news, opportunities and stories from the Jua community.', cta: 'Follow on LinkedIn', tone: 'bg-[#0A66C2] text-white' },
    { href: channel, name: 'Jua Institute General Community Channel', what: 'Our WhatsApp channel for announcements from Jua Institute.', cta: 'Follow the channel', tone: 'bg-ink text-white' },
  ].filter((x) => x.href);
  if (!items.length) return null;
  return (
    <div className="mt-6 rounded-[2rem] border border-border bg-white p-6">
      <p className="font-semibold text-ink">Before you start, we advise you to:</p>
      <ol className="mt-4 space-y-5">
        {items.map((x, i) => (
          <li key={x.name} className="flex gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold font-serif font-semibold text-ink">{i + 1}</span>
            <div className="min-w-0">
              <p className="font-semibold text-ink">{x.name}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink/70">{x.what}</p>
              <a href={x.href} target="_blank" rel="noreferrer" className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold hover:opacity-90 ${x.tone}`}>
                {x.cta} <span aria-hidden>↗</span>
              </a>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The Jua Programme: what it is, how a cohort runs, fees and scholarships, and the application. */
export default async function ProgrammePage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  // Join-the-team links from before (/apply?role=…) now belong to /volunteer.
  const { role } = await searchParams;
  if (role) redirect(`/volunteer?role=${encodeURIComponent(role)}#form`);
  const admin = createAdminClient();
  const [cfg, { data: live }] = await Promise.all([programmeSettings(admin), admin.from('courses').select('slug, title').eq('status', 'live')]);
  const courses = orderCourses((live ?? []) as { slug: string; title: string }[]);
  const questions = SCREEN.map((q) => ({ key: q.key, q: q.q, a: shuffled(q.a as readonly { v: string; l: string }[]) }));
  const card = paystackReady();
  const open = programmeOpen();
  return (
    <>
      <SiteHeader />
      <SamePageLinks />
      <main className="flex-1">
        {/* 1. Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <Rays className="pointer-events-none absolute -right-28 -top-28 h-[520px] w-[520px] opacity-[0.18]" />
          <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
            <h1 className=" max-w-4xl font-serif text-4xl font-semibold leading-[1.06] sm:text-6xl">
              More than an online class. <span className="text-gold">A 3-month launchpad for your future.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-xl">
              The <b className="text-white">Jua Programme</b> gives young Africans practical digital skills, coaching on the change they want to make, and the connections to take it further: to scholarships, funders and opportunities.
            </p>
            <ul className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
              {[`Cohort 1 begins ${COHORT.startsLabel}`, `${TIERS.reduce((n, t) => n + cfg.places[t.key], 0)} places`, `Applications close ${COHORT.closesLabel}`].map((x) => (
                <li key={x} className="rounded-full bg-white/10 px-4 py-2 text-gold ring-1 ring-white/15">
                  {x}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="#apply">
                {open ? 'Apply now' : 'Applications are closed'} <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="#how" tone="outline-light">
                How it works ↓
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* The application form, first: everything else about the programme is below it. */}
        <section id="apply" className="scroll-mt-16 border-b border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <p className="w-fit rounded-full bg-gold px-4 py-1.5 text-sm font-bold uppercase tracking-wider text-ink">Application form</p>
            <h2 className="mt-4 font-serif text-3xl font-semibold text-ink sm:text-4xl">{open ? 'Apply here: start your application' : 'Applications are closed'}</h2>
            <p className="mt-3 max-w-3xl text-lg text-ink/75">
              {open ? 'This is the form to apply to the Jua Programme. Fill it in step by step: your answers are saved after each step.' : ''} Want to read about the programme first? Everything is explained{' '}
              <a href="#about" className="font-semibold text-tan underline">
                below the form
              </a>
              : what it is, how it runs, fees and financial aid, rules and dates.
            </p>
            <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              <div className="rounded-[2rem] border-2 border-gold/60 bg-white p-6 sm:p-8">
                {open ? (
                  <ProgrammeApply questions={questions} courses={courses} places={cfg.places} group={guidanceLink(cfg)} />
                ) : (
                  <p className="text-ink/75">
                    Applications for {COHORT.name} closed on {COHORT.closesLabel}. The next cohorts run June–August 2027 and October–December 2027. Write to{' '}
                    <a href="mailto:info@juainstitute.tech" className="font-semibold text-tan underline">
                      info@juainstitute.tech
                    </a>{' '}
                    to hear when they open.
                  </p>
                )}
              </div>
              {open && (
                <div className="lg:sticky lg:top-24 lg:self-start">
                  <JoinUs group={guidanceLink(cfg)} linkedin={cfg.linkedin_url} channel={cfg.community_channel_url} />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* About the programme: read before or after applying. */}
        <div id="about" className="scroll-mt-16 bg-ink py-5 text-center text-white">
          <p className="font-serif text-2xl font-semibold">About the Jua Programme</p>
          <p className="mt-1 text-sm text-white/70">Read this to understand the programme. When you are ready, go back up to the application form.</p>
        </div>

        {/* New programmes for Cohort 1 */}
        <NewProgrammes tone="card" />

        {/* 2. What is it */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <SectionTitle title="What is the Jua Programme?" />
          <Reveal>
            <Positioning short />
          </Reveal>
        </section>

        {/* 3. How a cohort runs */}
        <section id="how" className="scroll-mt-16 bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <SectionTitle title="How a cohort runs" intro="Everyone in a cohort starts on the same day, learns together and graduates together." />
            <ol className="mt-10 grid gap-5 lg:grid-cols-3">
              {PHASES.map(([when, phase, what], i) => (
                <Reveal key={phase} delay={i * 80}>
                  <li className="flex h-full flex-col rounded-[2rem] border border-border bg-white p-7">
                    <span className="w-fit rounded-full bg-gold/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">{when}</span>
                    <h3 className="mt-4 font-serif text-2xl font-semibold text-ink">{phase}</h3>
                    <p className="mt-2 leading-relaxed text-ink/75">{what}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
            <h3 className="mt-14 font-serif text-2xl font-semibold text-ink">Every week you get</h3>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WEEKLY.map(([icon, t, d]) => (
                <li key={t} className="rounded-3xl bg-white p-6 ring-1 ring-border">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-gold">
                    <Icon name={icon} className="h-5 w-5" />
                  </span>
                  <p className="mt-4 font-semibold text-ink">{t}</p>
                  {d && <p className="mt-1 text-sm leading-relaxed text-ink/70">{d}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. What you leave with */}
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
          <p className="mt-8 max-w-3xl text-sm italic text-ink/60">We open doors and walk with you, but we can&apos;t promise admission, funding or jobs. What we promise is to prepare you well and connect you to real chances.</p>
          {open && <ApplyNow className="mt-8" />}
        </section>

        {/* 5. Fees and financial aid */}
        <section id="fees" className="scroll-mt-16 bg-ink text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
            <div>
              <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">Fees and financial aid</h2>
              <p className="mt-4 text-lg text-white/75">
                The Jua Programme fee is <b className="text-white">US${FEE.usd} (about KSh {FEE.kes}) for the full 3 months.</b> That&apos;s everything: classes, the platform, the AI tutor, mentoring and your certificate.
              </p>
              <p className="mt-6 text-white/75">
We never want money to decide who learns.
              </p>
              <p className="mt-4 text-white/75">
                <b className="text-white">Self-sponsored?</b> Pay US$25 at enrolment and US$25 by week 6, or pay in full upfront. {card ? 'Pay by M-Pesa, MTN MoMo or card.' : 'Pay by M-Pesa or MTN MoMo (card payments coming soon).'}
              </p>
              <p className="mt-4 text-white/75">
                <b className="text-white">Need financial aid?</b> Apply and tell us about your situation. Scholarships go to applicants with <b className="text-white">real need and real commitment</b>, and places are limited.
              </p>
              {open && <ApplyNow className="mt-8" />}
            </div>
            <div className="overflow-hidden rounded-[2rem] bg-white text-ink">
              <p className="bg-gold px-6 py-3 text-sm font-semibold">Each cohort of {TIERS.reduce((n, t) => n + cfg.places[t.key], 0)} includes</p>
              <table className="w-full text-left">
                <thead className="text-xs uppercase tracking-wider text-ink/50">
                  <tr>
                    <th className="px-6 pb-2 pt-4 font-semibold"> </th>
                    <th className="px-3 pb-2 pt-4 font-semibold">Places</th>
                    <th className="px-6 pb-2 pt-4 font-semibold">You pay</th>
                  </tr>
                </thead>
                <tbody>
                  {TIERS.map((t) => (
                    <tr key={t.key} className="border-t border-border">
                      <th scope="row" className="px-6 py-4 font-semibold">
                        {t.name}
                      </th>
                      <td className="px-3 py-4 font-serif text-2xl font-semibold text-amber">{cfg.places[t.key]}</td>
                      <td className="px-6 py-4 text-sm text-ink/75">{t.pay}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 6. Who should apply · 7. How to apply */}
        <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] border border-border bg-white p-8 sm:p-10">
            <h2 className="font-serif text-3xl font-semibold text-ink">Who should apply</h2>
            <p className="mt-3 text-ink/80">The Jua Programme is for you if you:</p>
            <ul className="mt-5 space-y-3 text-ink/80">
              {[
                "are a young person ready to learn practical digital skills, whether you're a complete beginner or already know the basics",
                'have a change you want to make in your life, family or community',
                'can give at least 5 hours a week and attend one live class a week for 3 months',
                'can get online, through your own phone, a shared device, or a Jua hub',
              ].map((x) => (
                <li key={x} className="flex gap-3">
                  <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 font-serif text-xl font-semibold text-ink">You don&apos;t need a laptop or a degree. You need commitment.</p>
          </div>
          <div className="rounded-[2rem] bg-card p-8 sm:p-10">
            <h2 className="font-serif text-3xl font-semibold text-ink">How to apply</h2>
            <ol className="mt-5 space-y-4">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold font-serif font-semibold text-ink">{i + 1}</span>
                  <span>
                    <b className="text-ink">{t}.</b> <span className="text-ink/75">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
            {open && <ApplyNow className="mt-7" />}
          </div>
        </section>

        {/* 8. Rules · 9. Dates */}
        <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-8">
          <div id="rules" className="scroll-mt-20 rounded-[2rem] border-2 border-amber/40 bg-white p-8 sm:p-10">
            <h2 className="font-serif text-3xl font-semibold text-ink">Important rules (please read)</h2>
            <ul className="mt-5 space-y-4 text-ink/80">
              {RULES.map(([t, d]) => (
                <li key={t}>
                  <b className="text-ink">{t}</b> {d}
                </li>
              ))}
            </ul>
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
            <p className="mt-5 text-sm italic text-white/60">Next cohorts: June–August 2027 and October–December 2027.</p>
          </div>
        </section>

        {/* 10. FAQ */}
        <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle title="FAQ" />
          <div className="mt-8 divide-y divide-border rounded-[2rem] border border-border bg-white">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                  {q}
                  <span className="text-xl text-amber transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 leading-relaxed text-ink/75">{a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 text-center">
            <p className="text-ink/75">
              Questions? Email{' '}
              <a href="mailto:info@juainstitute.tech" className="font-semibold text-tan underline">
                info@juainstitute.tech
              </a>
            </p>
            {open && (
              <ButtonLink href="#apply" className="mt-6">
                Start your application <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
