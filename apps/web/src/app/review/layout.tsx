import { redirect } from 'next/navigation';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';
import { isStaffAccess } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

/** Scholarship review, inside the staff website's frame. */
export default async function ReviewLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const access = user ? await staffAccess(user.email) : null;
  if (!user || !isStaffAccess(access)) redirect('/admin/login');
  return (
    <AdminShell email={user.email ?? ''} access={access!}>
      {children}
    </AdminShell>
  );
}
