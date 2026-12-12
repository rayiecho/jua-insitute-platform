import { redirect } from 'next/navigation';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';
import { isStaffAccess } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/AdminShell';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Jua Institute' };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  // Staff have their own sign-in page; nobody else ever sees the admin area.
  const access = user ? await staffAccess(user.email) : null;
  if (!user || !isStaffAccess(access)) redirect('/admin/login');

  // Small counts shown next to the menu items that need attention.
  const admin = createAdminClient();
  const [messages, applications, failedVideos, seatRequests, drafts, unreadEmails, teamNew, openComplaints, scholarApps, manualPays, programmeNew] = await Promise.all([
    admin.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    admin.from('enrollment_applications').select('id, course:courses!inner(status)', { count: 'exact', head: true }).eq('status', 'pending').neq('course.status', 'hidden'),
    // Only failures still unsolved: the lesson has no video yet and is shown to learners.
    admin.from('video_jobs').select('id, node:curriculum_nodes!inner(id)', { count: 'exact', head: true }).eq('status', 'failed').is('node.video_url', null).neq('node.lesson_type', 'quiz').neq('node.content_status', 'draft').not('node.external_id', 'is', null),
    admin.from('class_session_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'requested'),
    admin.from('curriculum_nodes').select('id', { count: 'exact', head: true }).eq('content_status', 'draft').not('external_id', 'is', null),
    admin.from('inbox_emails').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    admin.from('staff_applications').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    admin.from('complaints').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    admin.from('scholarship_applications').select('id', { count: 'exact', head: true }).in('status', ['submitted', 'under_review']),
    admin.from('manual_payments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('programme_applications').select('id', { count: 'exact', head: true }).in('status', ['received', 'reviewing']),
  ]);

  return (
    <AdminShell
      email={user!.email ?? ''}
      access={access!}
      counts={{
        '/admin/inquiries': messages.count ?? 0,
        '/admin/applications': applications.count ?? 0,
        '/admin/videos': failedVideos.count ?? 0,
        '/admin/classes': seatRequests.count ?? 0,
        '/admin/lessons': drafts.count ?? 0,
        '/admin/inbox': unreadEmails.count ?? 0,
        '/admin/team': teamNew.count ?? 0,
        '/admin/programme': programmeNew.count ?? 0,
        '/admin/complaints': openComplaints.count ?? 0,
        '/admin/access': (scholarApps.count ?? 0) + (manualPays.count ?? 0),
      }}
    >
      {children}
    </AdminShell>
  );
}
