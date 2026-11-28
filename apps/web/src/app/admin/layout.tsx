import Link from 'next/link';
import { getSessionUser, isAdmin } from '@/lib/auth/guards';
import { LogoMark } from '@/components/brand/Logo';
import { EmailAuthForm } from '@/components/auth/EmailAuthForm';
import { AdminShell } from '@/components/admin/AdminShell';
import { createAdminClient } from '@/lib/supabase/admin';
import { Rays } from '@/components/site/blocks';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Jua Institute' };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4">
        <Rays className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] opacity-[0.12]" />
        <div className="relative w-full max-w-sm rounded-[2rem] bg-white p-8 shadow-2xl">
          <LogoMark className="mx-auto h-14 w-14" />
          <h1 className="mt-4 text-center font-serif text-2xl font-semibold text-ink">Jua admin</h1>
          {user ? (
            <div className="mt-4 text-center">
              <p className="text-sm text-ink/65">
                Signed in as <b>{user.email}</b>, which does not have admin access.
              </p>
              <Link href="/" className="mt-5 inline-block text-sm font-semibold text-tan hover:text-ink">
                ← Back to Jua Institute
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-2 text-center text-sm text-ink/60">Sign in with the admin email to continue.</p>
              <div className="mt-6">
                <EmailAuthForm mode="signin" next="/admin" />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Small counts shown next to the menu items that need attention.
  const admin = createAdminClient();
  const [messages, applications, failedVideos, seatRequests] = await Promise.all([
    admin.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    admin.from('enrollment_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('video_jobs').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
    admin.from('class_session_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'requested'),
  ]);

  return (
    <AdminShell
      email={user.email ?? ''}
      counts={{
        '/admin/inquiries': messages.count ?? 0,
        '/admin/applications': applications.count ?? 0,
        '/admin/videos': failedVideos.count ?? 0,
        '/admin/classes': seatRequests.count ?? 0,
      }}
    >
      {children}
    </AdminShell>
  );
}
