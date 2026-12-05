import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/layout/Reveal';
import { SunriseScene } from '@/components/site/SunriseScene';
import { ButtonLink, CtaBand, Eyebrow, Icon, SectionTitle } from '@/components/site/blocks';
import { NUMBERS, PROBLEMS, SITE, STEPS } from '@/content/site';
import { FounderName, FounderPhoto } from '@/components/site/Founder';
import { createAdminClient } from '@/lib/supabase/admin';
import intro from '@/content/intro-video.json';

export const metadata = {
  title: { absolute: 'Jua Institute | AI-tutored learning hubs in rural Kenya' },
  description: SITE.description,
};

const PROBLEM_ICONS = ['laptop', 'signal', 'road'];
const STEP_ICONS = ['walk', 'login', 'tutor', 'grow'];

// The next live class times change daily; refresh the page data every 5 minutes.
export const revalidate = 300;

const nairobi = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en-GB', { ...o, timeZone: 'Africa/Nairobi' });

/** The next few published live class times in open courses (none is fine: the section still explains how it works). */
async function nextClasses() {
  try {
    const { data } = await createAdminClient()
      .from('class_sessions')
      .select('id, scheduled_start, duration_minutes, course:courses!inner(title, status)')
      .eq('status', 'scheduled')
      .eq('course.status', 'live')
      .gte('scheduled_start', new Date().toISOString())
      .order('scheduled_start', { ascending: true })
      .limit(3);
    return (data ?? []).map((c) => ({ id: c.id, start: c.scheduled_start as string, minutes: c.duration_minutes as number, course: (Array.isArray(c.course) ? c.course[0] : c.course)?.title as string }));
  } catch {
    return [];
  }
}

export default async function Home() {
  const classes = await nextClasses();
  const hasIntro = intro.chapters.length > 0;
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pt-0">
            <div className="py-6 lg:py-24">
              <Reveal>
                <a href="/support" className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold hover:text-ink">
                  Help us build Jua Institute&apos;s headquarters →
                </a>
              </Reveal>
              <Reveal>
                <Eyebrow light>Jua means sun · Kisumu County, Kenya</Eyebrow>
              </Reveal>
              <Reveal delay={80}>
                <h1 className="mt-5 font-serif text-[2.6rem] font-semibold leading-[1.04] sm:text-6xl">
                  Learning that reaches <span className="text-gold">every village.</span>
                </h1>
              </Reveal>
              <Reveal delay={160}>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl">
                  Jua Institute brings AI-tutored learning to rural Kenya. No trip to town, no internet bundle, no laptop of your own.
                </p>
              </Reveal>
              <Reveal delay={240}>
                <div className="mt-9 flex flex-wrap gap-3">
                  <ButtonLink href="/get-involved">Partner with us</ButtonLink>
                  {hasIntro ? (
                    <ButtonLink href="/about#intro-video" tone="outline-light">
                      ▶ Watch the intro ({Math.round(intro.seconds / 60)} min)
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="#how-it-works" tone="outline-light">
                      See how it works
                    </ButtonLink>
                  )}
                </div>
              </Reveal>
            </div>
            <Reveal delay={120} className="-mx-4 sm:mx-0">
              <SunriseScene className="block h-auto w-full" />
            </Reveal>
          </div>
        </section>

        {/* Numbers strip */}
        <section className="border-b border-border bg-card">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:px-8">
            {NUMBERS.map((n, i) => (
              <Reveal key={n.label} delay={i * 80} className="text-center lg:border-l lg:border-border lg:first:border-l-0">
                <dt className="font-serif text-4xl font-semibold text-ink sm:text-5xl">{n.value}</dt>
                <dd className="mt-1 text-sm text-ink/65">{n.label}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        {/* New here? The live class, explained for first-timers */}
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="overflow-hidden rounded-[2rem] border border-gold/60 bg-white lg:grid lg:grid-cols-[1.25fr_1fr]">
              <div className="p-8 sm:p-12">
                <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-ink">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber" /> New here? Start with a live class
                </span>
                <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">Learn live with the Jua AI tutor. It talks with you.</h2>
                <p className="mt-3 text-lg text-ink/70">A live class is a short lesson where the AI tutor teaches by voice and answers your questions, as many times as you need. Try it in your free first week.</p>
                <ol className="mt-7 space-y-4">
                  {[
                    ['Make your free account', 'Sign in with Google or your email. At the hub, a facilitator helps you.'],
                    ['Choose a class time', 'Open Live classes and book a seat at a time that suits you.'],
                    ['Join and talk', 'At class time, press Join. Listen, ask questions and practise.'],
                  ].map(([title, text], i) => (
                    <li key={title} className="flex gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-gold">{i + 1}</span>
                      <span>
                        <span className="block font-semibold text-ink">{title}</span>
                        <span className="text-ink/65">{text}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink href="/login?next=/tutor" tone="dark">
                    Book a live class <Icon name="arrow" className="h-4 w-4" />
                  </ButtonLink>
                  <ButtonLink href="/programs" tone="outline">
                    See the course
                  </ButtonLink>
                </div>
              </div>
              <div className="flex flex-col justify-center gap-3 bg-ink p-8 text-white sm:p-12">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Next live classes · Kenya time</p>
                {classes.length ? (
                  classes.map((c) => (
                    <div key={c.id} className="flex items-center gap-4 rounded-2xl bg-white/[0.06] p-4">
                      <span className="w-14 shrink-0 text-center">
                        <span className="block text-xs font-semibold uppercase text-gold">{nairobi(c.start, { month: 'short' })}</span>
                        <span className="block font-serif text-3xl font-semibold leading-none">{nairobi(c.start, { day: 'numeric' })}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{nairobi(c.start, { weekday: 'long', hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="block truncate text-sm text-white/60">
                          {c.course} · {c.minutes} min
                        </span>
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-2xl bg-white/[0.06] p-5 text-white/75">New class times appear here as soon as they are set. Make your account now, and you can book the moment they open.</p>
                )}
              </div>
            </div>
          </Reveal>
        </section>

        {/* No laptop? Code on your phone: Jua Code studio */}
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-gold">
                  <span className="font-mono">{'</>'}</span> Jua Code studio
                </span>
                <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Don&rsquo;t have a laptop? Jua Code studio has you covered.</h2>
                <p className="mt-3 text-lg text-white/75">Use your phone to learn to code and build real projects: websites you can share with anyone. Then visit our hub to put it into practice on a computer, with a facilitator beside you.</p>
                <ul className="mt-7 space-y-3">
                  {[
                    ['A real code editor on your phone', 'HTML, CSS and JavaScript, with colours, and tags that close themselves.'],
                    ['The keys phone keyboards hide', 'One tap for < > { } ; and more, right under your code.'],
                    ['Your page, one tap away', 'Switch between your code, your page and the console. Nothing covers your work.'],
                  ].map(([title, text]) => (
                    <li key={title} className="flex gap-3">
                      <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-ink">
                        <Icon name="check" className="h-3.5 w-3.5" />
                      </span>
                      <span>
                        <span className="block font-semibold">{title}</span>
                        <span className="text-white/65">{text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink href="/login?next=/dashboard/code" tone="gold">
                    Start coding on your phone <Icon name="arrow" className="h-4 w-4" />
                  </ButtonLink>
                  <ButtonLink href="/hubs" tone="outline-light">
                    Visit the hub
                  </ButtonLink>
                </div>
              </div>
              <PhoneCode />
            </div>
          </Reveal>
        </section>

        {/* The problem */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="The problem" title="Talent is in every village. The tools are not." />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PROBLEMS.map((p, i) => (
              <Reveal key={p.title} delay={i * 100}>
                <div className="h-full rounded-3xl border border-border bg-white p-7 shadow-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-amber">
                    <Icon name={PROBLEM_ICONS[i]} />
                  </div>
                  <h3 className="mt-5 font-serif text-2xl font-semibold text-ink">{p.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink/70">{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 bg-ink text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <Eyebrow light>How it works</Eyebrow>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Four steps, in the learner&rsquo;s own village.</h2>
            </Reveal>
            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <Reveal key={s.title} delay={i * 100}>
                  <li className="relative h-full rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold font-serif text-lg font-semibold text-ink">{i + 1}</span>
                      <Icon name={STEP_ICONS[i]} className="h-7 w-7 text-gold" />
                    </div>
                    <h3 className="mt-6 font-serif text-xl font-semibold">{s.title}</h3>
                    <p className="mt-2 leading-relaxed text-white/70">{s.text}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Founder's words */}
        <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <figure className="relative rounded-[2rem] bg-card px-7 py-12 sm:px-14">
              <span className="absolute -top-6 left-8 font-serif text-8xl leading-none text-gold" aria-hidden>
                &ldquo;
              </span>
              <blockquote className="font-serif text-2xl leading-snug text-ink sm:text-3xl">
                In my village, 20 shillings buys about 250 MB of data. It&rsquo;s gone in minutes. So we built Jua: learning that comes to the village.
              </blockquote>
              <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <span className="flex items-center gap-3">
                  <FounderPhoto />
                  <span>
                    <FounderName className="block font-semibold text-ink" />
                    <span className="text-sm text-ink/60">{SITE.founder.role}</span>
                  </span>
                </span>
                <Link href="/about" className="inline-flex items-center gap-2 font-semibold text-tan hover:text-ink">
                  Read our story <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </figcaption>
            </figure>
          </Reveal>
        </section>

        <CtaBand
          title="Talent is everywhere in rural Africa. Jua makes sure opportunity reaches it too."
          actions={
            <>
              <ButtonLink href="/get-involved" tone="dark">
                Partner with us
              </ButtonLink>
              <ButtonLink href="/contact" tone="outline">
                Contact us
              </ButtonLink>
            </>
          }
        />
      </main>
    </>
  );
}

/** A phone showing the Jua phone editor (drawn, so it always matches the real one). */
function PhoneCode() {
  const line = (n: number, parts: [string, string][]) => (
    <div key={n} className="flex gap-3">
      <span className="w-4 text-right text-ink/30">{n}</span>
      <span>
        {parts.map(([c, t], i) => (
          <span key={i} style={{ color: c }}>
            {t}
          </span>
        ))}
      </span>
    </div>
  );
  const tag = '#b3261e';
  const attr = '#7a3e8f';
  const str = '#1b7a3c';
  const ink = '#17140F';
  return (
    <div className="mx-auto w-full max-w-[17rem]" aria-label="Jua Code studio on a phone" role="img">
      <div className="rounded-[2.4rem] border-[6px] border-[#2c2823] bg-[#2c2823] p-1 shadow-2xl">
        <div className="overflow-hidden rounded-[1.9rem] bg-ink">
          <div className="flex justify-center py-2">
            <span className="h-1.5 w-16 rounded-full bg-white/20" />
          </div>
          <div className="flex gap-1 px-2 pb-1.5 font-mono text-[10px]">
            <span className="rounded bg-[#fbfaf7] px-2 py-1 text-ink">index.html</span>
            <span className="px-2 py-1 text-white/60">style.css</span>
          </div>
          <div className="grid grid-cols-3 gap-1 px-2 pb-2 text-[10px] font-semibold">
            <span className="rounded bg-gold py-1 text-center text-ink">Code</span>
            <span className="rounded bg-white/10 py-1 text-center text-white/70">Page</span>
            <span className="rounded bg-white/10 py-1 text-center text-white/70">Console</span>
          </div>
          <div className="space-y-0.5 bg-[#fbfaf7] px-2 py-3 font-mono text-[10.5px] leading-[1.55]">
            {line(1, [[tag, '<h1>'], [ink, 'Mama Grace’s Duka'], [tag, '</h1>']])}
            {line(2, [[tag, '<p>'], [ink, 'Fresh bread daily'], [tag, '</p>']])}
            {line(3, [[tag, '<a '], [attr, 'href'], [ink, '='], [str, '"https://wa.me/…"'], [tag, '>']])}
            {line(4, [[ink, '  Order on WhatsApp']])}
            {line(5, [[tag, '</a>']])}
            {line(6, [[tag, '<button '], [attr, 'id'], [ink, '='], [str, '"total"'], [tag, '>']])}
            {line(7, [[ink, '  Add up the bill'], [tag, '</button>']])}
            {line(8, [[ink, '']])}
          </div>
          <div className="flex gap-1 bg-[#26221B] px-2 py-2 font-mono text-[10px] text-white">
            {['Tab', '<', '>', '/', '=', '" "', '</>'].map((k) => (
              <span key={k} className="rounded border border-white/15 bg-white/10 px-1.5 py-1">
                {k}
              </span>
            ))}
          </div>
          <div className="h-24 bg-[#3a352d]" />
        </div>
      </div>
    </div>
  );
}
