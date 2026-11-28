import Link from 'next/link';
import { ADMIN_EMAIL } from '@/lib/auth/guards';
import { Logo } from '@/components/brand/Logo';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { EmailAuthForm } from '@/components/auth/EmailAuthForm';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';


export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-6">
        <Logo />
        <p className="mt-6 text-center text-sm text-ink/60">Admin sign-in — verify to continue.</p>
        <div className="mt-4 w-full">
          <EmailAuthForm mode="signin" next="/admin" />
        </div>
      </div>
    );
  }

  if (user.email !== ADMIN_EMAIL) {
    return (
      <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-xl font-semibold text-ink">Not authorized</p>
        <p className="mt-2 text-sm text-ink/60">
          Signed in as {user.email}, which doesn&apos;t have admin access.
        </p>
        <Link href="/" className="mt-4 text-sm font-medium text-tan hover:text-ink">
          ← Back to Jua Institute
        </Link>
      </div>
    );
  }

  return <AdminShell email={user.email ?? ''}>{children}</AdminShell>;
}
