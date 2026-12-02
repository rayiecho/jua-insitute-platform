import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { PageHero } from '@/components/site/blocks';
import { CONFIRM } from '@/content/site';

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Shared layout for the Privacy Policy and Terms: summary, contents, numbered sections, contact. */
export function LegalPage({ eyebrow, title, intro, updated, summary, sections, other }: { eyebrow: string; title: string; intro: string; updated: string; summary: string[]; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero eyebrow={eyebrow} title={title} intro={intro} />
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-sm text-ink/55">Last updated {updated}</p>

          <section className="mt-6 rounded-[1.75rem] border border-gold/40 bg-gold/10 p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-tan">In plain words</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {summary.map((s) => (
                <li key={s} className="flex gap-3 leading-relaxed text-ink/85">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-bold text-ink">✓</span>
                  {s}
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-14 grid gap-12 lg:grid-cols-[15rem_1fr]">
            <nav aria-label="Contents" className="lg:sticky lg:top-24 lg:self-start">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-tan">Contents</p>
              <ol className="mt-4 space-y-1 border-l border-border text-sm">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-ink/65 hover:border-gold hover:text-ink">
                      {i + 1}. {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="min-w-0 max-w-3xl">
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-24 border-b border-border pb-10 pt-2 last:border-0 [&+section]:pt-10">
                  <h2 className="flex items-baseline gap-3 font-serif text-2xl font-semibold text-ink">
                    <span className="text-base font-semibold text-amber">{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </h2>
                  <div className="legal mt-4 space-y-4 leading-relaxed text-ink/80">{s.body}</div>
                </section>
              ))}

              <div className="mt-12 rounded-[1.75rem] bg-ink p-7 text-white sm:p-9">
                <p className="font-serif text-2xl font-semibold">Questions about this page?</p>
                <p className="mt-2 text-white/75">We read every message and reply personally.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {CONFIRM.email.show && (
                    <a href={`mailto:${CONFIRM.email.value}`} className="rounded-full bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-white">
                      {CONFIRM.email.value}
                    </a>
                  )}
                  <Link href={other.href} className="rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white hover:border-gold hover:text-gold">
                    {other.label}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/** A simple two- or three-column table for legal pages; a stacked list on phones. */
export function LegalTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-white sm:hidden">
        {rows.map((r, i) => (
          <li key={i} className="space-y-1 p-4">
            <p className="font-semibold text-ink">{r[0]}</p>
            {r.slice(1).map((c, j) => (
              <p key={j} className="text-sm text-ink/70">
                <span className="font-semibold text-tan">{head[j + 1]}: </span>
                {c}
              </p>
            ))}
          </li>
        ))}
      </ul>
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-white sm:block">
        <table className="w-full text-left text-[0.95rem]">
          <thead className="bg-card text-xs font-semibold uppercase tracking-[0.12em] text-tan">
            <tr>
              {head.map((h) => (
                <th key={h} className="px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border align-top">
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={`px-4 py-3 ${j === 0 ? 'font-semibold text-ink' : 'text-ink/75'}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export const Ul = ({ items }: { items: ReactNode[] }) => (
  <ul className="space-y-2">
    {items.map((it, i) => (
      <li key={i} className="flex gap-3">
        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
        <span>{it}</span>
      </li>
    ))}
  </ul>
);
