// Placement quiz -> starting week. Hardcoded because it's tied directly to
// the curriculum content in packages/supabase/migrations-adjacent course
// data (weeks were written by hand this session) — it isn't going to change
// without a curriculum rewrite, and a DB-driven version would be pure
// overhead for four courses that don't reorder themselves.
//
// Vibe Coding is intentionally absent: it's a 4-week accelerated program
// with no placement questions seeded, so it always starts at Week 1.
export const PLACEMENT_TOPIC_ORDER: Record<string, { topic: string; startWeekNumber: number }[]> = {
  'frontend-development': [
    { topic: 'html_css', startWeekNumber: 3 },
    { topic: 'js_fundamentals', startWeekNumber: 6 },
    { topic: 'js_advanced', startWeekNumber: 11 },
  ],
  'artificial-intelligence': [
    { topic: 'ai_basics', startWeekNumber: 3 },
    { topic: 'prompting', startWeekNumber: 5 },
    { topic: 'applied_ai', startWeekNumber: 7 },
  ],
  'university-mathematics': [
    { topic: 'algebra', startWeekNumber: 4 },
    { topic: 'stats_probability', startWeekNumber: 6 },
    { topic: 'calculus', startWeekNumber: 8 },
  ],
};

const PASS_THRESHOLD = 0.7;

/**
 * Walks a course's topics in curriculum order and returns the week number
 * the learner should start at: the first topic they scored below the pass
 * threshold on, or the final week if every topic clears it.
 *
 * `topicScores` maps topic -> fraction correct (0-1). A topic with no
 * questions answered is treated as not-yet-passed (starts there), since an
 * unanswered topic can't have been demonstrated.
 */
export function computeStartWeek(
  courseSlug: string,
  topicScores: Record<string, number>,
  finalWeekNumber: number,
): number {
  const topics = PLACEMENT_TOPIC_ORDER[courseSlug];
  if (!topics || topics.length === 0) return 1;

  for (const { topic, startWeekNumber } of topics) {
    const score = topicScores[topic];
    if (score === undefined || score < PASS_THRESHOLD) {
      return startWeekNumber;
    }
  }

  return finalWeekNumber;
}
