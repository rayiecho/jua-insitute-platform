import Image from 'next/image';
import { Reveal } from '@/components/layout/Reveal';
import { SectionTitle } from '@/components/site/blocks';
import { VoiceSample } from '@/components/tutor/VoiceSample';
import { TUTORS, tutorAvatar } from '@/lib/tutors/catalog';

/**
 * The AI tutors who have passed Jua's teaching exam (programme_tutors.status "certified" or "live"),
 * for the public About page. A tutor appears here once certified; none are shown while none are.
 */
export function OurTutors({ certified }: { certified: string[] }) {
  const list = TUTORS.filter((t) => certified.includes(t.slug));
  if (!list.length) return null;
  return (
    <section id="our-tutors" className="scroll-mt-20 border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionTitle eyebrow="Our AI tutors" title="Meet the tutors who teach with us." />
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink/70">
          Every Jua programme has its own AI tutor, with a name, a voice and a way of teaching. Each one below has passed Jua&rsquo;s teaching exam before teaching a single learner. They teach the weekly classes, run office hours and remember what their class found hard.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t, i) => (
            <Reveal key={t.slug} delay={(i % 3) * 80}>
              <article className="flex h-full flex-col rounded-3xl border border-border bg-white p-6">
                <div className="flex items-center gap-4">
                  {tutorAvatar(t.name) && <Image src={tutorAvatar(t.name)!} alt={`${t.name}, Jua's AI tutor for ${t.programme}`} width={72} height={72} className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl object-cover" />}
                  <div className="min-w-0">
                    <h3 className="font-serif text-2xl font-semibold text-ink">{t.name}</h3>
                    <p className="text-sm font-semibold text-tan">{t.programme}</p>
                    <p className="text-xs text-ink/50">{t.meaning}</p>
                  </div>
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-ink/70">{t.personality}</p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">Certified</span>
                  {t.sample && <VoiceSample src={t.sample} name={t.name} />}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
