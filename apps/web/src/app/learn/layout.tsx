import { DashboardShell } from '@/components/dashboard/DashboardShell';

/** Lessons open inside the student portal. */
export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
