import Link from 'next/link';

/** The Jua Foundation Scholarships spotlight: a thin gold bar on every page, pointing to apply. */
export function ScholarshipBar({ href, compact = false }: { href: string; compact?: boolean }) {
  return (
    <Link href={href} className="block bg-gold px-4 py-2 text-center text-sm font-semibold text-ink hover:bg-amber hover:text-white print:hidden">
      <span className="mr-1.5 inline-block rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gold">Open</span>
      Jua Foundation Scholarships{compact ? '' : ': Full, 80% and 50% of tuition. First 2 weeks free.'} <span className="underline">Apply now →</span>
    </Link>
  );
}
