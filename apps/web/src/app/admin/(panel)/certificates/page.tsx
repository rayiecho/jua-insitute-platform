import { PageHeader, Panel } from '@/components/admin/ui';
import { SignatureForm } from '@/components/admin/SignatureForm';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { DOCS, signatories, type DocKind } from '@/lib/portal/signatory';
import { SITE } from '@/content/site';

export const dynamic = 'force-dynamic';

/** Who signs Jua's documents: the founder on certificates, and any office staff add. */
export default async function SignaturesAdminPage() {
  await assertAdminPage();
  const people = await signatories(createAdminClient());
  const who = (k: DocKind) => [...(k === 'certificate' ? [SITE.founder.name] : []), ...people.filter((p) => p.signs.includes(k)).slice(0, k === 'certificate' ? 1 : 2).map((p) => p.name)];
  return (
    <div className="w-full max-w-4xl space-y-6">
      <PageHeader title="Signatures" description="The people who sign learners' documents: the Registrar, Academic Affairs, Administration or any other role. Add each person once with their signature and choose what they sign. Changes show on all documents, new and old." />

      <Panel title="Who signs what">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-border">
            {(Object.keys(DOCS) as DocKind[]).map((k) => (
              <tr key={k}>
                <td className="w-48 py-2 font-semibold text-ink">{DOCS[k]}</td>
                <td className="py-2 text-ink/70">{who(k).length ? who(k).join(', ') : <span className="text-amber">Nobody yet: a blank signature line shows</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-ink/50">At most two people sign each document; certificates are signed by the founder and one more.</p>
      </Panel>

      <Panel title="Founder: signs every certificate">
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

      {people.map((p) => (
        <Panel key={p.id} title={`${p.title}: ${p.name}`}>
          <SignatureForm current={p} />
        </Panel>
      ))}

      <Panel title="Add a person who signs">
        <SignatureForm />
      </Panel>
    </div>
  );
}
