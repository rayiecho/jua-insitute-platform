import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { NoProfile } from '@/components/facilitator/NoProfile';
import { facilitatorContext } from '@/lib/facilitator';
import { longDate, one } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Messages · Jua Institute', robots: { index: false } };

/** Messages: a short update to every learner in one of my programmes (it appears in their notifications). */
export default async function MessagesPage() {
  const ctx = await facilitatorContext();
  const me = ctx?.me;
  if (!ctx || !me) return <NoProfile />;
  const { data: sent } = await ctx.admin.from('facilitator_messages').select('id, title, body, sent_to, created_at, course:courses(title)').eq('facilitator_id', me.id).order('created_at', { ascending: false }).limit(30);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section className="rounded-3xl border border-border bg-white p-6">
        <h1 className="font-serif text-3xl font-semibold text-ink">Messages</h1>
        <p className="mt-1 mb-6 text-ink/60">Send a short update to every learner in one of your programmes: a reminder, the link for this week’s class, a well done. It appears in their notifications on Jua.</p>
        {ctx.courses.length ? (
          <ActionForm url="/api/facilitator" action="message" submit="Send to the programme">
            <Field label="Programme">
              <select name="course_id" className={field}>
                {ctx.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Title">
              <input name="title" required maxLength={100} className={field} placeholder="For example: Week 3 class is on Thursday" />
            </Field>
            <Field label="Message">
              <textarea name="body" required rows={5} maxLength={1200} className={field} />
            </Field>
          </ActionForm>
        ) : (
          <p className="rounded-2xl bg-card p-4 text-sm text-ink/65">Jua has not assigned you a programme yet, so there is nobody to message here.</p>
        )}
      </section>
      <aside>
        <h2 className="font-serif text-lg font-semibold text-ink">Sent</h2>
        <ul className="mt-3 space-y-2">
          {(sent ?? []).map((m) => (
            <li key={m.id} className="rounded-2xl bg-white p-4 text-sm">
              <p className="font-semibold text-ink">{m.title}</p>
              <p className="text-xs text-ink/50">
                {one(m.course as unknown as { title: string } | null)?.title} · {longDate(m.created_at)} · {m.sent_to} learners
              </p>
              <p className="mt-1 line-clamp-3 text-ink/70">{m.body}</p>
            </li>
          ))}
          {!sent?.length && <li className="text-sm text-ink/55">Nothing sent yet.</li>}
        </ul>
      </aside>
    </div>
  );
}
