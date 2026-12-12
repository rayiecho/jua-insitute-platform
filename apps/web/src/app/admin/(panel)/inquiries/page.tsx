import { UrlPager } from '@/components/admin/Pager';
import { pageOf } from '@/lib/admin/paging';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { EmptyState, PageHeader, TableShell } from '@/components/admin/ui';
import { InquiryStatus } from '@/components/admin/InquiryStatus';

export const dynamic = 'force-dynamic';

const KIND: Record<string, string> = { get_involved: 'Get involved', hub_request: 'Hub request', contact: 'Contact' };
const TOPIC: Record<string, string> = { partner: 'Partner', sponsor: 'Sponsor', volunteer: 'Volunteer', company: 'Company', other: 'Other' };

/** Every message sent through the public website's forms. */
export default async function AdminInquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('communications');

  const supabase = createAdminClient();
  const { data: rows, error } = await supabase.from('inquiries').select('*').order('created_at', { ascending: false }).limit(300);
  // New messages first, then the rest, newest first within each.
  const order: Record<string, number> = { new: 0, contacted: 1, closed: 2 };
  const data = [...(rows ?? [])].sort((a, b) => (order[a.status] ?? 0) - (order[b.status] ?? 0));
  const { items, pager } = pageOf(data, await searchParams);

  return (
    <div className="w-full max-w-6xl">
      <PageHeader title="Website messages" description="Everything sent through the website's forms: Get involved, hub requests and Contact. Set the status as you follow up." />
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          The messages table is not set up yet. Run <code>packages/supabase/migrations/0014_inquiries.sql</code> in the Supabase SQL editor.
        </p>
      ) : data.length === 0 ? (
        <EmptyState title="No messages yet" text="Messages from the website's forms will appear here." />
      ) : (
        <TableShell>
          <thead className="bg-card text-left">
            <tr>
              <th className="px-4 py-2">When</th>
              <th className="px-4 py-2">Form</th>
              <th className="px-4 py-2">From</th>
              <th className="px-4 py-2">Reach them</th>
              <th className="px-4 py-2">Message</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id} className="border-t border-border align-top">
                <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/55">{new Date(m.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi' })}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold text-ink">{KIND[m.kind] ?? m.kind}</span>
                  {m.topic && <span className="block text-xs text-tan">{TOPIC[m.topic] ?? m.topic}</span>}
                </td>
                <td className="px-4 py-3 text-ink">
                  {m.name}
                  {m.organisation && <span className="block text-xs text-ink/55">{m.organisation}</span>}
                  {(m.village || m.county || m.country) && (
                    <span className="block text-xs text-ink/55">{[m.village, m.county, m.country].filter(Boolean).join(', ')}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm">
                  {m.email && (
                    <a href={`mailto:${m.email}`} className="block text-tan hover:text-ink">
                      {m.email}
                    </a>
                  )}
                  {m.phone && (
                    <a href={`tel:${m.phone}`} className="block text-tan hover:text-ink">
                      {m.phone}
                    </a>
                  )}
                </td>
                <td className="max-w-md px-4 py-3 text-sm whitespace-pre-wrap text-ink/80">{m.message ?? '—'}</td>
                <td className="px-4 py-3">
                  <InquiryStatus id={m.id} status={m.status} />
                </td>
              </tr>
            ))}

          </tbody>
        </TableShell>
      )}
      {!error && <UrlPager {...pager} noun="messages" boxed />}
    </div>
  );
}
