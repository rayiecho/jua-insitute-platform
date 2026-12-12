import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { portfolioData } from '@/lib/portfolio';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
  const admin = createAdminClient();
  const { data } = await admin.from('portfolios').select('user_id').eq('slug', slug.slice(0, 60)).eq('published', true).maybeSingle();
  return data ? portfolioData(admin, data.user_id) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug);
  return d ? { title: `${d.name} · Portfolio · Jua Institute`, description: d.portfolio.headline ?? undefined } : { title: 'Portfolio · Jua Institute' };
}

/** A learner's published portfolio, public at /p/<slug>. */
export default async function PublicPortfolio({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { portfolio: p } = d;
  const certs = d.programmes.filter((r) => r.certificateId);
  return (
    <main className="min-h-screen bg-card">
      <header className="bg-ink px-6 py-14 text-white">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Jua Institute · Portfolio</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">{d.name}</h1>
          {p.headline && <p className="mt-3 text-lg text-white/80">{p.headline}</p>}
          {!!p.links.length && (
            <div className="mt-5 flex flex-wrap gap-2">
              {p.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer nofollow" className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/20">
                  {l.label || l.url.replace(/^https?:\/\//, '')}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>
      <div className="mx-auto max-w-3xl space-y-8 px-6 py-10">
        {p.about && <p className="whitespace-pre-line text-lg leading-relaxed text-ink/80">{p.about}</p>}
        {!!p.items.length && (
          <section>
            <h2 className="font-serif text-2xl font-semibold text-ink">Work</h2>
            <div className="mt-4 space-y-4">
              {p.items.map((it, i) => (
                <article key={i} className="rounded-3xl border border-border bg-white p-6">
                  <h3 className="font-serif text-xl font-semibold text-ink">{it.title}</h3>
                  {it.text && <p className="mt-2 whitespace-pre-line text-ink/75">{it.text}</p>}
                  {it.url && (
                    <a href={it.url} target="_blank" rel="noreferrer nofollow" className="mt-3 inline-block font-semibold text-tan hover:text-ink">
                      See it →
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
        {!!d.programmes.length && (
          <section>
            <h2 className="font-serif text-2xl font-semibold text-ink">Learning at Jua</h2>
            <ul className="mt-4 space-y-2">
              {d.programmes.map((r) => (
                <li key={r.title} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3">
                  <span className="font-semibold text-ink">{r.title}</span>
                  {r.certificateId ? (
                    <Link href={`/certificate/${r.certificateId}`} className="text-sm font-semibold text-tan hover:text-ink">
                      Certificate ✓
                    </Link>
                  ) : (
                    <span className="text-sm text-ink/55">In progress</span>
                  )}
                </li>
              ))}
            </ul>
            {!!certs.length && <p className="mt-2 text-xs text-ink/50">Certificates can be checked on the Jua Institute website.</p>}
          </section>
        )}
        <p className="pt-6 text-center text-sm text-ink/50">
          <Link href="/" className="hover:text-ink">
            juainstitute.tech
          </Link>
        </p>
      </div>
    </main>
  );
}
