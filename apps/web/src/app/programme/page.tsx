import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon, Rays, SectionTitle } from '@/components/site/blocks';
import { ProgrammeApply } from '@/components/programme/ProgrammeApply';
import { COHORT, FEE, TIERS, programmeOpen } from '@/content/programme';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: `Apply to the Jua Programme: ${COHORT.name} starts ${COHORT.startsLabel}`,
  description: `A 3-month programme for young Africans: practical digital skills, live classes, an AI tutor, a mentor for your mission and connections to scholarships and funders. US$${FEE.usd}, with Jua Foundation Scholarships for 90 of 100 places. Apply by ${COHORT.closesLabel}.`,
  alternates: { canonical: '/programme' },
};

const PHASES = [
  ['Weeks 1–8', 'Build your skills', 'Learn practical digital skills with our AI tutor and facilitators: computers, Google Workspace, staying safe with money and phones online, AI for everyday life, English and web basics.'],
  ['Weeks 9–12', 'Build your mission', "Work on the change you want to make. You're paired with a mentor from your field, and you build a realistic project, prototype or plan with real numbers."],
  ['Graduation', 'Launch', 'Present your work at Demo Day, receive your Certificate of Completion, and join the Jua alumni network.'],
];

const WEEKLY = [
  ['users', 'One live class', "In person at a Jua hub, or online if you're learning remotely."],
  ['tutor', 'One AI tutor group class', 'Where you learn by talking and asking questions.'],
  ['clock', 'Office hours', 'A 10–15 minute one-on-one with a facilitator when you need help.'],
  ['laptop', 'The Jua learning platform', 'Lessons, practice and the AI tutor, available any time.'],
];

const LEAVE = [
  ['road', 'Prepared for top university scholarships', "We guide strong graduates through applications to scholarships at leading universities. Committed graduates can receive a recommendation from Jua, showing that you've already proven your commitment and built something real."],
  ['grow', 'A real project, ready to grow', 'You graduate with a prototype or plan built with your mentor, the kind of proof that opens doors.'],
  ['handshake', 'Connections to funders and opportunities', 'We connect graduates with proven projects to funders, competitions, fellowships and programmes that back young changemakers.'],
  ['globe', 'Opportunities within Jua and beyond', 'Graduates get first consideration for roles at Jua and are linked to internships, fellowships and opportunities across our network.'],
  ['heart', 'Once Jua, always Jua', 'Our alumni stay part of the community for life: first to hear about opportunities, invited to our events, and eligible for selection to the Jua Yearly Summit each December.'],
];

const STEPS = [
  ['Answer 4 quick questions', "We'll show you which funding option fits you best."],
  ['Complete your application', 'Including a short essay (or voice note) about your mission and commitment.'],
  ['Get your answer', "Self-sponsored: pay and receive your admission letter straight away. Financial aid: receive a decision within 24–72 hours. We'll let you know if there's any delay."],
  ['Get ready', `Orientation runs ${COHORT.orientationLabel}, and the programme starts ${COHORT.startsLabel}.`],
];

const RULES = [
  ['One application per person.', 'Repeated applications lead to automatic disqualification.'],
  ['Your suggested funding option is not your final award.', 'Final awards depend on your full application and the places available.'],
  ['Write in your own words.', 'Essays written by AI tools are not allowed. Shortlisted applicants may be asked to discuss their essay in a short call.'],
  ['Tell the truth.', 'False information means your place or scholarship is withdrawn.'],
  ['Keep your commitment.', "Scholarships can be withdrawn for repeated missed weeks without explanation, dishonesty or disrespect. You'll always receive a warning first, except in cases of false information."],
];

const DATES = [
  ['Applications open', 'December 2026', false],
  ['Applications close', COHORT.closesLabel, true],
  ['Decisions sent', `By ${COHORT.decisionsLabel}`, false],
  ['Orientation', `${COHORT.orientationLabel} 2027`, false],
  ['Programme starts', COHORT.startsLabel, true],
  ['Graduation', 'End of April 2027', false],
] as const;

const FAQ = [
  ['Is this just another online course?', "No. It's a 3-month cohort with live classes, an AI tutor, facilitators, a mentor for your mission, and opportunities after you graduate."],
  ['Do I need a laptop?', 'No. You can learn on your phone or at a Jua hub.'],
  ['What language is it taught in?', 'English, with Kiswahili support from the tutor and facilitators.'],
  ['Will I get a certificate?', 'Yes, a Jua Institute Certificate of Completion when you complete the programme and your final project.'],
  ['Can I get my scholarship withdrawn?', "Only if you don't keep your commitment, give false information or break the Code of Conduct, and you'll be warned first (except for false information)."],
  ["What if I can't pay the full US$50 at once?", 'Self-sponsored learners can pay in 2 instalments. If paying is hard, apply for financial aid.'],
];

/** The Jua Programme: what it is, how a cohort runs, fees and scholarships, and the application. */
export default function ProgrammePage() {
  const open = programmeOpen();
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* 1. Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <Rays className="pointer-events-none absolute -right-28 -top-28 h-[520px] w-[520px] opacity-[0.18]" />
          <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
            <span className="inline-flex rounded-full bg-gold px-3 py-1 text-sm font-semibold text-ink">The Jua Programme · {COHORT.name}</span>
            <h1 className="mt-6 max-w-4xl font-serif text-4xl font-semibold leading-[1.06] sm:text-6xl">
              More than an online class. <span className="text-gold">A 3-month launchpad for your future.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-xl">
              The <b className="text-white">Jua Programme</b> gives young Africans practical digital skills, coaching on the change they want to make, and the connections to take it further: to scholarships, funders and opportunities.
            </p>
            <dl className="mt-8 flex flex-wrap gap-3 text-sm">
              {[
                ['Cohort 1 begins', COHORT.startsLabel],
                ['Places', String(COHORT.places)],
                ['Applications close', COHORT.closesLabel],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15">
                  <dt className="text-white/60">{k}</dt>
                  <dd className="font-semibold text-gold">{v}</dd>
                </div>
              ))}
            </dl>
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

        {/* 2. What is it */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <SectionTitle eyebrow="What is the Jua Programme?" title="It started in a village." />
          <Reveal className="space-y-4 text-lg leading-relaxed text-ink/75">
            <p>
              Jua (Kiswahili for <i>sun</i>) started in a village. In Ogwedhi, Kisumu County, young people had talent but no laptops, no affordable data and nowhere nearby to learn. So we built a learning hub with an AI tutor, right in the village.
            </p>
            <p>
              The Jua Programme brings that to you: <b className="text-ink">3 months</b> of guided learning with real facilitators, an AI tutor available whenever you need it, and a cohort of young changemakers learning alongside you.
            </p>
            <p className="font-serif text-2xl font-semibold text-ink">You won&apos;t just finish a course. You&apos;ll finish with skills, a project, and a next step.</p>
          </Reveal>
        </section>

        {/* 3. How a cohort runs */}
        <section id="how" className="scroll-mt-16 bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <SectionTitle eyebrow="How a cohort runs" title="Start together. Learn together. Graduate together." intro="Everyone in a cohort starts on the same day, learns together and graduates together." />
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
                  <p className="mt-1 text-sm leading-relaxed text-ink/70">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. What you leave with */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="What you leave with" title="The start of a journey, not a one-off class." />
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
        </section>

        {/* 5. Fees and financial aid */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Fees and financial aid</p>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                US${FEE.usd} (about KSh {FEE.kes}) for the full 3 months.
              </h2>
              <p className="mt-4 text-lg text-white/75">That&apos;s everything: classes, the platform, the AI tutor, mentoring and your certificate.</p>
              <p className="mt-6 text-white/75">
                <b className="text-white">We never want money to decide who learns.</b> Scholarships go to applicants with <b className="text-white">real need and real commitment</b>, and places are limited.
              </p>
              <p className="mt-4 text-white/75">
                <b className="text-white">Self-sponsored?</b> Pay US$25 at enrolment and US$25 by week 6, or pay in full upfront. Pay by M-Pesa, MTN MoMo or card.
              </p>
            </div>
            <div className="overflow-hidden rounded-[2rem] bg-white text-ink">
              <p className="bg-gold px-6 py-3 text-sm font-semibold">Each cohort of {COHORT.places} includes</p>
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
                      <td className="px-3 py-4 font-serif text-2xl font-semibold text-amber">{t.places}</td>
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
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-tan">Who should apply</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink">The Jua Programme is for you if you:</h2>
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
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-tan">How to apply</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink">Four steps</h2>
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
          </div>
        </section>

        {/* 8. Rules · 9. Dates */}
        <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-8">
          <div id="rules" className="scroll-mt-20 rounded-[2rem] border-2 border-amber/40 bg-white p-8 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">Please read</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink">Important rules</h2>
            <ul className="mt-5 space-y-4 text-ink/80">
              {RULES.map(([t, d]) => (
                <li key={t}>
                  <b className="text-ink">{t}</b> {d}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-ink p-8 text-white sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Key dates</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold">{COHORT.name}</h2>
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

        {/* The application */}
        <section id="apply" className="scroll-mt-16 border-y border-border bg-card">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:px-8">
            <div>
              <SectionTitle eyebrow={`Apply · ${COHORT.name}`} title="Start your application" intro={open ? `It takes about 15 minutes. Applications close on ${COHORT.closesLabel}.` : undefined} />
              <p className="mt-5 text-sm text-ink/60">Only Jua staff read your application, to decide your place and any scholarship. Your voice note, if you record one, is kept private.</p>
            </div>
            <div className="rounded-[2rem] border border-border bg-white p-6 sm:p-8">
              {open ? (
                <ProgrammeApply />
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
          </div>
        </section>

        {/* 10. FAQ */}
        <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="FAQ" title="Questions people ask" />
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
