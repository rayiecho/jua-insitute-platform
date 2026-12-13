import Link from 'next/link';
import { APP_METADATA, APP_VIEWPORT } from '@/lib/app-meta';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdmin } from '@/lib/auth/guards';
import { EmailAuthForm } from '@/components/auth/EmailAuthForm';
import { LogoMark } from '@/components/brand/Logo';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Rays } from '@/components/site/blocks';

export const dynamic = 'force-dynamic';
export const metadata = { ...APP_METADATA, title: 'Learner login · Jua Institute' };
export const viewport = APP_VIEWPORT;

/** The learners' way in. Already signed in? Straight to the dashboard. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  // Where to go after signing in, e.g. the lesson someone tried to open. Only paths on this site.
  const asked = (await searchParams).next ?? '';
  // Only paths on this site: "/x" yes; "//evil.com" and "/\evil.com" (browsers read "\" as "/") no.
  const next = /^\/(?![/\\])/.test(asked) ? asked : '/dashboard';
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // The staff account belongs in the staff area, not the learner dashboard.
  if (user) redirect(isAdmin(user.email) ? '/admin' : next);

  return (
    <>
      <SiteHeader />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-card px-4 py-16">
        <Rays className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 opacity-20" />
        <Rays className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 opacity-15" color="#C97A2B" />
        <div className="relative w-full max-w-md rounded-[2rem] border border-border bg-white p-8 shadow-sm sm:p-10">
          <LogoMark className="mx-auto h-16 w-16" />
          <h1 className="mt-5 text-center font-serif text-3xl font-semibold text-ink">Welcome back</h1>
          <p className="mt-2 text-center text-ink/65">Sign in with your email. We will send you a short code.</p>
          <div className="mt-8">
            <EmailAuthForm mode="signin" next={next} />
          </div>
          <p className="mt-8 border-t border-border pt-6 text-center text-sm text-ink/60">
            New to Jua?{' '}
            <Link href="/programs" className="font-semibold text-tan hover:text-ink">
              Choose a course to start
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
