import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { Icon, PageHero, SectionTitle } from '@/components/site/blocks';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { HIRING, ROLES, hiringOpen } from '@/content/roles';

export const metadata = {
  title: 'Join the team: facilitators, mentors, coaches and social media',
  description: 'Apply to be a volunteer or stipend facilitator, mentor, coach or social media manager at Jua Institute, online or at a hub. Applications are always open.',
  alternates: { canonical: '/volunteer' },
};

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <PageHero eyebrow="Join the team" title="Help a learner grow." intro="Applications are always open. There is no closing date: we read each application as it comes, and write back to you." />
        {hiringOpen() && (
          <a href="/careers" className="block bg-gold px-4 py-3 text-center font-semibold text-ink hover:bg-amber hover:text-white">
            We are also hiring: Digital Marketing Lead, Curriculum &amp; Quality Lead, Hub Coordinator and Facilitator. Apply by {HIRING.closesLabel} →
          </a>
        )}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((r, i) => (
              <Reveal key={r.key} delay={i * 60}>
                <article className="flex h-full flex-col rounded-3xl border border-border bg-white p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-amber">
                    <Icon name={r.icon} />
                  </span>
                  <h2 className="mt-4 font-serif text-xl font-semibold text-ink">{r.title}</h2>
                  <p className="text-sm text-tan">
                    {r.kind} · {r.place}
                  </p>
                  <p className="mt-3 leading-relaxed text-ink/75">{r.text}</p>
                  <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm text-ink/65">
                    {r.needs.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                  <a href={`/volunteer?role=${r.key}#form`} className="mt-5 font-semibold text-tan hover:text-ink">
                    Apply for this →
                  </a>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
        <section id="form" className="scroll-mt-20 border-t border-border bg-card">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:px-8">
            <SectionTitle eyebrow="Apply" title="Tell us about yourself" intro="It takes about five minutes. Your details are read only by Jua staff, to review your application." />
            <div className="rounded-3xl border border-border bg-white p-6 sm:p-8">
              <ActionForm key={role ?? ''} url="/api/apply" action="apply" submit="Send my application">
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="I want to be a">
                    <select name="role" required defaultValue={ROLES.some((r) => r.key === role) ? role : ''} className={field}>
                      <option value="" disabled>
                        Choose one
                      </option>
                      {ROLES.map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="I can help">
                    <select name="mode" className={field}>
                      <option value="either">Online or in person</option>
                      <option value="online">Online only</option>
                      <option value="physical">In person only</option>
                    </select>
                  </Field>
                  <Field label="Full name">
                    <input name="name" required maxLength={120} className={field} />
                  </Field>
                  <Field label="Email">
                    <input name="email" type="email" required maxLength={200} className={field} />
                  </Field>
                  <Field label="Phone or WhatsApp">
                    <input name="phone" maxLength={40} className={field} />
                  </Field>
                  <Field label="Town and country">
                    <input name="location" maxLength={120} className={field} />
                  </Field>
                </div>
                <Field label="Your experience">
                  <textarea name="experience" required rows={4} maxLength={2000} className={field} />
                </Field>
                <Field label="Why do you want to join Jua?">
                  <textarea name="motivation" required rows={4} maxLength={2000} className={field} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="When are you free?">
                    <input name="availability" maxLength={300} className={field} placeholder="For example: weekday evenings" />
                  </Field>
                  <Field label="Link to your CV, LinkedIn or work (optional)">
                    <input name="link" type="url" maxLength={300} className={field} />
                  </Field>
                </div>
              </ActionForm>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
