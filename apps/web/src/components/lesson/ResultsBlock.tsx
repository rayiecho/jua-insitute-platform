import Link from 'next/link';
import { computeResults, requirementText, type ResultsConfig } from '@/lib/learn/results';

/**
 * Check-up and final test results: the starting test's questions compared, the new questions,
 * typing speed or project steps, and (on a final) the course certificate when it is earned.
 */
export async function ResultsBlock({ nodeId, userId, config }: { nodeId: string; userId: string | null; config: ResultsConfig }) {
  if (!userId) return null;
  const r = await computeResults(nodeId, userId, config);
  if (!r) {
    return (
      <section className="not-prose my-10 rounded-[2rem] border border-dashed border-border bg-card p-6 text-center text-ink/70">
        Finish the questions above to see how much you have grown since your starting test.
      </section>
    );
  }

  const card = (label: string, value: string, sub?: string) => (
    <div className="rounded-2xl bg-white p-4 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-tan">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold text-ink">{value}</p>
      {sub && <p className="text-xs text-ink/55">{sub}</p>}
    </div>
  );
  const third = r.showTyping
    ? card('Typing speed', r.wpmStart != null && r.wpmNow != null ? `${r.wpmStart} → ${r.wpmNow}` : r.wpmNow != null ? String(r.wpmNow) : '—', 'words per minute')
    : r.stepsTotal != null || r.steps != null
      ? card('Project', `${r.steps ?? 0}/${r.stepsTotal ?? '?'}`, 'steps completed')
      : r.checkupScore != null
        ? card('Check-up', `${r.checkupScore}/${r.outOf}`, 'mid-course check-up')
        : null;
  const cert = r.certificate;

  return (
    <section className="not-prose my-10 rounded-[2rem] bg-gradient-to-br from-gold/25 to-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your results</p>
      <p className="mt-2 font-serif text-2xl font-semibold leading-snug text-ink">{r.message}</p>
      <div className={`mt-6 grid gap-3 ${third ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {card('Same questions', r.hasStart ? `${r.startScore} → ${r.sameScore}` : `${r.sameScore}/${r.outOf}`, r.hasStart ? `starting test → today, out of ${r.outOf}` : 'no starting test found')}
        {card('New questions', `${r.newScore}/${r.newOutOf}`, 'what you learned in this course')}
        {third}
      </div>

      {cert && cert.earned && (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl bg-ink p-5 text-white sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gold text-2xl text-ink" aria-hidden>
            ★
          </div>
          <div className="flex-1">
            <p className="font-serif text-xl font-semibold">You earned your certificate in {cert.title}!</p>
            <p className="mt-1 text-sm text-white/70">Open it to print it, save it, or share it with your family, friends and future employers.</p>
          </div>
          <Link href={`/certificate/${r.attemptId}`} className="rounded-full bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-white">
            Open my certificate
          </Link>
        </div>
      )}
      {cert && !cert.earned && (
        <div className="mt-6 rounded-2xl border border-border bg-white p-5">
          <p className="font-semibold text-ink">Your certificate is close.</p>
          <p className="mt-1 text-ink/70">
            To earn the {cert.title} certificate you need {requirementText(cert.requires, r.outOf)}. Look again at the lessons you found hard, ask the tutor, and then try again. You can take this as many times as you need.
          </p>
        </div>
      )}
    </section>
  );
}
