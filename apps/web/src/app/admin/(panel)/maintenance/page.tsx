import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { PageHeader } from '@/components/admin/ui';
import { ActionButton, ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { kenyaTime, maintenanceWindows, windowLabel } from '@/lib/maintenance';
import { cohortGroups, classEvents } from '@/lib/groups';

export const dynamic = 'force-dynamic';

/** Planned maintenance by our providers: warn learners in time, and see which classes and office hours clash. */
export default async function MaintenancePage() {
  await assertAdminPage('learning');
  const admin = createAdminClient();
  const [windows, { groups }, { data: courses }] = await Promise.all([maintenanceWindows(admin), cohortGroups(admin), admin.from('courses').select('id, title')]);
  const title = new Map((courses ?? []).map((c) => [c.id, c.title as string]));
  const events = classEvents(groups);
  const now = Date.now();
  return (
    <div className="w-full max-w-4xl space-y-6">
      <PageHeader
        title="Maintenance windows"
        description="When a provider announces maintenance (for example Supabase, on its dashboard or status page), add it here. Learners see a calm notice from 36 hours before, the timetable shows clashing classes, and you can tell every learner in one click."
      />
      <section className="rounded-3xl border border-border bg-card p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">Add a window</h2>
        <ActionForm url="/api/admin/maintenance" action="add" submit="Add window" className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Day">
              <input type="date" name="day" required className={field} />
            </Field>
            <Field label="From (Kenya time)">
              <input type="time" name="from" required className={field} />
            </Field>
            <Field label="To (Kenya time)">
              <input type="time" name="to" required className={field} />
            </Field>
          </div>
          <Field label="Note for learners (optional)">
            <input name="note" maxLength={300} placeholder="For example: sign-in may not work for a few minutes." className={field} />
          </Field>
        </ActionForm>
      </section>
      <section className="space-y-3">
        {windows.map((w) => {
          const s = Date.parse(w.start), e = Date.parse(w.end);
          const clash = events.filter((c) => c.at < e && c.end > s);
          const past = e < now;
          return (
            <div key={w.id} className={`rounded-2xl border p-5 ${past ? 'border-border bg-white/60 opacity-70' : 'border-border bg-white'}`}>
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 font-semibold text-ink">{windowLabel(w)}</p>
                {w.announced && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Learners told</span>}
                {!past && <ActionButton url="/api/admin/maintenance" action="announce" extra={{ id: w.id }} label={w.announced ? 'Tell learners again' : 'Tell learners now'} ask="Send every learner a notification and pop-up about this window?" className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white" />}
                <ActionButton url="/api/admin/maintenance" action="remove" extra={{ id: w.id }} label="Remove" className="text-sm font-semibold text-red-700" />
              </div>
              {w.note && <p className="mt-1 text-sm text-ink/65">{w.note}</p>}
              {clash.length ? (
                <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
                  <b>
                    {clash.length} class{clash.length === 1 ? '' : 'es'} during this window:
                  </b>{' '}
                  {clash.map((c) => `${title.get(c.courseId) ?? ''} group ${c.letter} (${c.kind === 'ai' ? 'AI tutor' : 'facilitator'}, ${kenyaTime(new Date(c.at).toISOString(), { hour: '2-digit', minute: '2-digit' })})`).join('; ')}. The AI tutor class and sign-in may not work then: consider moving it in Timetable &amp; groups, or telling the group.
                </div>
              ) : (
                <p className="mt-2 text-sm text-emerald-700">No cohort classes during this window.</p>
              )}
            </div>
          );
        })}
        {!windows.length && <p className="text-sm text-ink/60">No windows planned.</p>}
      </section>
    </div>
  );
}
