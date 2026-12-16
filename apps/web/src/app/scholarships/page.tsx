import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon, PageHero, SectionTitle } from '@/components/site/blocks';
import { COHORT, FEE, PLEDGE, REFERRAL_RULE, TIERS, programmeOpen } from '@/content/programme';
import { createAdminClient } from '@/lib/supabase/admin';
import { programmeSettings } from '@/lib/programme';
import { paystackReady } from '@/lib/paystack';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Jua Foundation Scholarships: fees and financial aid',
  description: `The Jua Programme costs US$${FEE.usd} for 3 months, and most places come with a Jua Foundation Scholarship: full, 80% or 50%. How financial aid works, who it is for, and how to apply.`,
  alternates: { canonical: '/scholarships' },
};

const STEPS: [string, string][] = [
  ['Apply on the application form', 'One form for everyone: your details, then how you will fund your place.'],
  ['Choose financial aid', 'Answer 4 quick questions about your situation. We show you which scholarship fits you best.'],
  ['Tell us about your mission', 'A short essay or a voice note about the change you want to make and your commitment.'],
  ['Get your answer by email', "We review every financial aid application and email your decision. If you're offered a scholarship, accept it and pay your share (if any) to confirm your place."],
];

const FAQ: [string, string][] = [
  ['Who are the scholarships for?', 'Young people with real need and real commitment: ready to learn, ready to give at least 5 hours a week, and ready to attend one live class every week for 3 months.'],
  ['How do you decide?', 'From your answers to the 4 quick questions, your essay or voice note, and your commitment. Places are limited, so not everyone who applies for financial aid receives it.'],
  ['Do I apply for the scholarship separately?', 'No. There is one application. When you reach the funding step, choose financial aid.'],
  ["What if I can't pay the full US$50 at once?", 'Self-sponsored learners can pay in 2 instalments. If paying is hard, apply for financial aid.'],
  ['Can my scholarship be withdrawn?', "Only if you don't keep your commitment, give false information or break the Code of Conduct, and you'll be warned first (except for false information)."],
];

/** Fees and the Jua Foundation Scholarships, explained. Applications are made on the apply page. */
export default async function ScholarshipsPage() {
  const cfg = await programmeSettings(createAdminClient());
  const total = TIERS.reduce((n, t) => n + cfg.places[t.key], 0);
  const aided = TIERS.filter((t) => t.key !== 'self').reduce((n, t) => n + cfg.places[t.key], 0);
  const open = programmeOpen();
  const card = paystackReady();
  const Apply = ({ className = '', tone }: { className?: string; tone?: 'gold' | 'dark' }) =>
    open ? (
      <ButtonLink href="/apply#apply" tone={tone} className={className}>
        Apply for {COHORT.name} <Icon name="arrow" className="h-4 w-4" />
      </ButtonLink>
    ) : (
      <p className={`text-sm text-ink/70 ${className}`}>Applications for {COHORT.name} closed on {COHORT.closesLabel}. The next cohorts run June–August 2027 and October–December 2027.</p>
    );
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Financial aid · Jua Foundation Scholarships"
          title={
            <>
              We never want money to decide <span className="text-gold">who learns.</span>
            </>
          }
          intro={`The Jua Programme fee is US$${FEE.usd} (about KSh ${FEE.kes}) for the full 3 months. In each cohort of ${total}, ${aided} places come with a Jua Foundation Scholarship.`}
        >
          <div className="mt-8 flex flex-wrap gap-3">
            {open && (
              <ButtonLink href="/apply#apply">
                Apply for {COHORT.name} <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
            )}
            <ButtonLink href="#how" tone="outline-light">
              How financial aid works ↓
            </ButtonLink>
          </div>
        </PageHero>

        {/* The fee and what it covers */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <SectionTitle title="One fee, everything included" />
            <p className="mt-4 text-lg leading-relaxed text-ink/75">
              <b className="text-ink">
                US${FEE.usd} (about KSh {FEE.kes}) for the full 3 months.
              </b>{' '}
              That&apos;s everything: classes, the platform, the AI tutor, mentoring and your certificate.
            </p>
            <p className="mt-4 text-ink/75">
              <b className="text-ink">Self-sponsored?</b> Pay US$25 at enrolment and US$25 by week 6, or pay in full upfront. {card ? 'Pay by M-Pesa, MTN MoMo or card.' : 'Pay by M-Pesa or MTN MoMo (card payments coming soon).'}
            </p>
            <p className="mt-4 text-ink/75">
              <b className="text-ink">Need financial aid?</b> Apply and tell us about your situation. Scholarships go to applicants with <b className="text-ink">real need and real commitment</b>, and places are limited.
            </p>
            <Apply className="mt-8" />
          </div>
          <Reveal>
            <div className="overflow-hidden rounded-[2rem] border border-border bg-white">
              <p className="bg-gold px-6 py-3 text-sm font-semibold text-ink">Each cohort of {total} includes</p>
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
                      <th scope="row" className="px-6 py-4 font-semibold text-ink">
                        {t.name}
                      </th>
                      <td className="px-3 py-4 font-serif text-2xl font-semibold text-amber">{cfg.places[t.key]}</td>
                      <td className="px-6 py-4 text-sm text-ink/75">{t.pay}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </section>

        {/* How financial aid works */}
        <section id="how" className="scroll-mt-16 bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <SectionTitle title="How financial aid works" intro="There is no separate scholarship form: you apply once, on the Cohort 1 application." />
            <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([t, d], i) => (
                <Reveal key={t} delay={i * 70}>
                  <li className="flex h-full flex-col rounded-[2rem] border border-border bg-white p-7">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold font-serif font-semibold text-ink">{i + 1}</span>
                    <h3 className="mt-4 font-serif text-xl font-semibold text-ink">{t}</h3>
                    <p className="mt-2 leading-relaxed text-ink/75">{d}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
            <Apply className="mt-10" />
          </div>
        </section>

        {/* What we ask of scholars */}
        <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] border border-border bg-white p-8 sm:p-10">
            <h2 className="font-serif text-3xl font-semibold text-ink">What we ask of scholars</h2>
            <ul className="mt-5 space-y-4 text-ink/80">
              {[PLEDGE, REFERRAL_RULE, 'Tell the truth: false information means your place or scholarship is withdrawn.'].map((x) => (
                <li key={x} className="flex gap-3">
                  <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-ink p-8 text-white sm:p-10">
            <h2 className="font-serif text-3xl font-semibold">Key dates: {COHORT.name}</h2>
            <dl className="mt-5 divide-y divide-white/10">
              {[
                ['Applications close', COHORT.closesLabel],
                ['Orientation', COHORT.orientationLabel],
                ['Programme starts', COHORT.startsLabel],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-white/70">{k}</dt>
                  <dd className="font-semibold text-gold">{v}</dd>
                </div>
              ))}
            </dl>
            {open && (
              <ButtonLink href="/apply#apply" className="mt-6">
                Start your application <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
            )}
          </div>
        </section>

        {/* Questions */}
        <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
          <SectionTitle title="Questions about fees and scholarships" />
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
            <Apply className="mt-6" />
          </div>
        </section>
      </main>
    </>
  );
}
