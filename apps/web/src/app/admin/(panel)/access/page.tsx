import { assertAdminPage } from '@/lib/auth/guards';
import { AccessAdmin } from '@/components/access/AccessAdmin';

export const dynamic = 'force-dynamic';

/** Access & Jua Foundation Scholarships: applications, rounds, payments, fund, referrals, funnel, settings. */
export default async function AdminAccessPage({ searchParams }: { searchParams: Promise<{ tab?: string; app?: string; status?: string; course?: string }> }) {
  await assertAdminPage(['admissions', 'finance']);
  const sp = await searchParams;
  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold text-ink">Access &amp; scholarships</h1>
      <p className="mt-1 mb-6 text-ink/65">Jua Foundation Scholarships, payments, the Scholarship Fund and referrals.</p>
      <AccessAdmin base="/admin/access" role="admin" sp={sp} />
    </div>
  );
}
