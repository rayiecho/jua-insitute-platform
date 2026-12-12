import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { roleTitle } from '@/content/roles';
import { pageOf } from '@/lib/admin/paging';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { longDate } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
const STATUSES = ['new', 'reviewing', 'interview', 'accepted', 'declined'];

/** People who applied to join the team, reviewed as they come. */
export default async function TeamPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('admissions');
  const sp = await searchParams;
  const show = sp.show ?? 'all';
  const { data, error } = await createAdminClient().from('staff_applications').select('*').order('created_at', { ascending: false }).limit(1000);
  const all = data ?? [];
  const { items, pager } = pageOf(show === 'all' ? all : all.filter((a) => a.status === show), sp, '', 10);
  return (
    <div className="w-full max-w-5xl">
      <PageHeader title="Team applications" description="From the Join the team page. When you accept a facilitator, mentor or coach, add them in Facilitators so that learners can book them." />
      {error && <p className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">The student portal tables are not set up yet. Run 0022_student_portal.sql in the Supabase SQL editor.</p>}
      <div className="mb-5 flex flex-wrap gap-2">
        {['all', ...STATUSES].map((s) => (
          <Link key={s} href={s === 'all' ? '/admin/team' : `/admin/team?show=${s}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize ${show === s ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {s} <span className="opacity-60">{s === 'all' ? all.length : all.filter((a) => a.status === s).length}</span>
          </Link>
        ))}
      </div>
      <div className="space-y-4">
        {items.map((a) => (
          <Panel key={a.id} title={`${a.name}: ${roleTitle(a.role)}`} action={<span className="text-xs text-ink/50">{longDate(a.created_at)}</span>}>
            <p className="text-sm text-ink/70">
              <a href={`mailto:${a.email}`} className="text-tan">
                {a.email}
              </a>
              {[a.phone, a.location, a.mode === 'either' ? 'online or in person' : a.mode === 'physical' ? 'in person' : 'online', a.availability]
                .filter(Boolean)
                .map((x) => ` · ${x}`)
                .join('')}
            </p>
            {a.link && (
              <a href={a.link} target="_blank" rel="noreferrer nofollow" className="text-sm font-semibold text-tan">
                CV or work link ↗
              </a>
            )}
            <p className="mt-3 whitespace-pre-line text-ink/85">
              <b>Experience: </b>
              {a.experience}
            </p>
            <p className="mt-2 whitespace-pre-line text-ink/85">
              <b>Why Jua: </b>
              {a.motivation}
            </p>
            <div className="mt-4 border-t border-border pt-4">
              <ActionForm url="/api/admin/portal" action="application" extra={{ id: a.id }} submit="Save" keep className="grid gap-3 sm:grid-cols-[180px_1fr_auto]">
                <select name="status" defaultValue={a.status} aria-label="Status" className={`${field} capitalize`}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <input name="note" aria-label="Staff note" placeholder="Staff note (the applicant does not see it)" defaultValue={a.note ?? ''} className={field} />
              </ActionForm>
            </div>
          </Panel>
        ))}
        {!items.length && !error && <EmptyState title="No applications here" text="They arrive from juainstitute.tech/volunteer." />}
      </div>
      <UrlPager {...pager} noun="applications" boxed />
    </div>
  );
}
