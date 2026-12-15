import Link from 'next/link';
import { ButtonLink, Icon } from '@/components/site/blocks';
import { COHORT } from '@/content/programme';

/** The two newest programmes, promoted on the home and apply pages: skills that turn into income. */
export const NEW_PROGRAMMES = [
  {
    slug: 'digital-marketing-business',
    title: 'Digital Marketing & Social Media for Business',
    icon: 'phone',
    promise: 'Market a real small business on WhatsApp, Facebook, Instagram and TikTok, using only a phone, and show the results in numbers.',
    points: ['WhatsApp Business, product photos and captions that sell', 'Short videos, AI and Canva, used honestly', 'Capstone: run a one-week campaign for a real business'],
  },
  {
    slug: 'entrepreneurship-basics',
    title: 'Entrepreneurship & Business Basics',
    icon: 'grow',
    promise: 'Turn a problem around you into a tested business idea, with a one-page plan, real numbers and a 2-minute pitch.',
    points: ['Talk to customers and test whether they will pay', 'Costs, pricing, break-even and simple records', 'Capstone: test with 5 real customers, then pitch'],
  },
] as const;

export function NewProgrammes({ tone = 'light' }: { tone?: 'light' | 'card' }) {
  return (
    <section className={tone === 'card' ? 'bg-card' : ''}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-ink">New for {COHORT.name}</span>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">Skills that turn into income</h2>
            <p className="mt-2 max-w-2xl text-ink/70">Two new 8-week programmes join {COHORT.name}, starting {COHORT.startsLabel}. Both turn skills into income, in line with Jua&apos;s promise of raising employers, not employees, and both prepare you for the mission phase.</p>
          </div>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {NEW_PROGRAMMES.map((p) => (
            <Link key={p.slug} href={`/programs/${p.slug}`} className="group flex flex-col rounded-[2rem] border border-border bg-white p-7 transition hover:border-gold hover:shadow-lg">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-gold">
                <Icon name={p.icon} />
              </span>
              <h3 className="mt-4 font-serif text-2xl font-semibold text-ink">{p.title}</h3>
              <p className="mt-2 leading-relaxed text-ink/75">{p.promise}</p>
              <ul className="mt-4 space-y-2 text-sm text-ink/80">
                {p.points.map((x) => (
                  <li key={x} className="flex gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                    {x}
                  </li>
                ))}
              </ul>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-tan group-hover:text-ink">
                See the programme <Icon name="arrow" className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-6 text-sm text-ink/60">Phone-first: every task can be done on a smartphone with mobile data. Programmes are assigned by the Jua team after admission.</p>
        <div className="mt-8 flex justify-center">
          <ButtonLink href="/programs">
            Explore all our programs <Icon name="arrow" className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
