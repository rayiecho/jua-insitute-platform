import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { ButtonLink, Icon } from '@/components/site/blocks';
import { LogoMark } from '@/components/brand/Logo';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { ENGAGEMENTS, FACILITATOR_PROGRAMMES, HIRING, hiringOpen } from '@/content/roles';
import { CONFIRM, SITE } from '@/content/site';
import { PHASE1_GOAL, WHATSAPP_GROUP } from '@/content/support';
import { createAdminClient } from '@/lib/supabase/admin';
import { orderCourses } from '@/content/courses';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Careers at Jua Institute: we are hiring',
  description: `Jua Institute is hiring a Digital Marketing Lead, a Curriculum & Quality Lead, a Hub Coordinator and a Facilitator. Part-time, online and at our Ogwedhi hub. Apply by ${HIRING.closesLabel}.`,
  alternates: { canonical: '/careers' },
};

const EMAIL = 'info@juainstitute.tech';
const USD = Math.round(PHASE1_GOAL / 129 / 10_000) * 10_000; // about KSh 129 = US$1, rounded

export default async function CareersPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const open = hiringOpen();
  const { data: courses } = await createAdminClient().from('courses').select('slug, title').eq('status', 'live');
  const programs = orderCourses(courses ?? []);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <svg viewBox="0 0 400 400" className="pointer-events-none absolute -right-28 -top-28 h-[34rem] w-[34rem] opacity-[0.14]" aria-hidden>
            {Array.from({ length: 16 }, (_, i) => {
              const a = (i * Math.PI) / 8;
              return <line key={i} x1={200 + 95 * Math.cos(a)} y1={200 + 95 * Math.sin(a)} x2={200 + 195 * Math.cos(a)} y2={200 + 195 * Math.sin(a)} stroke="#E8A93C" strokeWidth="10" strokeLinecap="round" />;
            })}
            <circle cx="200" cy="200" r="78" fill="#E8A93C" />
          </svg>
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${open ? 'bg-gold text-ink' : 'bg-white/10 text-white/80'}`}>
              {open ? <span className="h-2 w-2 animate-pulse rounded-full bg-ink" /> : null}
              {open ? `We are hiring · Apply by ${HIRING.closesLabel}` : `Applications closed on ${HIRING.closesLabel}`}
            </span>
            <h1 className="mt-6 max-w-3xl font-serif text-4xl font-semibold leading-[1.1] sm:text-6xl">Help us take learning from the village to every phone.</h1>
            <p className="mt-6 max-w-2xl text-lg text-white/75 sm:text-xl">
              Jua Institute is growing from village learning hubs into online learning. We are looking for three people to help us reach more learners, keep our lessons excellent and run our hub.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="#roles">
                See the roles <Icon name="arrow" className="h-4 w-4" />
              </ButtonLink>
              {open && (
                <ButtonLink href="#apply" tone="outline-light">
                  Apply now
                </ButtonLink>
              )}
            </div>
          </div>
        </section>

        {/* Who we are */}
        <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Who we are</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">Learning that reaches every village.</h2>
            <div className="mt-5 space-y-4 text-lg leading-relaxed text-ink/75">
              <p>
                Jua (&ldquo;sun&rdquo; in Swahili) began with one learning hub in {SITE.hub.name} village, in Muhoroni, Kisumu County, Kenya. Young people there had no computer at home and could not
                afford internet bundles, and the nearest digital hubs were in town.
              </p>
              <p>
                At the hub, {SITE.hub.computers} computers and an AI tutor that speaks with learners help {SITE.hub.learnersPerDay} people a day learn practical digital skills in short sessions:
                using a computer, working with Google tools, building websites, using AI well, and staying safe with phones and money.
              </p>
              <p>Every course ends with a project, a final test and a certificate that anyone can check.</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="h-full rounded-[2rem] border border-gold/60 bg-white p-8 sm:p-10">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Why we are hiring now</p>
              <h3 className="mt-3 font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl">From physical hubs to online learning.</h3>
              <p className="mt-4 leading-relaxed text-ink/75">
                A hub can only seat so many people. So we have built Jua online: the same courses, AI tutor, live classes and certificates, open to anyone with a phone. Learners can even write code on
                their phones in Jua Code studio.
              </p>
              <p className="mt-4 leading-relaxed text-ink/75">Now we need people to tell more learners about it, keep every lesson right, and keep our home hub running well.</p>
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {programs.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/programs/${c.slug}`} className="flex items-center gap-2 rounded-xl bg-card px-3 py-2 text-sm font-semibold text-ink hover:bg-gold/20">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-gold" />
                      {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </section>

        {/* Roles */}
        <section id="roles" className="scroll-mt-20 bg-card">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Open roles</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">Four ways to join us</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {HIRING.roles.map((r, i) => (
                <Reveal key={r.key} delay={i * 80}>
                  <article className="flex h-full flex-col rounded-[2rem] border border-border bg-white p-7 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-gold">
                        <Icon name={r.icon} />
                      </span>
                      <span className="font-mono text-sm text-ink/40">0{i + 1}</span>
                    </div>
                    <h3 className="mt-5 font-serif text-2xl font-semibold leading-tight text-ink">{r.title}</h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {r.tags.map((t) => (
                        <span key={t} className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-semibold text-ink">
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="mt-4 font-semibold text-ink">{r.intro}</p>
                    <ul className="mt-3 flex-1 space-y-2 text-[0.95rem] leading-relaxed text-ink/75">
                      {r.does.map((d) => (
                        <li key={d} className="flex gap-2.5">
                          <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-amber" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 rounded-2xl bg-card px-4 py-3 text-sm font-semibold text-ink">👉 {r.you}</p>
                    {r.note && <p className="mt-2 text-xs text-ink/55">{r.note}</p>}
                    {open && (
                      <a href={`/careers?role=${r.key}#apply`} className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-ink/85">
                        Apply for this role <Icon name="arrow" className="h-4 w-4" />
                      </a>
                    )}
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">How hiring works</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">We interview as applications arrive, so apply early.</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-4">
            {[
              ['Apply here', `Fill in the short form below by ${HIRING.closesLabel}. It takes about five minutes.`],
              ['Shortlist', `If you are shortlisted, we email you from ${EMAIL} and ask for your CV.`],
              ['Interview', 'Online, or in person in Kisumu at our Ogwedhi hub, or in Kigali (we share the venue when you are selected). We choose with you, depending on where you are.'],
              ['Welcome', 'We agree your hours and terms with you, and you start with an introduction to Jua.'],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-3xl border border-border bg-white p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold font-serif text-lg font-semibold text-ink">{i + 1}</span>
                <p className="mt-4 font-semibold text-ink">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/70">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-ink/60">
            Only emails from <b className="text-ink">{EMAIL}</b> come from us. We never ask for money to apply or to be hired.
          </p>
        </section>

        {/* Apply */}
        {/* Facilitators: what each programme needs */}
        <section id="facilitators" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-20 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-semibold text-ink">Facilitators: show us you have done it</h2>
          <p className="mt-2 max-w-3xl text-ink/75">Choose the programmes you can coach. For each one, send proof that you have done the skill, and a 3-minute teaching demo (video or voice note) explaining the point below in your own words.</p>
          <div className="mt-6 overflow-x-auto rounded-[2rem] border border-border bg-white">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="bg-card text-xs uppercase tracking-wider text-ink/55">
                <tr>
                  <th className="px-5 py-3 font-semibold">Programme</th>
                  <th className="px-5 py-3 font-semibold">You must have</th>
                  <th className="px-5 py-3 font-semibold">Proof to send</th>
                  <th className="px-5 py-3 font-semibold">Teaching demo (3 minutes)</th>
                </tr>
              </thead>
              <tbody>
                {FACILITATOR_PROGRAMMES.map((p) => (
                  <tr key={p.key} className="border-t border-border align-top">
                    <th scope="row" className="px-5 py-3 font-semibold text-ink">{p.programme}</th>
                    <td className="px-5 py-3 text-ink/80">{p.mustHave}</td>
                    <td className="px-5 py-3 text-ink/80">{p.proof}</td>
                    <td className="px-5 py-3 text-ink/80">{p.demo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="apply" className="scroll-mt-20 border-t border-border bg-card">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:px-8">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Apply</p>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">Tell us about yourself</h2>
              <p className="mt-4 text-lg text-ink/70">Only Jua staff read your application. You do not need to send a CV now: we ask for it if you are shortlisted.</p>
              <p className="mt-6 rounded-2xl bg-white p-5 text-ink/75">
                Questions? Write to{' '}
                <a href={`mailto:${EMAIL}`} className="font-semibold text-tan underline">
                  {EMAIL}
                </a>
                .
              </p>
            </div>
            <div className="rounded-[2rem] border border-border bg-white p-6 sm:p-8">
              {open ? (
                <ActionForm key={role ?? ''} url="/api/apply" action="apply" submit="Send my application">
                  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Role">
                      <select name="role" required defaultValue={HIRING.roles.some((r) => r.key === role) ? role : ''} className={field}>
                        <option value="" disabled>
                          Choose a role
                        </option>
                        {HIRING.roles.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.title}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="I am applying as">
                      <select name="engagement" required defaultValue="" className={field}>
                        <option value="" disabled>
                          Paid, volunteer or internship
                        </option>
                        {ENGAGEMENTS.map((e) => (
                          <option key={e.v} value={e.v}>
                            {e.l}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="I can work">
                      <select name="mode" className={field}>
                        <option value="online">Online</option>
                        <option value="physical">In person</option>
                        <option value="either">Online or in person</option>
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
                      <input name="location" maxLength={120} className={field} placeholder="For example: Kisumu, Kenya" />
                    </Field>
                    <Field label="Interview, if shortlisted">
                      <select name="interview" className={field}>
                        <option value="Online">Online</option>
                        <option value="Kisumu, Ogwedhi hub">In person in Kisumu (Ogwedhi hub)</option>
                        <option value="Kigali">In person in Kigali</option>
                      </select>
                    </Field>
                    <Field label="When are you free?">
                      <input name="availability" maxLength={240} className={field} placeholder="For example: 15 hours a week, evenings" />
                    </Field>
                  </div>
                  <Field label="Your experience">
                    <textarea name="experience" required rows={4} maxLength={2000} className={field} placeholder="Work, teaching, studies or projects that fit this role." />
                  </Field>
                  <Field label="Why do you want to join Jua?">
                    <textarea name="motivation" required rows={4} maxLength={2000} className={field} />
                  </Field>
                  <Field label="LinkedIn, portfolio or social media page (optional)">
                    <input name="link" type="url" maxLength={300} className={field} placeholder="https://" />
                  </Field>
                  <fieldset className="rounded-2xl border-2 border-gold/50 bg-gold/5 p-4">
                    <legend className="px-2 text-sm font-semibold text-ink">Only if you are applying as a Facilitator</legend>
                    <p className="text-sm text-ink/70">A facilitator must show they have done the skill, not just read about it. See what each programme needs in the table above.</p>
                    <p className="mt-3 text-sm font-semibold text-ink">The programmes you can coach</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {FACILITATOR_PROGRAMMES.map((p) => (
                        <label key={p.key} className="flex items-center gap-2 text-sm text-ink/80">
                          <input type="checkbox" name={`coach.${p.key}`} className="accent-amber" /> {p.programme}
                        </label>
                      ))}
                    </div>
                    <div className="mt-4">
                      <Field label="Your proof, for each programme you chose">
                        <textarea name="proof" rows={4} maxLength={3000} className={field} placeholder="What you did, for whom, and a real link or number. For example: I sell shoes on Instagram, 1,200 followers, about 15 sales a month: https://…" />
                      </Field>
                    </div>
                    <div className="mt-3">
                      <Field label="Link to your 3-minute teaching demo (video or voice note)">
                        <input name="demo" type="url" maxLength={300} className={field} placeholder="https:// (Google Drive, YouTube or similar, open to anyone with the link)" />
                      </Field>
                    </div>
                    <p className="mt-2 text-xs text-ink/60">In the demo, teach the point shown for your programme in the table, in your own words and your own voice. Demos written or spoken by AI are not accepted.</p>
                  </fieldset>
                </ActionForm>
              ) : (
                <div className="py-10 text-center">
                  <p className="font-serif text-2xl font-semibold text-ink">Applications closed on {HIRING.closesLabel}.</p>
                  <p className="mt-2 text-ink/65">Thank you for your interest. Follow us to hear when we open new roles, or volunteer with us any time.</p>
                  <Link href="/volunteer" className="mt-5 inline-block font-semibold text-tan underline">
                    Volunteer with Jua →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Stay close */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-[2rem] bg-ink p-8 text-white">
              <LogoMark className="h-10 w-10" />
              <p className="mt-4 font-serif text-2xl font-semibold">Follow Jua</p>
              <p className="mt-2 text-white/70">News, learner stories and new roles.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SITE_SOCIALS.map((s) => (
                  <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-gold hover:text-ink">
                    {s.label}
                  </a>
                ))}
                <a href={`mailto:${EMAIL}`} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-gold hover:text-ink">
                  {EMAIL}
                </a>
              </div>
            </div>
            <div className="rounded-[2rem] border border-border bg-white p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-amber">
                <Icon name="laptop" />
              </span>
              <p className="mt-4 font-serif text-2xl font-semibold text-ink">Explore our programs</p>
              <p className="mt-2 text-ink/70">See what our learners study, from computer basics to building websites and using AI well.</p>
              <Link href="/programs" className="mt-5 inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
                See the programs <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
            <div className="rounded-[2rem] border-2 border-gold bg-gold/10 p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold text-ink">
                <Icon name="building" />
              </span>
              <p className="mt-4 font-serif text-2xl font-semibold text-ink">Raise with us</p>
              <p className="mt-2 text-ink/75">
                We are raising about <b className="text-ink">US${USD.toLocaleString('en-US')}</b> (KSh {(PHASE1_GOAL / 1_000_000).toLocaleString('en-GB')} million) to build Jua&rsquo;s headquarters. Join our WhatsApp group to be part of it.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={WHATSAPP_GROUP} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                  Join the WhatsApp group
                </a>
                <Link href="/support" className="inline-flex items-center rounded-full px-3 py-2.5 text-sm font-semibold text-tan underline">
                  About the headquarters
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

const SITE_SOCIALS = CONFIRM.socials.show ? CONFIRM.socials.links : [];
