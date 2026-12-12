import Link from 'next/link';
import { LogoMark } from '@/components/brand/Logo';

export const metadata = { title: 'Offline · Jua' };
export const dynamic = 'force-static';

/** Shown by the app when a page that was never opened is asked for without internet. */
export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-4 bg-card px-6 text-center">
      <LogoMark className="h-16 w-16" />
      <h1 className="font-serif text-3xl font-semibold text-ink">You&apos;re offline</h1>
      <p className="max-w-md text-ink/70">This page has not been saved on your device yet. Lessons and pages you opened before still work: go back, or open your learning.</p>
      <Link href="/dashboard" className="rounded-full bg-gold px-6 py-3 font-semibold text-ink">
        My learning
      </Link>
    </main>
  );
}
