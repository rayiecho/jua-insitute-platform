import { redirect } from 'next/navigation';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';
import { isStaffAccess } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/AdminShell';
import { staffCounts } from '@/lib/admin/counts';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Jua Institute' };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  // Staff have their own sign-in page; nobody else ever sees the admin area.
  const access = user ? await staffAccess(user.email) : null;
  if (!user || !isStaffAccess(access)) redirect('/admin/login');

  const counts = await staffCounts();

  return (
    <AdminShell
      email={user!.email ?? ''}
      access={access!}
      counts={counts}
    >
      {children}
    </AdminShell>
  );
}
