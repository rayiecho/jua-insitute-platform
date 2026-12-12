import Link from 'next/link';
import { PageHeader, Panel } from '@/components/admin/ui';
import { ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { programmeSettings } from '@/lib/programme';
import { COHORT, SCREEN, TIERS, guidanceLink } from '@/content/programme';

export const dynamic = 'force-dynamic';

const Num = ({ name, value, label }: { name: string; value: number; label: string }) => (
  <label className="flex items-center justify-between gap-3 text-sm text-ink/80">
    <span>{label}</span>
    <input name={name} type="number" min={0} defaultValue={value} className={`${field} w-20 py-1.5 text-center`} />
  </label>
);

/** Screening points, thresholds and places for the Jua Programme. Applicants never see the points. */
export default async function ProgrammeSettingsPage() {
  await assertAdminPage('admissions');
  const cfg = await programmeSettings(createAdminClient());
  return (
    <div className="w-full max-w-4xl">
      <Link href="/admin/programme" className="text-sm font-semibold text-tan hover:text-ink">
        ← Programme applications
      </Link>
      <PageHeader title="Points & settings" description="The screening points and thresholds suggest an option; they never decide an award. Changes apply to new applications." />
      <ActionForm url="/api/admin/programme" action="settings" submit="Save settings" keep className="space-y-6">
        <Panel title={`${COHORT.name} applications guidance group (cohort_guidance_group_link)`}>
          <input name="guidance_link" type="url" defaultValue={guidanceLink(cfg)} placeholder="https://chat.whatsapp.com/…" aria-label="WhatsApp group link" className={field} />
          <p className="mt-2 text-xs text-ink/55">Shown in step 2 of the application (applicants must tick that they joined), and in the “application received” email. Leave empty to skip the step until the group is ready.</p>
        </Panel>
        <div className="grid gap-4 md:grid-cols-2">
          {SCREEN.map((q, i) => (
            <Panel key={q.key} title={`Q${i + 1}. ${q.q}`}>
              <div className="space-y-2">
                {q.a.map((a) => (
                  <Num key={a.v} name={`${q.key}.${a.v}`} value={cfg.points[q.key][a.v]} label={a.l} />
                ))}
              </div>
            </Panel>
          ))}
        </div>
        <Panel title="Suggested option rules">
          <div className="space-y-2">
            <Num name="full80_min" value={cfg.full80_min} label="Full or 80%: total at least (and Q2 = Nothing at the moment)" />
            <Num name="p80_min" value={cfg.p80_min} label="80%: total at least (or the Full-or-80% total when Q2 is not Nothing)" />
            <Num name="p50_min" value={cfg.p50_min} label="50%: total at least (below this, or Q2 = the full US$50: self-sponsored)" />
          </div>
          <p className="mt-3 text-xs text-ink/55">Consistency flags (marked for review, never rejected): laptop with reliable internet, employed with regular income, or financially stable, together with “Nothing at the moment”.</p>
        </Panel>
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Places per cohort">
            <div className="space-y-2">
              {TIERS.map((t) => (
                <Num key={t.key} name={`places.${t.key}`} value={cfg.places[t.key]} label={t.name} />
              ))}
            </div>
          </Panel>
          <Panel title="Admission">
            <div className="space-y-2">
              <Num name="age_min" value={cfg.age_min} label="Youngest age (on the start date)" />
              <Num name="age_max" value={cfg.age_max} label="Oldest age (on the start date)" />
              <Num name="accept_days" value={cfg.accept_days} label="Days to accept an offer" />
              <Num name="grace_days" value={cfg.grace_days} label="Grace days after a payment is due" />
            </div>
          </Panel>
        </div>
      </ActionForm>
    </div>
  );
}
