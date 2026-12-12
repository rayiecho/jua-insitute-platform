import { createAdminClient } from '@/lib/supabase/admin';
import { oldProgramIds } from '@/lib/courses/old';
import { assertAdminPage } from '@/lib/auth/guards';
import { PageHeader } from '@/components/admin/ui';
import { BroadcastComposer, type BroadcastRow } from '@/components/admin/BroadcastComposer';
import { emailConfigured } from '@/lib/email/send';

export const dynamic = 'force-dynamic';

/** Email many people at once: all learners, one course, applicants or the waitlist. */
export default async function AdminMessagesPage() {
  await assertAdminPage('communications');
  const admin = createAdminClient();
  const [old, { data: courses }, { data: history, error }] = await Promise.all([
    oldProgramIds(admin),
    admin.from('courses').select('id, title').order('created_at', { ascending: true }),
    admin.from('email_broadcasts').select('id, subject, audience_label, total, sent, failed, status, created_at, created_by').order('created_at', { ascending: false }).limit(50),
  ]);

  return (
    <div className="w-full max-w-5xl">
      <PageHeader
        title="Send to learners"
        description="Write once, and every person gets their own email from info@juainstitute.tech in the Jua design. Their replies come back to the Inbox."
      />
      {error && (
        <p className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Run <code>packages/supabase/migrations/0021_email_sending.sql</code> in the Supabase SQL editor first.
        </p>
      )}
      <BroadcastComposer courses={(courses ?? []).filter((c) => !old.has(c.id))} history={(history ?? []) as BroadcastRow[]} canSend={emailConfigured()} />
    </div>
  );
}
