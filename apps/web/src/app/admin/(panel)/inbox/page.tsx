import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { InboxList, type InboxEmail } from '@/components/admin/InboxList';

export const dynamic = 'force-dynamic';

/** Emails sent to info@juainstitute.tech. Each one also goes to the staff Gmail. */
export default async function AdminInboxPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await assertAdminPage();
  const archived = (await searchParams).view === 'archived';

  const supabase = createAdminClient();
  let query = supabase
    .from('inbox_emails')
    .select('id, from_address, from_name, reply_to, subject, body, attachments, status, created_at')
    .order('created_at', { ascending: false })
    .limit(300);
  query = archived ? query.eq('status', 'archived') : query.neq('status', 'archived');
  const { data, error } = await query;

  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${on ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}>
      {label}
    </Link>
  );

  return (
    <div className="w-full max-w-5xl">
      <PageHeader
        title="Inbox"
        description={
          <>
            Emails sent to <b className="text-ink">info@juainstitute.tech</b>. Each one also arrives in your Gmail, so you can read and reply in either place.
          </>
        }
        action={
          <div className="flex gap-1 rounded-full border border-border bg-white p-1">
            {tab('/admin/inbox', 'Inbox', !archived)}
            {tab('/admin/inbox?view=archived', 'Archived', archived)}
          </div>
        }
      />
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          The inbox table is not set up yet. Run <code>packages/supabase/migrations/0020_inbox_emails.sql</code> in the Supabase SQL editor.
        </p>
      ) : !data?.length ? (
        <EmptyState title={archived ? 'Nothing archived' : 'No emails yet'} text={archived ? undefined : 'Emails sent to info@juainstitute.tech will appear here.'} />
      ) : (
        <InboxList emails={data as InboxEmail[]} />
      )}
    </div>
  );
}
