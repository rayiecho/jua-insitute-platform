import { assertAdminPage } from '@/lib/auth/guards';
import { ADMIN_EMAILS, isAdminEmail } from '@/lib/auth/admin-email';
import { createAdminClient } from '@/lib/supabase/admin';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { ActionButton, ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { ROLES, ROLE_KEYS, isRole } from '@/lib/auth/roles';

export const dynamic = 'force-dynamic';

function RoleBoxes({ on = [] }: { on?: string[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {ROLE_KEYS.map((r) => (
        <label key={r} className="flex cursor-pointer gap-3 rounded-2xl border border-border bg-white p-3 has-[:checked]:border-gold has-[:checked]:bg-gold/10">
          <input type="checkbox" name={`role_${r}`} defaultChecked={on.includes(r)} className="mt-1 h-4 w-4 accent-[#C97A2B]" />
          <span>
            <span className="block text-sm font-semibold text-ink">{ROLES[r].label}</span>
            <span className="block text-xs text-ink/60">{ROLES[r].about}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

/** Staff & roles: who can open which part of the staff area. Super admin only. */
export default async function StaffPage() {
  await assertAdminPage();
  const db = createAdminClient();
  const [{ data, error }, { data: facs }] = await Promise.all([
    db.from('staff_members').select('email, name, roles, active, created_at').order('created_at'),
    db.from('facilitators').select('email, name, active, created_at'),
  ]);
  // One list: staff roles, plus Facilitator for everyone with an active facilitator profile.
  const people = new Map<string, { email: string; name: string | null; roles: string[]; active: boolean }>();
  for (const m of data ?? []) people.set(m.email, { email: m.email, name: m.name, roles: m.active ? ((m.roles ?? []) as string[]).filter((r) => r !== 'facilitator') : [], active: m.active });
  for (const f of facs ?? []) {
    if (!f.active) continue;
    const p = people.get(f.email) ?? { email: f.email, name: f.name, roles: [], active: true };
    people.set(f.email, { ...p, name: p.name ?? f.name, roles: [...p.roles, 'facilitator'], active: true });
  }
  const all = [...people.values()].filter((p) => !isAdminEmail(p.email));
  const active = all.filter((s) => s.active && s.roles.length);
  const past = all.filter((s) => !s.active || !s.roles.length);
  return (
    <div className="w-full max-w-4xl">
      <PageHeader title="Staff & roles" description="Everyone signs in at admins.juainstitute.tech and sees only what their roles open. Give each person only the roles their work needs." />
      {error && <EmptyState title="Not set up yet" text="Run migration 0032_staff_roles_and_facilitators.sql in Supabase first." />}

      <div className="mb-6 flex items-center gap-4 rounded-2xl bg-ink p-4 text-white">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold font-bold text-ink">★</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{ADMIN_EMAILS.join(' · ')}</p>
          <p className="text-sm text-white/65">Super admin: every part of the staff area, plus staff, roles and signatures.</p>
        </div>
      </div>

      <div className="space-y-4">
        {active.map((s) => (
          <details key={s.email} className="rounded-2xl border border-border bg-white p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{s.name || s.email}</span>
              {s.name && <span className="text-sm text-ink/55">{s.email}</span>}
              <span className="ml-auto flex flex-wrap gap-1">
                {((s.roles ?? []) as string[]).filter(isRole).map((r) => (
                  <span key={r} className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-[#8a4f12]">
                    {ROLES[r].label}
                  </span>
                ))}
              </span>
            </summary>
            <div className="mt-4 space-y-3">
              <ActionForm url="/api/admin/staff" action="save" extra={{ email: s.email }} submit="Save roles" keep>
                <Field label="Name">
                  <input name="name" defaultValue={s.name ?? ''} maxLength={120} className={field} />
                </Field>
                <RoleBoxes on={s.roles ?? []} />
              </ActionForm>
              <ActionButton url="/api/admin/staff" action="remove" extra={{ email: s.email }} label="Remove all access" ask={`Remove ${s.email} from the staff area?`} className="text-sm font-semibold text-red-700" />
            </div>
          </details>
        ))}
        {!error && !active.length && <p className="text-sm text-ink/60">No other staff yet.</p>}
      </div>

      <section className="mt-8 rounded-3xl border border-border bg-card p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">Add a staff member</h2>
        <p className="mt-1 text-sm text-ink/60">They sign in at admins.juainstitute.tech with this email. We email them which roles they have.</p>
        <div className="mt-4">
          <ActionForm url="/api/admin/staff" action="save" submit="Add staff member">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Email">
                <input name="email" type="email" required maxLength={200} className={field} />
              </Field>
              <Field label="Name">
                <input name="name" maxLength={120} className={field} />
              </Field>
            </div>
            <RoleBoxes />
          </ActionForm>
        </div>
      </section>

      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-lg font-semibold text-ink">Past staff</h2>
          <p className="mt-1 text-sm text-ink/60">No access. Add them again above to give access back.</p>
          <ul className="mt-2 text-sm text-ink/60">
            {past.map((s) => (
              <li key={s.email}>{s.name ? `${s.name} · ` : ''}{s.email}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
