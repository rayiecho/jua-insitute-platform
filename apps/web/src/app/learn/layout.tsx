import { cookies } from 'next/headers';
import { AdminShell } from '@/components/admin/AdminShell';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { LearnGate } from '@/components/dashboard/LearnGate';
import { learnerGate } from '@/lib/learnerGate';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';
import { APP_METADATA, APP_VIEWPORT } from '@/lib/app-meta';

export const metadata = APP_METADATA;
export const viewport = APP_VIEWPORT;

/** Lessons open inside the student portal, or inside the staff area for staff who are in staff mode. */
export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const [user, jar] = await Promise.all([getSessionUser(), cookies()]);
  const access = await staffAccess(user?.email);
  if (has(access, 'content') && jar.get('jua_mode')?.value !== 'learning') return <AdminShell email={user?.email ?? ''} access={access!}>{children}</AdminShell>;
  // Lessons are for admitted learners only (lib/learnerGate.ts).
  const g = await learnerGate();
  if (g.user && !g.ok) return <LearnGate app={g.app} />;
  return <DashboardShell>{children}</DashboardShell>;
}
