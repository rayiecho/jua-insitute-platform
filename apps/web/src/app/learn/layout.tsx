import { cookies } from 'next/headers';
import { AdminShell } from '@/components/admin/AdminShell';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { getSessionUser, isAdmin } from '@/lib/auth/guards';
import { APP_METADATA, APP_VIEWPORT } from '@/lib/app-meta';

export const metadata = APP_METADATA;
export const viewport = APP_VIEWPORT;

/** Lessons open inside the student portal, or inside the staff area for staff who are in staff mode. */
export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const [user, jar] = await Promise.all([getSessionUser(), cookies()]);
  if (isAdmin(user?.email) && jar.get('jua_mode')?.value !== 'learning') return <AdminShell email={user?.email ?? ''}>{children}</AdminShell>;
  return <DashboardShell>{children}</DashboardShell>;
}
