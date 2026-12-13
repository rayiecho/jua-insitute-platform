import { createAdminClient } from '@/lib/supabase/admin';

/** Small counts of things waiting, shown next to staff menu items and on the staff home. */
export async function staffCounts(): Promise<Record<string, number>> {
  const admin = createAdminClient();
  const [messages, applications, failedVideos, seatRequests, drafts, unreadEmails, teamNew, openComplaints, scholarApps, manualPays, programmeNew, mentorsOpen] = await Promise.all([
    admin.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    admin.from('enrollment_applications').select('id, course:courses!inner(status)', { count: 'exact', head: true }).eq('status', 'pending').neq('course.status', 'hidden'),
    // Only failures still unsolved: the lesson has no video yet and is shown to learners.
    admin.from('video_jobs').select('id, node:curriculum_nodes!inner(id)', { count: 'exact', head: true }).eq('status', 'failed').is('node.video_url', null).neq('node.lesson_type', 'quiz').neq('node.content_status', 'draft').not('node.external_id', 'is', null),
    admin.from('class_session_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'requested'),
    // Drafts waiting for review: lessons that are in a week (archived lessons have none, and are not waiting).
    admin.from('curriculum_nodes').select('id', { count: 'exact', head: true }).eq('content_status', 'draft').not('external_id', 'is', null).not('week_id', 'is', null),
    admin.from('inbox_emails').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    // New team applications, counting a person once per role (a repeat application is the same work).
    admin.from('staff_applications').select('email, role').eq('status', 'new').limit(2000),
    admin.from('complaints').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    admin.from('scholarship_applications').select('id', { count: 'exact', head: true }).in('status', ['submitted', 'under_review']),
    admin.from('manual_payments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('programme_applications').select('id', { count: 'exact', head: true }).in('status', ['received', 'reviewing']),
    admin.from('mentor_requests').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);

  return {
        '/admin/inquiries': messages.count ?? 0,
        '/admin/applications': applications.count ?? 0,
        '/admin/videos': failedVideos.count ?? 0,
        '/admin/classes': seatRequests.count ?? 0,
        '/admin/lessons': drafts.count ?? 0,
        '/admin/inbox': unreadEmails.count ?? 0,
        '/admin/team': new Set((teamNew.data ?? []).map((a) => `${(a.email ?? '').toLowerCase()}|${a.role}`)).size,
        '/admin/programme': programmeNew.count ?? 0,
        '/admin/complaints': openComplaints.count ?? 0,
        '/admin/access': (scholarApps.count ?? 0) + (manualPays.count ?? 0),
      '/admin/mentors': mentorsOpen.count ?? 0,
  };
}
