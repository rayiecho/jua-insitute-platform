import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon } from '@/components/site/blocks';
import { createAdminClient } from '@/lib/supabase/admin';
import { accessSettings, kes, rwf, usd } from '@/lib/access';
import { currentRound, slots } from '@/lib/access/scholarships';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Jua Foundation Scholarships · Jua Institute',
  description: 'Every Jua course is US$50, paid at once or in 3 parts, and the first 2 weeks are free. Jua Foundation Scholarships cover all, 80% or 50% of tuition.',
  alternates: { canonical: '/financial-aid' },
};

/** Jua Foundation Scholarships: the access model, the tiers, the current round and how to apply. */
export default async function ScholarshipsPage() {
  const admin = createAdminClient();
  const s = await accessSettings(admin);
  const round = await currentRound(admin).catch(() => null);
  const left = round ? await slots(admin, round).catch(() => null) : null;
  const price = s.course_price_usd;
  const money = (u: number) => `${usd(u)} (about ${kes(u * s.usd_to_kes)} or ${rwf(u * s.usd_to_rwf)})`;
  const CARDS = [
    { title: 'Full Scholarship', tag: '100% of tuition', icon: 'heart', gives: ['All tuition paid for you', 'You pay nothing', 'Holders are Jua Founding Scholars'], for: round ? `${round.cap_full} places in the ${round.name}` : 'Limited places each round' },
    { title: 'Partial Scholarship, 80%', tag: '80% of tuition', icon: 'grow', gives: [`You pay 20%: ${money(price * 0.2)}`, 'Pay at once or in parts'], for: round ? `Partial places: ${round.cap_partial} in this round (80% and 50% together)` : 'Limited places each round' },
    { title: 'Partial Scholarship, 50%', tag: '50% of tuition', icon: 'check', gives: [`You pay 50%: ${money(price * 0.5)}`, 'Pay at once or in parts'], for: 'For learners who can pay part of the fee' },
  ];
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <span className="inline-flex rounded-full bg-gold px-3 py-1 text-sm font-semibold text-ink">Jua Foundation Scholarships</span>
            <h1 className="mt-6 max-w-3xl font-serif text-4xl font-semibold leading-[1.1] sm:text-6xl">Money should not stop you learning.</h1>
            <p className="mt-6 max-w-2xl text-lg text-white/75 sm:text-xl">
              One Jua fee of {money(price)} opens every Jua course, paid at once or in up to {s.max_instalments} parts. Start with one course: its first {s.free_weeks} weeks are free. To keep going from week {s.free_weeks + 1} and to join more courses, apply for a Jua Foundation Scholarship or pay the fee.
            </p>
            {left && (
              <p className="mt-4 text-white/80">
                <b className="text-gold">{left.round.name}:</b> {left.full.left} of {left.full.cap} Full Scholarships and {left.partial.left} of {left.partial.cap} Partial Scholarships left.
              </p>
            )}
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/login?next=/dashboard/access">
                Apply for a scholarship <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/programs" tone="outline-light">
                See the courses
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Three scholarships</p>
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
                ['Start free', `Join a course. Weeks 1 and 2 are free: lessons, practice, quizzes and the AI tutor. A new week opens every 7 days.`],
                ['Apply in weeks 1–2', 'Open Dashboard → Access & scholarships. The form takes about 5 minutes. No ID numbers, income or documents: how you learn in your free weeks counts most.'],
                ['Get your decision', `A person reads every application. If you are awarded, you get an award letter to download. Accept it within ${s.offer_accept_days} days.`],
                ['Keep learning', `Pay any part that is left, at once or in parts. Keep up every week: scholars finish each week within ${s.scholar_week_deadline_weeks} weeks of it opening.`],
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
              Pay the Jua fee of {money(price)} once for every course, at once or in {s.max_instalments} parts: each part opens the next weeks, and the last part opens the final weeks and your Certificate of Completion. Once the fee is covered you can join any other course too, and your admission letter is ready. Pay by M-Pesa or MTN MoMo from Dashboard → Access &amp; scholarships, then type the
              transaction code. Your receipt appears in your Documents once it is confirmed. A part paid late gets {s.grace_days} days of grace, and your progress is never deleted.
            </p>
          </div>
          <div className="rounded-[2rem] border border-border bg-white p-8 sm:p-10">
            <p className="font-serif text-2xl font-semibold text-ink">Good to know</p>
            <ul className="mt-4 space-y-3 text-ink/75">
              <li>
                <b className="text-ink">Who can apply?</b> Any Jua learner, during weeks 1 and 2 of their course. Places in each round are limited.
              </li>
              <li>
                <b className="text-ink">Is my information private?</b> Only Jua staff read your application, to decide your scholarship.
              </li>
              <li>
                <b className="text-ink">If I am not awarded?</b> You keep weeks 1 and 2 and everything you did in them. You can pay at once or in parts, and apply again in the next round.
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
