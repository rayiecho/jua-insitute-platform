import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { Eyebrow, Icon, PageHero, SectionTitle } from '@/components/site/blocks';
import { InquiryForm } from '@/components/site/InquiryForm';
import { SunriseScene } from '@/components/site/SunriseScene';
import { CONFIRM, SITE } from '@/content/site';
import { HUB_PHOTOS } from '@/content/photos';

export const metadata = {
  title: 'Hubs: learning hubs in rural Kenya',
  description: "Jua's first hub is open in Ogwedhi village, Muhoroni, Kisumu County. Want a Jua hub in your village? Tell us where.",
};

export default function HubsPage() {
  const h = SITE.hub;
  const rows: [string, string, string][] = [
    ['pin', 'Location', h.location],
    ['laptop', 'Equipment', `${h.computers} computers with the Jua learning app`],
    ['users', 'Learners', `${h.learnersPerDay} a day`],
    ['clock', 'Sessions', `${h.sessionMinutes} minutes each`],
    ...(CONFIRM.hubHours.show ? ([['clock', 'Opening hours', CONFIRM.hubHours.value]] as [string, string, string][]) : []),
    ['heart', 'Cost to learners', h.cost],
  ];
  // Without a confirmed pin, the map shows the Muhoroni area (the town), never a guessed hub spot.
  const { lat, lng } = CONFIRM.hubPin;
  const q = CONFIRM.hubPin.show ? `${lat},${lng}` : 'Muhoroni, Kisumu County, Kenya';
  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${CONFIRM.hubPin.show ? 14 : 10}&output=embed`;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero eyebrow="Hubs · Where we work" title="Our first hub is open in Ogwedhi village." intro="More villages are planned. Each hub belongs to the community it serves." />

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div>
            <SectionTitle eyebrow="Our first hub" title="Ogwedhi" />
            <Reveal delay={80}>
              <dl className="mt-8 divide-y divide-border rounded-3xl border border-border bg-white">
                {rows.map(([icon, k, v]) => (
                  <div key={k} className="flex gap-4 p-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-amber">
                      <Icon name={icon} className="h-5 w-5" />
                    </span>
                    <div>
                      <dt className="text-sm font-semibold uppercase tracking-wide text-tan">{k}</dt>
                      <dd className="mt-0.5 text-ink/85">{v}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <div className="space-y-6">
            {/* Photos: real photos of the hub, never stock pictures of children. */}
            <Reveal>
              {HUB_PHOTOS.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {HUB_PHOTOS.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={p.src} src={p.src} alt={p.alt} className={`w-full rounded-2xl object-cover ${i === 0 ? 'col-span-2 aspect-[16/9]' : 'aspect-square'}`} />
                  ))}
                </div>
              ) : (
                <div className="overflow-hidden rounded-3xl bg-ink">
                  <SunriseScene className="block h-auto w-full" />
                  <p className="px-6 pb-5 text-sm text-white/60">Photos of the Ogwedhi hub and its learners are coming soon.</p>
                </div>
              )}
            </Reveal>
            <Reveal delay={100}>
              <div className="overflow-hidden rounded-3xl border border-border">
                <iframe title="Map of the Muhoroni area, Kisumu County" src={mapSrc} className="h-72 w-full" />
                <p className="bg-card px-5 py-3 text-sm text-ink/65">
                  {CONFIRM.hubPin.show ? 'Ogwedhi hub' : 'Muhoroni sub-county, Kisumu County. Exact pin coming soon.'}
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* What's next */}
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <Eyebrow light>What&rsquo;s next</Eyebrow>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Taking Jua further.</h2>
            </Reveal>
            <div className={`mt-10 grid gap-5 ${CONFIRM.campus.show ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
              {[
                ['building', 'More village hubs', 'More hubs across rural Kisumu and beyond.'],
                ...(CONFIRM.campus.show ? [['grow', 'A permanent campus', CONFIRM.campus.text]] : []),
                ['phone', 'The voice tutor', 'To reach learners who live too far from any hub, on basic phones.'],
              ].map(([icon, t, d], i) => (
                <Reveal key={t} delay={i * 100}>
                  <div className="h-full rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                    <Icon name={icon} className="h-8 w-8 text-gold" />
                    <h3 className="mt-5 font-serif text-xl font-semibold">{t}</h3>
                    <p className="mt-2 text-white/70">{d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Request a hub */}
        <section id="request" className="scroll-mt-20 mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
          <SectionTitle
            eyebrow="Your village"
            title="Want a Jua hub in your village? Tell us where."
            intro="Share a few details and we will get in touch to talk about what your community needs."
          />
          <Reveal delay={80}>
            <InquiryForm kind="hub_request" />
          </Reveal>
        </section>
      </main>
    </>
  );
}
