import Link from 'next/link';
import { LogoMark } from '@/components/brand/Logo';

export const metadata = { title: 'Page not found', robots: { index: false } };

/** Any address that does not exist: a friendly way back, never a bare error. */
export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-card px-6 py-20 text-center">
      <LogoMark className="h-14 w-14" />
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-tan">Page not found</p>
      <h1 className="mt-2 font-serif text-4xl font-semibold text-ink">We couldn&apos;t find that page.</h1>
      <p className="mt-3 max-w-md text-ink/65">The link may be old, or the page may have moved. These will get you where you were going:</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-ink px-6 py-3 font-semibold text-white">
          Home
        </Link>
        <Link href="/apply#apply" className="rounded-full bg-gold px-6 py-3 font-semibold text-ink">
          Apply for Cohort 1 2027
        </Link>
        <Link href="/contact" className="rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-border">
          Contact us
        </Link>
      </div>
    </main>
  );
}
