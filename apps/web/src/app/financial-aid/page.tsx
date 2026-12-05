import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon } from '@/components/site/blocks';
import { createAdminClient } from '@/lib/supabase/admin';
import { FREE_WEEKS, feeSettings, kes, usd } from '@/lib/fees';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Financial aid and scholarships · Jua Institute',
  description: 'Jua Institute financial aid: partial scholarships cover 80% of tuition plus a data stipend; full scholarships cover all tuition, transport to the hub and a stipend. Data support too. The first week of every course is free.',
  alternates: { canonical: '/financial-aid' },
};

/** Jua Institute Financial Aid: what each scholarship gives and how to apply. */
export default async function FinancialAidPage() {
  const s = await feeSettings(createAdminClient());
  const partialPays = s.fee_usd - (s.fee_usd * s.partial_pct) / 100;
  const amount = (k: number, what: string) => (k ? `${what}: ${kes(k)} a month` : what);
  const CARDS = [
    {
      title: 'Partial scholarship',
      tag: `${s.partial_pct}% of tuition`,
      icon: 'grow',
      gives: [`Covers ${s.partial_pct}% of tuition (${usd((s.fee_usd * s.partial_pct) / 100)} of ${usd(s.fee_usd)})`, `You pay ${usd(partialPays)} (about ${kes(partialPays * s.usd_to_kes)})`, amount(s.data_stipend_kes, 'A small data stipend')],
      for: 'For learners who can pay a little.',
    },
    {
      title: 'Full scholarship',
      tag: 'All tuition and more',
      icon: 'heart',
      gives: ['Covers all tuition: you pay nothing', amount(s.transport_kes, 'Transport to the hub'), amount(s.full_stipend_kes, 'A stipend')],
      for: 'For learners who cannot pay anything.',
    },
    {
      title: 'Data support',
      tag: 'Internet bundles',
      icon: 'phone',
      gives: [amount(s.data_stipend_kes, 'Help with internet bundles'), 'Apply on its own, if you can pay the tuition yourself'],
      for: 'For learners who study online at home.',
    },
  ];
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <span className="inline-flex rounded-full bg-gold px-3 py-1 text-sm font-semibold text-ink">Jua Institute Financial Aid</span>
            <h1 className="mt-6 max-w-3xl font-serif text-4xl font-semibold leading-[1.1] sm:text-6xl">Money should not stop you learning.</h1>
            <p className="mt-6 max-w-2xl text-lg text-white/75 sm:text-xl">
              Each Jua course costs {usd(s.fee_usd)} (about {kes(s.fee_usd * s.usd_to_kes)}). The first {FREE_WEEKS === 1 ? 'week is' : `${FREE_WEEKS} weeks are`} free for everyone. If you cannot pay it all, apply for a scholarship.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/login?next=/dashboard/fees">
                Apply for financial aid <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/programs" tone="outline-light">
                See the courses
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Three kinds of support</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">Choose what you need</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {CARDS.map((c, i) => (
              <Reveal key={c.title} delay={i * 80}>
                <article className="flex h-full flex-col rounded-[2rem] border border-border bg-white p-7 shadow-sm">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-gold">
                    <Icon name={c.icon} />
                  </span>
                  <h3 className="mt-5 font-serif text-2xl font-semibold text-ink">{c.title}</h3>
                  <span className="mt-2 w-fit rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-semibold text-ink">{c.tag}</span>
                  <ul className="mt-4 flex-1 space-y-2 text-ink/75">
                    {c.gives.map((g) => (
                      <li key={g} className="flex gap-2.5">
                        <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 rounded-2xl bg-card px-4 py-3 text-sm font-semibold text-ink">{c.for}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">How it works</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">From applying to learning</h2>
            <ol className="mt-10 grid gap-5 md:grid-cols-4">
              {[
                ['Join a course', 'Make your free account and start. The first week is free, so you can see if the course is right for you.'],
                ['Apply', 'Open Dashboard → Fees & financial aid and fill in the short form. It takes about five minutes.'],
                ['Get your decision', 'We read every application. If you are awarded, you get an award letter in your dashboard that you can download.'],
                ['Keep learning', 'Pay any part that is left by M-Pesa, bank or card, and the whole course opens, certificate included.'],
              ].map(([t, d], i) => (
                <li key={t} className="rounded-3xl border border-border bg-white p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold font-serif text-lg font-semibold text-ink">{i + 1}</span>
                  <p className="mt-4 font-semibold text-ink">{t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/70">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] bg-ink p-8 text-white sm:p-10">
            <p className="font-serif text-2xl font-semibold">Paying yourself</p>
            <p className="mt-3 text-white/75">
              Prefer to pay the whole fee? Pay {kes(s.fee_usd * s.usd_to_kes)} by M-Pesa, bank or card, or {usd(s.fee_usd)} by card, from Dashboard → Fees &amp; financial aid. Payments go through Paystack, a secure payment service, and your
              receipt appears in your Documents straight away. You can also pay at the Ogwedhi hub.
            </p>
          </div>
          <div className="rounded-[2rem] border border-border bg-white p-8 sm:p-10">
            <p className="font-serif text-2xl font-semibold text-ink">Good to know</p>
            <ul className="mt-4 space-y-3 text-ink/75">
              <li>
                <b className="text-ink">Who can apply?</b> Any Jua learner who cannot pay the full fee.
              </li>
              <li>
                <b className="text-ink">Is my information private?</b> Only Jua staff read your application, to decide your award.
              </li>
              <li>
                <b className="text-ink">If I am not awarded?</b> You keep the free week, and you can still pay yourself.
              </li>
              <li>
                <b className="text-ink">Questions?</b> Write to{' '}
                <a href="mailto:info@juainstitute.tech" className="font-semibold text-tan underline">
                  info@juainstitute.tech
                </a>
                .
              </li>
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] border-2 border-gold bg-gold/10 p-8 text-center sm:p-12">
            <p className="font-serif text-3xl font-semibold text-ink">Help a learner study</p>
            <p className="mx-auto mt-3 max-w-2xl text-ink/75">Scholarships are paid for by people who believe in Jua. A gift of any size helps a young person in a village learn the skills for work.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/support#give" tone="dark">
                Give now <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
              <Link href="/get-involved" className="inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold text-tan underline">
                Other ways to help
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
