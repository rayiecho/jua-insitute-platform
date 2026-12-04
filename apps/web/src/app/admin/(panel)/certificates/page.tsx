import { PageHeader, Panel } from '@/components/admin/ui';
import { SignatureForm } from '@/components/admin/SignatureForm';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { academicSignatory } from '@/lib/portal/signatory';
import { SITE } from '@/content/site';

export const dynamic = 'force-dynamic';

/** Who signs learners' certificates. */
export default async function CertificatesAdminPage() {
  await assertAdminPage();
  const current = await academicSignatory(createAdminClient());
  return (
    <div className="w-full max-w-4xl space-y-6">
      <PageHeader title="Certificate signatures" description="Every course certificate is signed by the founder and, once added here, by Academic Affairs. Changes show on all certificates, new and old." />
      <Panel title="Signs every certificate">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-56 items-center justify-center rounded-xl bg-[#fbf7f0]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/team/signature-regan.png" alt={`Signature of ${SITE.founder.name}`} className="max-h-20 max-w-52" />
          </div>
          <div>
            <p className="font-semibold text-ink">{SITE.founder.name}</p>
            <p className="text-sm text-ink/60">{SITE.founder.role}, Jua Institute</p>
          </div>
        </div>
      </Panel>
      <Panel title="Academic Affairs">
        {!current && <p className="mb-4 rounded-xl bg-gold/15 px-4 py-2.5 text-sm text-ink">Not added yet. Certificates show only the founder&apos;s signature until a name and signature are saved here.</p>}
        <SignatureForm current={current} />
      </Panel>
    </div>
  );
}
