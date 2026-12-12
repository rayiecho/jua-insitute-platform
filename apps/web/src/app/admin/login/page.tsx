import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';
import { isStaffAccess } from '@/lib/auth/roles';
import { LogoMark } from '@/components/brand/Logo';
import { EmailAuthForm } from '@/components/auth/EmailAuthForm';
import { SwitchAccountButton } from '@/components/admin/SwitchAccountButton';
import { Rays } from '@/components/site/blocks';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Staff sign-in · Jua Institute', robots: { index: false, follow: false } };

/**
 * The staff way in, kept apart from the learners' /login: its own address, its
 * own look, and it only ever leads to the admin area. Learners never see it.
 */
export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user && isStaffAccess(await staffAccess(user.email))) redirect('/admin');

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4 py-16">
      <Rays className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] opacity-[0.12]" />
      <Rays className="pointer-events-none absolute -bottom-40 -right-32 h-[30rem] w-[30rem] opacity-[0.08]" color="#C97A2B" />
      <div className="relative w-full max-w-sm">
        <div className="flex items-center justify-center gap-3 text-white">
          <LogoMark className="h-11 w-11" />
          <div>
            <p className="font-serif text-lg font-semibold leading-tight">Jua Institute</p>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Staff area</p>
          </div>
        </div>

        <div className="mt-8 rounded-[2rem] bg-white p-8 shadow-2xl">
          <h1 className="font-serif text-2xl font-semibold text-ink">Staff sign-in</h1>
          {user ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">
                You are signed in as <b className="text-ink">{user.email}</b>, which is a learner account and has no staff access.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <SwitchAccountButton />
                <Link href="/dashboard" className="rounded-full border border-border px-5 py-2.5 text-center text-sm font-semibold text-ink hover:border-gold">
                  Go to my learning
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink/60">For Jua staff only. Use your staff email; we send you a short code.</p>
              <div className="mt-6">
                <EmailAuthForm mode="signin" next="/admin" />
              </div>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-white/50">
          Are you a learner?{' '}
          <Link href="/login" className="font-semibold text-gold hover:text-white">
            Learner login
          </Link>
        </p>
      </div>
    </main>
  );
}
