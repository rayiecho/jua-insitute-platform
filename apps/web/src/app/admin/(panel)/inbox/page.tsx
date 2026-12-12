import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { InboxList, type InboxEmail, type InboxThread } from '@/components/admin/InboxList';
import { emailConfigured } from '@/lib/email/send';

export const dynamic = 'force-dynamic';

/** Conversations with info@juainstitute.tech: what people sent, and what Jua replied. */
export default async function AdminInboxPage({ searchParams }: { searchParams: Promise<{ view?: string; to?: string }> }) {
  await assertAdminPage('communications');
  const sp = await searchParams;
  const archived = sp.view === 'archived';

  const supabase = createAdminClient();
  const { data, error } = await supabase.from('inbox_emails').select('*').order('created_at', { ascending: true }).limit(1500);

  // Group into conversations; a conversation is archived when everything received in it is.
  const byThread = new Map<string, InboxEmail[]>();
  for (const m of (data ?? []) as (InboxEmail & { thread_id?: string | null })[]) {
    const key = m.thread_id ?? m.id;
    byThread.set(key, [...(byThread.get(key) ?? []), { ...m, direction: m.direction ?? 'in' }]);
  }
  const threads: InboxThread[] = [...byThread.entries()]
    .map(([id, messages]) => {
      const received = messages.filter((m) => m.direction === 'in');
      const status = !received.length
        ? 'read'
        : received.some((m) => m.status === 'new')
          ? 'new'
          : received.every((m) => m.status === 'archived')
            ? 'archived'
            : received.some((m) => m.status === 'replied') && messages.at(-1)!.direction === 'out'
              ? 'replied'
              : 'read';
      return { id, messages, status, last: messages.at(-1)!.created_at };
    })
    .filter((t) => (archived ? t.status === 'archived' : t.status !== 'archived'))
    .sort((a, b) => b.last.localeCompare(a.last));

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
            Emails to and from <b className="text-ink">info@juainstitute.tech</b>. Replies you send here come from info@, and their answers come back here (and to Gmail).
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
      ) : (
        <InboxList threads={threads} canSend={emailConfigured()} prefillTo={sp.to?.slice(0, 200) ?? ''} empty={<EmptyState title={archived ? 'Nothing archived' : 'No emails yet'} text={archived ? undefined : 'Emails sent to info@juainstitute.tech will appear here.'} />} />
      )}
    </div>
  );
}
