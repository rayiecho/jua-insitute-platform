import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { LearnGate } from '@/components/dashboard/LearnGate';
import { APP_METADATA, APP_VIEWPORT } from '@/lib/app-meta';
import { learnerGate } from '@/lib/learnerGate';

export const viewport = APP_VIEWPORT;
export const metadata = { ...APP_METADATA, title: 'Student portal · Jua Institute', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Only admitted learners (and staff) use the learning app; everyone else sees where their application stands. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const g = await learnerGate();
  if (g.user && !g.ok) return <LearnGate app={g.app} />;
  return <DashboardShell>{children}</DashboardShell>;
}
