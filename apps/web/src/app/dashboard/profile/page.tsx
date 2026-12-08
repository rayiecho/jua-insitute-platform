import { ActionButton, ActionForm, Field, PhotoPicker } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { courseRecords, portalLearner, profileOf, studentNo } from '@/lib/portal/core';
import { T } from '@/content/access-text';
import { BADGE, hasVoiceBadge } from '@/lib/voice';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const { admin, learner } = await portalLearner('/dashboard/profile');
  const [profile, records, founding, voice] = await Promise.all([
    profileOf(admin, learner.id),
    courseRecords(admin, learner.id),
    admin.from('scholarship_applications').select('id', { count: 'exact', head: true }).eq('user_id', learner.id).eq('status', 'accepted').eq('tier_awarded', 'full'),
    hasVoiceBadge(admin, learner.id),
  ]);
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">My profile</h1>
      {((founding.count ?? 0) > 0 || voice) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {(founding.count ?? 0) > 0 && <p className="inline-flex rounded-full bg-gold px-3 py-1 text-sm font-bold text-ink">★ {T.foundingScholar}</p>}
          {voice && (
            <a href="/dashboard/voice" className="inline-flex rounded-full border border-amber/50 bg-white px-3 py-1 text-sm font-bold text-ink">
              🎙 {BADGE}
            </a>
          )}
        </div>
      )}
      <p className="mt-1 break-words text-ink/60">
        {learner.email}
        {profile ? ` · ${studentNo(profile)}` : ''}
      </p>
      <section className="mt-8 rounded-3xl border border-border bg-white p-6">
        <PhotoPicker current={profile?.photo ?? null} />
        <div className="mt-6">
          <ActionForm url="/api/portal" action="profile" submit="Save" keep>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name">
                <input name="first_name" required maxLength={60} defaultValue={learner.first_name === 'there' ? '' : learner.first_name} className={field} />
              </Field>
              <Field label="Last name" hint="Your full name is written on certificates and letters.">
                <input name="last_name" required maxLength={60} defaultValue={learner.last_name} className={field} />
              </Field>
              <Field label="Phone">
                <input name="phone" maxLength={40} defaultValue={profile?.phone ?? ''} className={field} />
              </Field>
              <Field label="Village or town, and country">
                <input name="location" maxLength={120} defaultValue={profile?.location ?? ''} className={field} />
              </Field>
            </div>
            <Field label="About me">
              <textarea name="bio" rows={3} maxLength={600} defaultValue={profile?.bio ?? ''} className={field} />
            </Field>
          </ActionForm>
        </div>
      </section>
      <section id="withdraw" className="mt-8 scroll-mt-24 rounded-3xl border border-border bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">Withdraw from a course</h2>
        <p className="mt-1 text-sm text-ink/60">You can leave a course at any time. Your work is kept, so if you join again you carry on from the same place.</p>
        <ul className="mt-4 divide-y divide-border">
          {records.map((r) => (
            <li key={r.courseId} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1 text-ink">
                {r.title} <span className="text-sm text-ink/50">· {r.pct}%</span>
              </span>
              <ActionButton url="/api/portal" action="withdraw" extra={{ course_id: r.courseId }} label="Withdraw" ask={`Leave ${r.title}? You can join again later.`} className="rounded-full border border-amber/50 px-4 py-2 text-sm font-semibold text-amber hover:bg-amber/10" />
            </li>
          ))}
          {!records.length && <li className="py-3 text-sm text-ink/55">You are not in a course.</li>}
        </ul>
      </section>
    </div>
  );
}
