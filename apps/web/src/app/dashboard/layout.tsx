import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { APP_METADATA, APP_VIEWPORT } from '@/lib/app-meta';

export const viewport = APP_VIEWPORT;
export const metadata = { ...APP_METADATA, title: 'Student portal · Jua Institute', robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
