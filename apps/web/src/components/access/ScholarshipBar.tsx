import Link from 'next/link';
import { COHORT } from '@/content/programme';

/** The thin gold bar on every public page: Cohort 1 and the Jua Foundation Scholarships, pointing to /apply. */
export function ScholarshipBar() {
  return (
    <Link href="/apply#apply" className="block bg-gold px-4 py-2 text-center text-sm font-semibold text-ink hover:bg-amber hover:text-white print:hidden">
      {COHORT.name} starts {COHORT.startsLabel} · 100 places · Jua Foundation Scholarships available · <span className="underline">Apply by 15 January →</span>
    </Link>
  );
}

/** Inside the learner dashboard: the Jua Foundation Scholarships for learners already studying (Access & scholarships). */
export function AccessBar({ href }: { href: string }) {
  return (
    <Link href={href} className="block bg-gold px-4 py-2 text-center text-sm font-semibold text-ink hover:bg-amber hover:text-white print:hidden">
      <span className="mr-1.5 inline-block rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gold">Open</span>
      Jua Foundation Scholarships <span className="underline">Apply now →</span>
    </Link>
  );
}
