import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon, PageHero, SectionTitle } from '@/components/site/blocks';
import { InquiryForm } from '@/components/site/InquiryForm';
import { CONFIRM } from '@/content/site';

export const metadata = {
  title: 'Get involved',
  description: 'Partner with Jua, sponsor a hub, volunteer, or donate equipment. Help bring learning to every village.',
};

const WAYS = [
  { icon: 'handshake', who: 'Partners', sub: 'NGOs, schools, county governments', what: 'Bring Jua to a community, co-run programs, share learning content.', cta: 'Partner with us', topic: 'partner' },
  { icon: 'heart', who: 'Sponsors and funders', sub: 'Individuals, foundations, donors', what: "Sponsor learners' seats, fund a new hub or computers.", cta: 'Sponsor a hub', topic: 'sponsor' },
  { icon: 'handshake', who: 'Join the team', sub: 'Paid and commission roles', what: 'Open roles in digital marketing, curriculum quality and running our hub.', cta: 'See open roles', topic: 'careers', href: '/careers' },
  { icon: 'users', who: 'Volunteers and facilitators', sub: 'Teachers, mentors, creators', what: 'Help learners at a hub, create content, mentor.', cta: 'See roles and apply', topic: 'volunteer', href: '/volunteer' },
  { icon: 'building', who: 'Companies', sub: 'Businesses of any size', what: 'Donate computers or equipment, offer internships to learners.', cta: 'Support us', topic: 'company' },
];

export default async function GetInvolvedPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Get involved"
          title="Help us open the next hub."
          intro={<>Your support funds scholarships for learners who cannot pay, and helps us open the next hub.{CONFIRM.sponsorshipAmounts.show ? ` ${CONFIRM.sponsorshipAmounts.value}` : ''}</>}
        />

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WAYS.map((w, i) => (
              <Reveal key={w.who} delay={i * 80}>
                <div className="flex h-full flex-col rounded-3xl border border-border bg-white p-7 shadow-sm">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-amber">
                    <Icon name={w.icon} />
                  </span>
                  <h2 className="mt-5 font-serif text-xl font-semibold text-ink">{w.who}</h2>
                  <p className="text-sm text-ink/55">{w.sub}</p>
                  <p className="mt-3 flex-1 leading-relaxed text-ink/75">{w.what}</p>
                  <a href={'href' in w ? w.href : `/get-involved?topic=${w.topic}#form`} className="mt-6 inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
                    {w.cta} <Icon name="arrow" className="h-4 w-4" />
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Build Jua's Headquarters (moved here from the main menu) */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-6 rounded-[2rem] bg-ink p-8 text-white sm:p-10">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Build Jua&apos;s Headquarters</p>
                <h2 className="mt-3 font-serif text-3xl font-semibold">Help build Jua&apos;s home near Muhoroni.</h2>
                <p className="mt-3 text-white/75">See the plan, the full budget and how to contribute.</p>
              </div>
              <ButtonLink href="/support">
                Build Jua&apos;s Headquarters <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
            </div>
          </Reveal>
        </section>

        <section id="form" className="scroll-mt-20 border-t border-border bg-card">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:px-8">
            <SectionTitle eyebrow="Tell us" title="How would you like to help?" intro="One short form for everyone. We read every message and reply personally." />
            <Reveal delay={80}>
              <InquiryForm key={topic ?? ''} kind="get_involved" defaultTopic={['partner', 'sponsor', 'volunteer', 'company'].includes(topic ?? '') ? topic : ''} />
            </Reveal>
          </div>
        </section>
      </main>
    </>
  );
}
