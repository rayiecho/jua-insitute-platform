import Image from 'next/image';
import { settleCheckout } from '@/lib/checkout';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { Eyebrow, Icon, Rays } from '@/components/site/blocks';
import { ContributeButton, ContributePanel, WhatsAppButton } from '@/components/site/Contribute';
import { getFundraising } from '@/lib/fundraising';
import { BUILD, CHANGES, GIFTS, HQ_DRAWINGS, HQ_DRAWINGS_PDF, OTHER_WAYS, PHASE1, PHASE2, PROMISES, SUPPORT_CONFIRM, SUPPORT_PHOTOS, kes } from '@/content/support';
import { CONFIRM, SITE } from '@/content/site';

export const dynamic = 'force-dynamic';

const OG_TITLE = "Help build Jua Institute's headquarters";
const OG_TEXT = 'Today, 20 to 40 young people a day learn on 4 computers in a rented house in Ogwedhi village. Help us build a permanent headquarters.';

export const metadata: Metadata = {
  metadataBase: new URL('https://juainstitute.tech'),
  title: "Build Jua's Headquarters",
  description: OG_TEXT,
  openGraph: { title: OG_TITLE, description: OG_TEXT, url: '/support', type: 'website', images: [SUPPORT_PHOTOS.hero ?? '/brand/jua-logo.jpg'] },
  twitter: { card: SUPPORT_PHOTOS.hero ? 'summary_large_image' : 'summary', title: OG_TITLE, description: OG_TEXT },
};

/** Icons the shared set does not have: water, sun, food. */
function BuildIcon({ name }: { name: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (name === 'water') return <svg viewBox="0 0 24 24" className="h-6 w-6"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z" {...p} /><path d="M9 15a3 3 0 0 0 3 3" {...p} /></svg>;
  if (name === 'sun') return <svg viewBox="0 0 24 24" className="h-6 w-6"><circle cx="12" cy="12" r="4" {...p} /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" {...p} /></svg>;
  if (name === 'food') return <svg viewBox="0 0 24 24" className="h-6 w-6"><path d="M4 13h16a8 8 0 0 1-16 0ZM8 9c0-1.5 1-1.5 1-3M12 9c0-1.5 1-1.5 1-3M16 9c0-1.5 1-1.5 1-3" {...p} /></svg>;
  return <Icon name={name} />;
}

function Buttons({ light = false, center = false }: { light?: boolean; center?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${center ? 'sm:justify-center' : ''}`}>
      <ContributeButton />
      <WhatsAppButton light={light} />
    </div>
  );
}

function Heading({ eyebrow, title, intro, center = false }: { eyebrow?: string; title: string; intro?: string; center?: boolean }) {
  return (
    <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">{title}</h2>
      {intro && <p className="mt-4 text-lg leading-relaxed text-ink/70">{intro}</p>}
    </Reveal>
  );
}

const Section = ({ children, tint = false, id }: { children: React.ReactNode; tint?: boolean; id?: string }) => (
  <section id={id} className={`scroll-mt-20 ${tint ? 'border-y border-border bg-card' : ''}`}>
    <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-24 lg:px-8">{children}</div>
  </section>
);

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ gift?: string }> }) {
  // Back from Paystack after giving: check the gift (it is added to the total once confirmed).
  const { gift } = await searchParams;
  const given = gift && /^jua_gift_[0-9a-f-]{36}$/.test(gift) ? await settleCheckout(createAdminClient(), gift).catch(() => 'unknown' as const) : null;
  const f = await getFundraising();
  const pct = Math.min(100, (f.raised / f.goal) * 100);
  const phase1 = PHASE1.reduce((s, r) => s + r[2], 0);
  const phase2 = PHASE2.reduce((s, r) => s + r[1], 0);

  return (
    <>
      <SiteHeader />
      <ContributePanel />
      <main className="flex-1">
        {/* 1. Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <Rays className="pointer-events-none absolute -right-28 -top-28 h-[460px] w-[460px] opacity-[0.14]" />
          <div className={`relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20 lg:px-8 ${SUPPORT_PHOTOS.hero ? 'lg:grid-cols-[1.1fr_1fr] lg:items-center' : ''}`}>
            <div className="max-w-3xl">
              <Reveal>
                <Eyebrow light>Support Jua Institute</Eyebrow>
              </Reveal>
              <Reveal delay={80}>
                <h1 className="mt-4 font-serif text-[2.5rem] font-semibold leading-[1.06] sm:text-6xl">
                  Help us build Jua Institute&apos;s <span className="text-gold">headquarters.</span>
                </h1>
              </Reveal>
              <Reveal delay={160}>
                <p className="mt-6 text-lg leading-relaxed text-white/80 sm:text-xl">
                  Today, {SITE.hub.learnersPerDay} young people a day learn on {SITE.hub.computers} computers in a rented house in Ogwedhi village. Help us build a permanent headquarters: our main learning hub,
                  the base that trains facilitators for every future Jua hub, and a home no landlord can take away.
                </p>
              </Reveal>
              <Reveal delay={240}>
                <div className="mt-8">
                  <Buttons light />
                </div>
              </Reveal>
              <Reveal delay={320}>
                <div className="mt-10 max-w-xl rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
                  {f.raised > 0 ? (
                    <>
                      <div className="h-3 overflow-hidden rounded-full bg-white/15">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(pct, 1.5)}%` }} />
                      </div>
                      <p className="mt-3 text-white/85">
                        <b className="text-white">{kes(f.raised)}</b> raised of {kes(f.goal)} for Phase 1 of our headquarters
                        {f.contributors > 0 && <span className="text-white/60"> · {f.contributors.toLocaleString('en-US')} contributor{f.contributors === 1 ? '' : 's'}</span>}
                      </p>
                    </>
                  ) : (
                    <p className="text-white/85">
                      Goal: <b className="text-white">{kes(f.goal)}</b> for Phase 1 of our headquarters.
                    </p>
                  )}
                </div>
              </Reveal>
            </div>
            {SUPPORT_PHOTOS.hero && (
              <Reveal delay={120}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem]">
                  <Image src={SUPPORT_PHOTOS.hero} alt="Learners at the Jua hub in Ogwedhi, focused on their screens" fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
                </div>
              </Reveal>
            )}
          </div>
        </section>

        {/* 2. Where we are today */}
        <Section>
          <div className={`grid gap-12 ${SUPPORT_PHOTOS.today ? 'lg:grid-cols-[1.2fr_1fr] lg:items-center' : ''}`}>
            <div>
              <Heading eyebrow="Where we are today" title="It started with 4 computers and a rented room." />
              <Reveal delay={80}>
                <blockquote className="mt-8 max-w-3xl space-y-5 border-l-4 border-gold pl-6 text-lg leading-relaxed text-ink/80">
                  <p>
                    In my village, 20 shillings buys about 250 MB of data, and it&apos;s gone in minutes. For many young people, that&apos;s a day&apos;s earnings. The digital hubs that exist are in town,
                    and they expect you to bring your own laptop.
                  </p>
                  <p>
                    So we brought learning to the village. Our first hub in Ogwedhi, Muhoroni, Kisumu County, has 4 computers, our own learning app and an AI tutor. Every day, 20 to 40 learners come in
                    for short lessons: people who had never touched a computer are now typing, saving their work, searching safely online and sending their first emails.
                  </p>
                  <p>
                    It works. But a rented room can&apos;t grow, can&apos;t host a school&apos;s class, and can be taken away. Jua needs a home of its own: a headquarters of its own.
                  </p>
                  <footer className="pt-1 text-base not-italic">
                    <b className="text-ink">{SITE.founder.name}</b>, {SITE.founder.role}, Jua Institute
                  </footer>
                </blockquote>
              </Reveal>
            </div>
            {SUPPORT_PHOTOS.today && (
              <Reveal delay={120}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem]">
                  <Image src={SUPPORT_PHOTOS.today} alt="The Jua hub in Ogwedhi today" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
                </div>
              </Reveal>
            )}
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              ['20 to 40', 'learners a day'],
              ['4', 'computers today'],
              ['2', 'courses written: IT Fundamentals and Google Workspace'],
            ].map(([n, l], i) => (
              <Reveal key={l} delay={i * 70}>
                <div className="h-full rounded-2xl border border-border bg-white p-6">
                  <p className="font-serif text-4xl font-semibold text-ink">{n}</p>
                  <p className="mt-1 text-ink/65">{l}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 3. What we're building */}
        <Section tint>
          <Heading eyebrow="What we're building" title="Our headquarters: a base for every village we'll reach." intro="A simple, solid headquarters on 2 hectares beside a road near Muhoroni, built in two phases." />
          <Reveal delay={60}>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink/70">
              The headquarters is Jua&apos;s main hub and training centre. It&apos;s where we train facilitators, create lessons and run the systems that support every future Jua hub.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BUILD.map((b, i) => (
              <Reveal key={b.title} delay={(i % 3) * 70}>
                <div className="h-full rounded-2xl border border-border bg-white p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-amber">
                    <BuildIcon name={b.icon} />
                  </span>
                  <h3 className="mt-4 font-serif text-xl font-semibold text-ink">{b.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink/70">{b.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="mt-12 rounded-[1.75rem] bg-ink p-7 text-white sm:p-10">
              <p className="font-serif text-2xl font-semibold">What changes when it&apos;s built</p>
              <ul className="mt-6 grid gap-5 sm:grid-cols-2">
                {CHANGES.map(([t, d]) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink">✓</span>
                    <span>
                      <b className="text-gold">{t}.</b> <span className="text-white/80">{d}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </Section>

        {/* 3b. The drawings */}
        <Section id="plans">
          <Heading eyebrow="The plans" title="See what we're building." intro="Concept drawings of the headquarters and learning hub. Tap a drawing to open it full size." />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {HQ_DRAWINGS.map((d, i) => (
              <Reveal key={d.file} delay={(i % 2) * 70}>
                <figure className="h-full overflow-hidden rounded-[1.75rem] border border-border bg-white">
                  <a href={`/support/hq/${d.file}-full.webp`} target="_blank" rel="noreferrer" className="block bg-card" aria-label={`Open the ${d.title.toLowerCase()} full size`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/support/hq/${d.file}.webp`} alt={`Jua headquarters concept drawing: ${d.title}`} width={1600} height={1067} loading="lazy" decoding="async" className="h-auto w-full transition hover:opacity-95" />
                  </a>
                  <figcaption className="p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Sheet {i + 1} of 4</p>
                    <p className="mt-1 font-serif text-xl font-semibold text-ink">{d.title}</p>
                    <p className="mt-1 leading-relaxed text-ink/70">{d.text}</p>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-card px-5 py-4">
              <a href={HQ_DRAWINGS_PDF} download className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                Download all four drawings (PDF, 1.1 MB)
              </a>
              <p className="min-w-0 flex-1 text-sm text-ink/60">
                A concept design for fundraising, not for construction. Final drawings by a registered architect and structural engineer, with county planning approval and a registered contractor, come before any building.
              </p>
            </div>
          </Reveal>
        </Section>

        {/* 4. The budget */}
        <Section id="budget">
          <Heading
            eyebrow="The budget, in full"
            title="Every shilling, in the open."
            intro="These are our current estimates (December 2026), based on Kenyan market prices. We will replace each line with a real quote as we receive them, and publish the update here."
          />
          <Reveal>
            <div className="mt-12">
              <h3 className="font-serif text-2xl font-semibold text-ink">Phase 1: Foundation</h3>
              <p className="mt-1 text-ink/65">Goal {kes(phase1)}, about US$170,000</p>
              {/* Phone: one card per line. Larger screens: a table. */}
              <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-white sm:hidden">
                {PHASE1.map(([w, why, n]) => (
                  <li key={w} className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <p className="font-semibold text-ink">{w}</p>
                      <p className="shrink-0 font-semibold tabular-nums text-ink">{n.toLocaleString('en-US')}</p>
                    </div>
                    <p className="mt-1 text-sm text-ink/60">{why}</p>
                  </li>
                ))}
                <li className="flex justify-between bg-gold/15 p-4 font-bold text-ink">
                  <span>Phase 1 total</span>
                  <span className="tabular-nums">{kes(phase1)}</span>
                </li>
              </ul>
              <div className="mt-6 hidden overflow-hidden rounded-2xl border border-border bg-white sm:block">
                <table className="w-full text-left">
                  <thead className="bg-card text-xs font-semibold uppercase tracking-[0.12em] text-tan">
                    <tr>
                      <th className="px-5 py-3">What</th>
                      <th className="px-5 py-3">Why it matters</th>
                      <th className="px-5 py-3 text-right">Estimate (KSh)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {PHASE1.map(([w, why, n]) => (
                      <tr key={w}>
                        <td className="px-5 py-4 font-semibold text-ink">{w}</td>
                        <td className="px-5 py-4 text-ink/65">{why}</td>
                        <td className="px-5 py-4 text-right tabular-nums text-ink">{n.toLocaleString('en-US')}</td>
                      </tr>
                    ))}
                    <tr className="bg-gold/15 font-bold text-ink">
                      <td className="px-5 py-4" colSpan={2}>
                        Phase 1 total
                      </td>
                      <td className="px-5 py-4 text-right tabular-nums">{phase1.toLocaleString('en-US')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <div className="mt-12">
              <h3 className="font-serif text-2xl font-semibold text-ink">Phase 2: Growth</h3>
              <p className="mt-1 text-ink/65">Goal about {kes(phase2)}, about US$130,000</p>
              <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-white">
                {PHASE2.map(([w, n]) => (
                  <li key={w} className="flex items-start justify-between gap-4 px-5 py-4">
                    <span className="text-ink">{w}</span>
                    <span className="shrink-0 tabular-nums text-ink">{n.toLocaleString('en-US')}</span>
                  </li>
                ))}
                <li className="flex justify-between bg-gold/15 px-5 py-4 font-bold text-ink">
                  <span>Phase 2 total</span>
                  <span className="tabular-nums">{kes(phase2)}</span>
                </li>
              </ul>
            </div>
          </Reveal>
          <Reveal>
            <p className="mt-10 font-serif text-2xl font-semibold text-ink">Full headquarters: about {kes(phase1 + phase2)} (about US$300,000).</p>
            {SUPPORT_CONFIRM.usdNote.show && <p className="mt-3 text-sm text-ink/55">{SUPPORT_CONFIRM.usdNote.text}</p>}
          </Reveal>
        </Section>

        {/* 5. What your contribution does */}
        <Section tint id="give">
          {given === 'paid' && <p className="mb-8 rounded-2xl bg-emerald-50 px-5 py-4 text-lg font-semibold text-emerald-800">Thank you for your gift! It has been added to the headquarters total, and Paystack has emailed your receipt.</p>}
          {given === 'pending' && <p className="mb-8 rounded-2xl bg-gold/15 px-5 py-4 text-ink">Thank you! We are waiting for Paystack to confirm your gift. If you paid by M-Pesa, refresh this page in a minute.</p>}
          {given === 'failed' && <p className="mb-8 rounded-2xl bg-red-50 px-5 py-4 text-red-800">The payment did not go through, and you were not charged. You can try again.</p>}
          <Heading eyebrow="What your contribution does" title="Every contribution builds something real." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GIFTS.map(([n, what], i) => (
              <Reveal key={n} delay={(i % 3) * 60}>
                <div className="h-full rounded-2xl border border-border bg-white p-6">
                  <p className="font-serif text-3xl font-semibold text-ink">{kes(n)}</p>
                  <p className="mt-2 leading-relaxed text-ink/70">{what}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-10 max-w-2xl text-lg leading-relaxed text-ink/75">
              Any amount matters. Most of our first supporters will give a few hundred shillings, and together that builds a headquarters.
            </p>
            <div className="mt-6">
              <ContributeButton />
            </div>
          </Reveal>
        </Section>

        {/* 6. Kept running by learners */}
        <Section>
          <Heading eyebrow="Your gift builds, learners keep it running" title="Built by supporters. Kept running by learners." />
          <Reveal delay={60}>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ink/75">
              Contributions pay for the headquarters: land, buildings and equipment. Once it&apos;s open, the running costs (staff, power, internet and the AI tutor) are covered by course fees,
              school partnerships and sponsored seats. Our plan reaches break-even with about 100 learners at the hub and about 75 online, so your gift becomes a headquarters that sustains itself, not
              a project that needs rescuing every year.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              ['US$50 a course', 'paid by learners who can'],
              ['Scholarships', '80% or all of the fee, for learners who cannot pay'],
              ['Sponsored seats', 'funded by gifts like yours'],
            ].map(([t, d], i) => (
              <Reveal key={t} delay={i * 60}>
                <div className="h-full rounded-2xl bg-card p-6">
                  <p className="font-serif text-2xl font-semibold text-ink">{t}</p>
                  <p className="mt-1 text-ink/65">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 7. Other ways to help */}
        <Section tint>
          <Heading eyebrow="Other ways to help" title="Can't give money? You can still build with us." />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {OTHER_WAYS.map(([t, d], i) => (
              <Reveal key={t} delay={(i % 2) * 60}>
                <li className="h-full rounded-2xl border border-border bg-white p-6">
                  <p className="font-semibold text-ink">{t}</p>
                  <p className="mt-1 text-ink/70">{d}</p>
                </li>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <div className="mt-10">
              <WhatsAppButton />
            </div>
          </Reveal>
        </Section>

        {/* 8. Our promise */}
        <Section>
          <Heading eyebrow="Our promise to you" title="Our promise." />
          <ol className="mt-10 max-w-3xl space-y-5">
            {PROMISES.map(([b, rest], i) => (
              <Reveal key={b} delay={i * 50}>
                <li className="flex gap-4 text-lg leading-relaxed text-ink/80">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold font-bold text-ink">{i + 1}</span>
                  <span>
                    <b className="text-ink">{b}</b> {rest}
                  </span>
                </li>
              </Reveal>
            ))}
          </ol>
        </Section>

        {/* 9. Questions */}
        <Section tint>
          <Heading eyebrow="Questions" title="Questions." />
          <div className="mt-10 max-w-3xl divide-y divide-border rounded-2xl border border-border bg-white">
            {[
              [
                'Who is behind Jua Institute?',
                'Jua was founded by Regan Ayiecho, a software engineering student at African Leadership University who grew up in rural Kisumu County. Jua was selected for the next stage of the Hult Prize @ ALU (2026), scoring 5 out of 5 for impact.',
              ],
              ...(SUPPORT_CONFIRM.registration.show ? [['Is Jua a registered organisation?', SUPPORT_CONFIRM.registration.text]] : []),
              ...(SUPPORT_CONFIRM.payment.show
                ? [['How do I contribute?', [SUPPORT_CONFIRM.payment.mpesa && `M-Pesa: ${SUPPORT_CONFIRM.payment.mpesa}.`, SUPPORT_CONFIRM.payment.bank && 'Bank transfer (details in the Contribute panel).', SUPPORT_CONFIRM.payment.card && 'Card, from anywhere.'].filter(Boolean).join(' ')]]
                : []),
              ['How will I know my money was used well?', "You'll see quarterly updates with photos and spending in our WhatsApp group and on this page, and real quotes replace estimates as they arrive."],
              [
                'Can my company, church or school sponsor a room or the whole headquarters?',
                `Yes. Message us on WhatsApp or email ${CONFIRM.email.value}, and we'll share a full proposal.`,
              ],
              ...(SUPPORT_CONFIRM.abroad.show ? [['Can I give from outside Kenya?', SUPPORT_CONFIRM.abroad.text]] : []),
            ].map(([q, a]) => (
              <details key={q} className="group p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                  {q}
                  <span className="text-2xl leading-none text-amber transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 leading-relaxed text-ink/70">{a}</p>
              </details>
            ))}
          </div>
        </Section>

        {/* 10. Closing call */}
        <section className="relative overflow-hidden bg-ink text-white">
          <Rays className="pointer-events-none absolute -bottom-32 -left-24 h-[420px] w-[420px] opacity-[0.14]" />
          <div className="relative mx-auto max-w-3xl px-5 py-20 text-center sm:py-28">
            <Reveal>
              <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-5xl">Talent is everywhere in rural Africa. Help us make sure opportunity reaches it too.</h2>
              <p className="mx-auto mt-5 max-w-xl text-lg text-white/75">Help build the headquarters that will bring learning to village after village.</p>
              <div className="mt-9">
                <Buttons light center />
              </div>
              <p className="mt-8 text-sm text-white/60">
                Questions?{' '}
                <a href={`mailto:${CONFIRM.email.value}`} className="font-semibold text-gold hover:text-white">
                  {CONFIRM.email.value}
                </a>
              </p>
            </Reveal>
          </div>
        </section>
      </main>
    </>
  );
}
