import { DashboardShell } from '@/components/dashboard/DashboardShell';

export const metadata = { title: 'Student portal · Jua Institute', robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
