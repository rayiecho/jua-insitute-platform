import { createAdminClient } from '@/lib/supabase/admin';

type Answer = { q: string; correct: boolean | null };

/**
 * Week 4 check-up results: the same scored questions as the starting test, compared,
 * plus the new questions and typing speed then and now. Read from saved attempts
 * (lesson_quiz_attempts) and practice results (practice_results).
 */
export async function ResultsBlock({ nodeId, userId, compareWith, messageTemplate }: { nodeId: string; userId: string | null; compareWith: string; messageTemplate?: string }) {
  if (!userId) return null;
  const admin = createAdminClient();
  const [{ data: start }, { data: typingNode }] = await Promise.all([
    admin.from('curriculum_nodes').select('id').eq('external_id', compareWith).maybeSingle(),
    admin.from('curriculum_nodes').select('id').eq('external_id', 'itf-w01-l03').maybeSingle(),
  ]);
  const [{ data: startAttempts }, { data: nowAttempts }, { data: typing }] = await Promise.all([
    start ? admin.from('lesson_quiz_attempts').select('answers, created_at').eq('user_id', userId).eq('node_id', start.id).order('created_at', { ascending: true }).limit(1) : Promise.resolve({ data: [] }),
    admin.from('lesson_quiz_attempts').select('answers, created_at').eq('user_id', userId).eq('node_id', nodeId).order('created_at', { ascending: false }).limit(1),
    admin.from('practice_results').select('node_id, data, created_at').eq('user_id', userId).eq('sim', 'typing-trainer').order('created_at', { ascending: true }),
  ]);

  const now = (nowAttempts?.[0]?.answers ?? null) as Answer[] | null;
  if (!now) {
    return (
      <section className="not-prose my-10 rounded-[2rem] border border-dashed border-border bg-card p-6 text-center text-ink/70">
        Finish the check-up questions above to see how much you have grown since your starting test.
      </section>
    );
  }
  const before = (startAttempts?.[0]?.answers ?? []) as Answer[];
  const startQs = new Set(before.filter((a) => a.correct !== null).map((a) => a.q));
  const scored = now.filter((a) => a.correct !== null);
  const repeated = scored.filter((a) => startQs.has(a.q));
  const fresh = scored.filter((a) => !startQs.has(a.q));
  const startScore = before.filter((a) => a.correct).length;
  const checkScore = repeated.filter((a) => a.correct).length;
  const newScore = fresh.filter((a) => a.correct).length;
  const outOf = repeated.length || startQs.size;

  const typingRows = (typing ?? []) as { node_id: string; data: { wpm?: number } }[];
  const firstWeek = typingRows.find((r) => r.node_id === typingNode?.id)?.data.wpm ?? typingRows[0]?.data.wpm ?? null;
  const latest = typingRows.at(-1)?.data.wpm ?? null;
  const hasStart = before.length > 0;

  const fill = (t: string) =>
    t
      .replace('{start_score}', String(startScore))
      .replace('{checkup_score}', String(checkScore))
      .replace('{wpm_start}', String(firstWeek ?? '?'))
      .replace('{wpm_now}', String(latest ?? '?'))
      .replace(/\/8/g, `/${outOf}`);
  const message =
    hasStart && firstWeek != null && latest != null && messageTemplate
      ? fill(messageTemplate)
      : hasStart
        ? `In 4 weeks you went from ${startScore}/${outOf} to ${checkScore}/${outOf}. Well done!`
        : `You scored ${checkScore + newScore}/${scored.length}. Well done!`;

  const card = (label: string, value: string, sub?: string) => (
    <div className="rounded-2xl bg-white p-4 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-tan">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold text-ink">{value}</p>
      {sub && <p className="text-xs text-ink/55">{sub}</p>}
    </div>
  );

  return (
    <section className="not-prose my-10 rounded-[2rem] bg-gradient-to-br from-gold/25 to-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your results</p>
      <p className="mt-2 font-serif text-2xl font-semibold leading-snug text-ink">{message}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {card('Same questions', hasStart ? `${startScore} → ${checkScore}` : `${checkScore}/${outOf}`, hasStart ? `starting test → today, out of ${outOf}` : 'no starting test found')}
        {card('New questions', `${newScore}/${fresh.length}`, 'weeks 2 to 4')}
        {card('Typing speed', firstWeek != null && latest != null ? `${firstWeek} → ${latest}` : latest != null ? String(latest) : '—', 'words per minute')}
      </div>
    </section>
  );
}
