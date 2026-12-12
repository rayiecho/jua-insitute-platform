import { EmptyState, PageHeader, Panel, TableShell } from '@/components/admin/ui';
import { ActionButton, ActionForm, Field, PhotoPicker } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { assertAdminPage } from '@/lib/auth/guards';
import { ADMIN_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';
import { createAdminClient } from '@/lib/supabase/admin';
import { fullName, one } from '@/lib/portal/core';
import { aiBooking } from '@/lib/portal/booking';
import { photoUrls } from '@/lib/portal/photos';

export const dynamic = 'force-dynamic';
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
type Who = { first_name: string; last_name: string; email: string };

/** Who learners can book, when the AI tutor is open, and every coming session. */
export default async function FacilitatorsPage() {
  await assertAdminPage('learning');
  const admin = createAdminClient();
  const [{ data: people }, { data: hours }, { data: rows }, ai, { data: teaches }, { data: courses }] = await Promise.all([
    admin.from('facilitators').select('*').order('name'),
    admin.from('facilitator_hours').select('facilitator_id'),
    admin.from('bookings').select('id, kind, topic, starts_at, status, learner:platform_users(first_name, last_name, email), facilitator:facilitators(name)').in('status', ['requested', 'approved']).gte('starts_at', new Date().toISOString()).order('starts_at').limit(200),
    aiBooking(admin),
    admin.from('facilitator_courses').select('facilitator_id, course_id'),
    admin.from('courses').select('id, title, status').neq('status', 'hidden').order('title'),
  ]);
  const photos = await photoUrls(admin, people ?? []);
  return (
    <div className="w-full max-w-5xl space-y-6">
      <SectionTabs tabs={ADMIN_LIVE_TABS} />
      <PageHeader title="Facilitators & AI tutor" description="Add the people learners can book. Each signs in with their own email, sets their hours at /facilitator, and approves each request." />
      <Panel title="Add a facilitator, mentor or coach">
        <ActionForm url="/api/admin/portal" action="add_facilitator" submit="Add">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input name="name" required maxLength={120} className={field} />
            </Field>
            <Field label="Email they will sign in with">
              <input name="email" type="email" required maxLength={200} className={field} />
            </Field>
            <Field label="Role">
              <select name="role" className={field}>
                {['Facilitator', 'Mentor', 'Coach'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Helps with">
              <input name="subjects" maxLength={200} className={field} placeholder="For example: Web Basics, English" />
            </Field>
          </div>
        </ActionForm>
      </Panel>
      <Panel title={`Team (${people?.length ?? 0})`}>
        <ul className="divide-y divide-border">
          {(people ?? []).map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-4 py-4">
              <PhotoPicker current={photos.get(f.id) ?? null} url="/api/admin/portal" action="facilitator_photo" extra={{ id: f.id }} note="Learners see this photo." />
              <span className="min-w-0 flex-1">
                <b className={f.active ? 'text-ink' : 'text-ink/40'}>{f.name}</b>{' '}
                <span className="text-sm text-ink/55">
                  · {f.role} · {f.email}
                </span>
                <span className="block text-sm text-ink/55">{f.subjects}</span>
              </span>
              <span className="text-xs text-ink/50">{(hours ?? []).some((h) => h.facilitator_id === f.id) ? 'Hours set' : 'No hours yet'}</span>
              <ActionButton url="/api/admin/portal" action="facilitator_active" extra={{ id: f.id, active: !f.active }} label={f.active ? 'Pause' : 'Turn on'} />
              <details className="basis-full rounded-2xl bg-card px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-ink">
                  Programmes they teach:{' '}
                  <span className="font-normal text-ink/60">
                    {(courses ?? []).filter((c) => (teaches ?? []).some((t) => t.facilitator_id === f.id && t.course_id === c.id)).map((c) => c.title).join(', ') || 'none yet (they see only learners who book them)'}
                  </span>
                </summary>
                <ActionForm url="/api/admin/portal" action="facilitator_courses" extra={{ id: f.id }} submit="Save programmes" keep className="mt-3 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {(courses ?? []).map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-sm has-[:checked]:border-gold has-[:checked]:bg-gold/15">
                        <input type="checkbox" name={`course_${c.id}`} defaultChecked={(teaches ?? []).some((t) => t.facilitator_id === f.id && t.course_id === c.id)} className="accent-[#C97A2B]" />
                        {c.title}
                      </label>
                    ))}
                  </div>
                </ActionForm>
              </details>
            </li>
          ))}
          {!people?.length && <li className="py-3 text-sm text-ink/55">Nobody added yet.</li>}
        </ul>
      </Panel>
      <Panel title="AI tutor hours">
        <ActionForm url="/api/admin/portal" action="ai_hours" submit="Save" keep>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold text-ink">
              <input type="checkbox" name="enabled" defaultChecked={ai.enabled} className="h-4 w-4 accent-[#E8A93C]" /> Learners can book the AI tutor
            </label>
            <Field label="From">
              <input type="time" name="from" defaultValue={hm(ai.from)} className={field} />
            </Field>
            <Field label="To">
              <input type="time" name="to" defaultValue={hm(ai.to)} className={field} />
            </Field>
          </div>
          <p className="text-xs text-ink/55">Kenya time, every day. At most three AI sessions run at the same time. Each one uses live-class minutes.</p>
        </ActionForm>
      </Panel>
      <Panel title="Coming sessions">
        {rows?.length ? (
          <TableShell>
            <thead className="text-left">
              <tr>
                {['When', 'Learner', 'With', 'Topic', 'Status'].map((h) => (
                  <th key={h} className="px-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const l = one(r.learner as unknown as Who | Who[]);
                return (
                  <tr key={r.id} className="border-t border-border">
                    <td className="whitespace-nowrap px-4 py-2">{new Date(r.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}</td>
                    <td className="px-4 py-2">{l ? fullName(l) || l.email : ''}</td>
                    <td className="px-4 py-2">{r.kind === 'ai' ? 'AI tutor' : one(r.facilitator as unknown as { name: string } | { name: string }[])?.name}</td>
                    <td className="px-4 py-2">{r.topic}</td>
                    <td className="px-4 py-2 capitalize">{r.status}</td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        ) : (
          <EmptyState title="No sessions booked" />
        )}
      </Panel>
    </div>
  );
}
