import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { Icon, PageHero } from '@/components/site/blocks';
import { InquiryForm } from '@/components/site/InquiryForm';
import { CONFIRM, SITE } from '@/content/site';

export const metadata = {
  title: 'Contact',
  description: 'Get in touch with Jua Institute: partnerships, sponsoring a hub, volunteering, or bringing a Jua hub to your village in Kenya.',
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero eyebrow="Contact" title="Talk to us." intro="Questions, ideas, or a village that needs a hub: we would love to hear from you." />
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
          <Reveal>
            <ul className="space-y-4">
              {CONFIRM.email.show && (
                <li>
                  <a href={`mailto:${CONFIRM.email.value}`} className="flex gap-4 rounded-3xl border border-border bg-white p-6 hover:border-gold">
                    <Icon name="mail" className="h-6 w-6 shrink-0 text-amber" />
                    <span>
                      <span className="block text-sm font-semibold uppercase tracking-wide text-tan">Email</span>
                      <span className="text-ink">{CONFIRM.email.value}</span>
                    </span>
                  </a>
                </li>
              )}
              {CONFIRM.phone.show && (
                <li>
                  <a href={`https://wa.me/${CONFIRM.phone.whatsapp}`} target="_blank" rel="noreferrer" className="flex gap-4 rounded-3xl border border-border bg-white p-6 hover:border-gold">
                    <Icon name="phone" className="h-6 w-6 shrink-0 text-amber" />
                    <span>
                      <span className="block text-sm font-semibold uppercase tracking-wide text-tan">Phone / WhatsApp</span>
                      <span className="text-ink">{CONFIRM.phone.value}</span>
                    </span>
                  </a>
                </li>
              )}
              <li className="flex gap-4 rounded-3xl border border-border bg-white p-6">
                <Icon name="pin" className="h-6 w-6 shrink-0 text-amber" />
                <span>
                  <span className="block text-sm font-semibold uppercase tracking-wide text-tan">Our hub</span>
                  <span className="text-ink">{SITE.hub.shortLocation}</span>
                </span>
              </li>
            </ul>
          </Reveal>
          <Reveal delay={80}>
            <InquiryForm kind="contact" />
          </Reveal>
        </section>
      </main>
    </>
  );
}
