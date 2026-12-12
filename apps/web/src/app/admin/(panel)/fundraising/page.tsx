import Link from 'next/link';
import { assertAdminPage } from '@/lib/auth/guards';
import { PageHeader } from '@/components/admin/ui';
import { FundraisingForm } from '@/components/admin/FundraisingForm';
import { getFundraising } from '@/lib/fundraising';
import { kes } from '@/content/support';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Headquarters fund · Jua admin' };

export default async function FundraisingAdminPage() {
  await assertAdminPage('finance');
  const f = await getFundraising();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Headquarters fund"
        description={
          <>
            The progress bar at the top of{' '}
            <Link href="/support" className="font-semibold text-amber underline" target="_blank">
              /support
            </Link>
            . Update it whenever contributions come in. Until something is raised, the page shows only the goal.
          </>
        }
      />
      <div className="max-w-xl rounded-2xl border border-border bg-white p-6">
        <p className="text-sm text-ink/60">On the page now</p>
        <p className="mt-1 font-serif text-xl font-semibold text-ink">
          {f.raised > 0 ? `${kes(f.raised)} raised of ${kes(f.goal)}` : `Goal ${kes(f.goal)} (nothing raised yet)`}
          {f.contributors > 0 ? ` · ${f.contributors} contributors` : ''}
        </p>
        {f.updatedAt && <p className="mt-1 text-xs text-ink/50">Last updated {new Date(f.updatedAt).toLocaleString('en-GB')}</p>}
        <div className="mt-6">
          <FundraisingForm raised={f.raised} contributors={f.contributors} goal={f.goal} />
        </div>
      </div>
    </div>
  );
}
