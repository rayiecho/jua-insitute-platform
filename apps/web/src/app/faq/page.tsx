import { SiteHeader } from '@/components/layout/SiteHeader';
import { Faq } from '@/components/home/Faq';
import { ButtonLink, CtaBand, PageHero } from '@/components/site/blocks';
import { FAQS } from '@/content/site';
import { JsonLd, faqJsonLd } from '@/lib/seo';

export const metadata = {
  title: 'FAQ',
  description: 'Answers about Jua Institute: who can learn, what it costs, how the AI tutor works and how your village can get a hub.',
};

export default function FaqPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <JsonLd data={faqJsonLd()} />
        <PageHero eyebrow="FAQ" title="Questions people ask us." />
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <Faq items={FAQS} />
        </section>
        <CtaBand
          title="Still have a question?"
          actions={
            <ButtonLink href="/contact" tone="dark">
              Contact us
            </ButtonLink>
          }
        />
      </main>
    </>
  );
}
