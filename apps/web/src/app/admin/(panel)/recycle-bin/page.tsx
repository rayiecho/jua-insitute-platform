import { assertAdminPage, getSessionUser, staffAccess } from '@/lib/auth/guards';
import { ROLE_KEYS } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { ActionButton } from '@/components/portal/ui';

export const dynamic = 'force-dynamic';

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });

/** Recycle bin: what staff deleted. Staff see their own; the super admin sees everyone's and deletes for good. */
export default async function RecycleBinPage({ searchParams }: { searchParams: Promise<{ show?: string; area?: string }> }) {
  await assertAdminPage(ROLE_KEYS);
  const access = (await staffAccess((await getSessionUser())?.email))!;
  const sp = await searchParams;
  const restored = sp.show === 'restored';
  let q = createAdminClient().from('recycle_bin').select('id, area, label, items, deleted_by, deleted_at, restored_at, restored_by').order('deleted_at', { ascending: false }).limit(300);
  q = restored ? q.not('restored_at', 'is', null) : q.is('restored_at', null);
  if (!access.super) q = q.eq('deleted_by', access.email);
  if (sp.area) q = q.eq('area', sp.area);
  const { data, error } = await q;
  const areas = [...new Set((data ?? []).map((d) => d.area))].sort();
  const link = (o: Record<string, string>) => `/admin/recycle-bin?${new URLSearchParams({ ...(restored ? { show: 'restored' } : {}), ...(sp.area ? { area: sp.area } : {}), ...o })}`;
  const chip = (on: boolean) => `rounded-full px-4 py-1.5 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`;
  return (
    <div className="w-full max-w-5xl">
      <PageHeader
        title="Recycle bin"
        description={access.super ? 'Everything staff deleted. Restore it, or delete it for good. Only you can delete for good.' : 'What you deleted. Restore it if it was a mistake. The super admin also sees everything in the bin.'}
      />
      {error && <EmptyState title="Not set up yet" text="Run migration 0033_recycle_bin.sql in Supabase first." />}
      <div className="mb-5 flex flex-wrap gap-2">
        <a href={link({ show: '' })} className={chip(!restored)}>
          In the bin
        </a>
        <a href={link({ show: 'restored' })} className={chip(restored)}>
          Restored
        </a>
        <span className="mx-1 w-px bg-border" />
        <a href={link({ area: '' })} className={chip(!sp.area)}>
          All areas
        </a>
        {areas.map((a) => (
          <a key={a} href={link({ area: a })} className={chip(sp.area === a)}>
            {a}
          </a>
        ))}
      </div>
      {!error && !data?.length && <EmptyState title={restored ? 'Nothing restored yet' : 'The bin is empty'} text={restored ? undefined : 'Deleted items appear here.'} />}
      <ul className="space-y-3">
        {(data ?? []).map((d) => {
          const count = (d.items as { rows: unknown[] }[]).reduce((n, i) => n + i.rows.length, 0);
          return (
            <li key={d.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-white p-4">
              <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-[#8a4f12]">{d.area}</span>
              <span className="min-w-0 flex-1">
                <b className="block text-ink">{d.label}</b>
                <span className="text-sm text-ink/55">
                  {count} record{count === 1 ? '' : 's'} · deleted by {d.deleted_by} · {when(d.deleted_at)}
                  {d.restored_at ? ` · restored by ${d.restored_by} · ${when(d.restored_at)}` : ''}
                </span>
              </span>
              {!d.restored_at && <ActionButton url="/api/admin/recycle" action="restore" extra={{ id: d.id }} label="Restore" className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink" />}
              {access.super && <ActionButton url="/api/admin/recycle" action="purge" extra={{ id: d.id }} label="Delete for good" ask={`Delete "${d.label}" for good? This cannot be undone.`} className="text-sm font-semibold text-red-700" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
