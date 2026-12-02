import { createAdminClient } from '@/lib/supabase/admin';
import Link from 'next/link';
import { computeResults, requirementText, type ResultsConfig } from '@/lib/learn/results';

/**
 * Check-up and final test results: the starting test's questions compared, the new questions,
 * typing speed or project steps, and (on a final) the course certificate when it is earned.
 */
/** English placement: grammar per level (questions marked scored: L1..L4), listening and writing levels → a starting level. */
async function PlacementResults({ nodeId, userId }: { nodeId: string; userId: string }) {
  const admin = createAdminClient();
  const [{ data: node }, { data: attempts }, { data: practice }] = await Promise.all([
    admin.from('curriculum_nodes').select('blocks').eq('id', nodeId).maybeSingle(),
    admin.from('lesson_quiz_attempts').select('answers').eq('user_id', userId).eq('node_id', nodeId).order('created_at', { ascending: false }).limit(1),
    admin.from('practice_results').select('data').eq('user_id', userId).eq('node_id', nodeId).eq('sim', 'placement'),
  ]);
  const answers = (attempts?.[0]?.answers ?? []) as { q: string; correct: boolean | null }[];
  if (!answers.length) {
    return <section className="not-prose my-10 rounded-[2rem] border border-dashed border-border bg-card p-6 text-center text-ink/70">Finish all three parts above to see your level.</section>;
  }
  const quiz = ((node?.blocks ?? []) as { type: string; questions?: { q: string; scored?: string }[] }[]).flatMap((b) => (b.type === 'quiz' ? (b.questions ?? []) : []));
  const levelOf = new Map(quiz.map((q) => [q.q, Number(String(q.scored ?? '').replace(/\D/g, '')) || 0]));
  const grammar = [1, 2, 3, 4].map((lv) => answers.filter((a) => levelOf.get(a.q) === lv && a.correct).length);
  const rows = (practice ?? []).map((p) => p.data as { listening_level?: number; writing_level?: number });
  const listening = rows.map((r) => r.listening_level).filter(Boolean).at(-1) ?? null;
  const writing = rows.map((r) => r.writing_level).filter(Boolean).at(-1) ?? null;
  // Start at the lowest level with fewer than 4 of 5 right; a lower listening or writing level wins.
  let level = grammar.findIndex((g) => g < 4) + 1 || 4;
  for (const v of [listening, writing]) if (v && v < level) level = v;
  const card = (label: string, value: string) => (
    <div className="rounded-2xl bg-white p-4 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-tan">{label}</p>
      <p className="mt-1 font-serif text-2xl font-semibold text-ink">{value}</p>
    </div>
  );
  return (
    <section className="not-prose my-10 rounded-[2rem] bg-gradient-to-br from-gold/25 to-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your level</p>
      <p className="mt-2 font-serif text-2xl font-semibold leading-snug text-ink">Your recommended starting level is Level {level}. You can move down a level any time if it feels too hard.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {card('Grammar (out of 5)', grammar.map((g, i) => `L${i + 1}: ${g}`).join(' · '))}
        {card('Listening', listening ? `Level ${listening}` : 'not done')}
        {card('Writing', writing ? `Level ${writing}` : 'not done')}
      </div>
      {level > 1 && (
        <div className="mt-6 rounded-2xl border border-border bg-white p-5">
          <p className="font-semibold text-ink">Level {level} is coming soon.</p>
          <p className="mt-1 text-ink/70">Until it opens, keep your English growing with Level 1, weeks 5 and 6 (places and travel, and English online): they are good practice at any level.</p>
        </div>
      )}
    </section>
  );
}

export async function ResultsBlock({ nodeId, userId, config }: { nodeId: string; userId: string | null; config: ResultsConfig & { result_type?: string } }) {
  if (!userId) return null;
  if (config.result_type === 'placement') return <PlacementResults nodeId={nodeId} userId={userId} />;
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
