import { ActionForm, Field, PhotoPicker } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { NoProfile } from '@/components/facilitator/NoProfile';
import { facilitatorContext } from '@/lib/facilitator';
import { photoUrls } from '@/lib/portal/photos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My profile · Jua Institute', robots: { index: false } };

/** What learners see when they book: photo, what I help with, about me, my meeting link. */
export default async function ProfilePage() {
  const ctx = await facilitatorContext();
  const me = ctx?.me;
  if (!ctx || !me) return <NoProfile />;
  const photo = (await photoUrls(ctx.admin, [me])).get(me.id) ?? null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <section className="rounded-3xl border border-border bg-white p-6">
        <h1 className="font-serif text-3xl font-semibold text-ink">My profile</h1>
        <p className="mt-1 mb-6 text-ink/60">Learners see this when they book office hours with you.</p>
        <div className="mb-6">
          <PhotoPicker current={photo} url="/api/facilitator" note="A clear, friendly photo of your face. Learners see it when they book." />
        </div>
        <ActionForm url="/api/facilitator" action="profile" submit="Save" keep>
          <Field label="What I can help with">
            <input name="subjects" maxLength={200} defaultValue={me.subjects ?? ''} className={field} />
          </Field>
          <Field label="About me">
            <textarea name="bio" rows={4} maxLength={600} defaultValue={me.bio ?? ''} className={field} />
          </Field>
          <Field label="My Google Meet link (optional)" hint="Another way to meet, next to the Jua room. Learners see it only after you approve.">
            <input name="meeting_link" type="url" maxLength={300} defaultValue={me.meeting_link ?? ''} className={field} placeholder="https://meet.google.com/…" />
          </Field>
        </ActionForm>
      </section>
      <aside className="space-y-4">
        <div className="rounded-3xl bg-ink p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{me.role}</p>
          <p className="mt-1 font-semibold">{me.name}</p>
          <p className="text-sm text-white/60">{me.email}</p>
        </div>
        <div className="rounded-3xl border border-border bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Programmes I teach</p>
          <ul className="mt-2 space-y-1 text-sm text-ink">
            {ctx.courses.map((c) => (
              <li key={c.id}>{c.title}</li>
            ))}
            {!ctx.courses.length && <li className="text-ink/55">None yet. Jua assigns them; until then you see only learners who book you.</li>}
          </ul>
        </div>
      </aside>
    </div>
  );
}
