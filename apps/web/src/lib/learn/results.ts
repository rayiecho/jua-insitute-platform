import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Check-up and final test results: the starting test's scored questions asked again, the new
 * questions, typing speed and project steps, and whether the course certificate is earned.
 * Used by the lesson's results block and by the public certificate page.
 */

export type ResultsConfig = {
  compare_with: string;
  message_template?: string;
  show?: string[];
  /** The lesson whose project steps count (defaults to this lesson). */
  capstone?: string;
  /** A mid-course check-up to show next to the final score. */
  checkup_with?: string;
  certificate?: { title: string; issued_by?: string; requires?: string };
};

type Answer = { q: string; correct: boolean | null };

export type Results = {
  hasStart: boolean;
  startScore: number;
  sameScore: number;
  outOf: number;
  newScore: number;
  newOutOf: number;
  checkupScore: number | null;
  wpmStart: number | null;
  wpmNow: number | null;
  steps: number | null;
  stepsTotal: number | null;
  finishedAt: string;
  attemptId: string;
  message: string;
  showTyping: boolean;
  certificate: { title: string; issuedBy: string; earned: boolean; requires: string | null } | null;
};

/** "final_score>=6 and capstone_steps>=5" against the computed values. */
export function meets(requires: string | undefined, values: Record<string, number | null>) {
  if (!requires) return true;
  return requires.split(/\s+and\s+/i).every((part) => {
    const m = /^\s*(\w+)\s*(>=|<=|>|<|=)\s*(\d+)\s*$/.exec(part);
    if (!m) return false;
    const v = values[m[1]];
    if (v == null) return false;
    const n = Number(m[3]);
    return m[2] === '>=' ? v >= n : m[2] === '<=' ? v <= n : m[2] === '>' ? v > n : m[2] === '<' ? v < n : v === n;
  });
}

function compare(before: Answer[], now: Answer[]) {
  const startQs = new Set(before.filter((a) => a.correct !== null).map((a) => a.q));
  const scored = now.filter((a) => a.correct !== null);
  const repeated = scored.filter((a) => startQs.has(a.q));
  const fresh = scored.filter((a) => !startQs.has(a.q));
  return {
    startScore: before.filter((a) => a.correct).length,
    sameScore: repeated.filter((a) => a.correct).length,
    outOf: repeated.length || startQs.size,
    newScore: fresh.filter((a) => a.correct).length,
    newOutOf: fresh.length,
  };
}

/** Results for one learner on one check-up or final lesson, from a given attempt (or their latest). */
export async function computeResults(nodeId: string, userId: string, cfg: ResultsConfig, attemptId?: string): Promise<Results | null> {
  const admin = createAdminClient();
  const ids = [cfg.compare_with, cfg.capstone, cfg.checkup_with, 'itf-w01-l03'].filter(Boolean) as string[];
  const { data: refs } = await admin.from('curriculum_nodes').select('id, external_id').in('external_id', ids);
  const idOf = (ext?: string) => (ext ? (refs ?? []).find((r) => r.external_id === ext)?.id ?? null : null);
  const startId = idOf(cfg.compare_with);
  const capstoneId = idOf(cfg.capstone) ?? nodeId;
  const checkupId = idOf(cfg.checkup_with);

  const nowQuery = admin.from('lesson_quiz_attempts').select('id, answers, created_at').eq('user_id', userId).eq('node_id', nodeId);
  const [{ data: nowRows }, { data: startRows }, { data: checkRows }, { data: practice }] = await Promise.all([
    attemptId ? nowQuery.eq('id', attemptId).limit(1) : nowQuery.order('created_at', { ascending: false }).limit(1),
    startId ? admin.from('lesson_quiz_attempts').select('answers').eq('user_id', userId).eq('node_id', startId).order('created_at', { ascending: true }).limit(1) : Promise.resolve({ data: [] }),
    checkupId ? admin.from('lesson_quiz_attempts').select('answers').eq('user_id', userId).eq('node_id', checkupId).order('created_at', { ascending: false }).limit(1) : Promise.resolve({ data: [] }),
    admin.from('practice_results').select('node_id, sim, data, created_at').eq('user_id', userId).in('sim', ['typing-trainer', 'project', 'workspace']).order('created_at', { ascending: true }),
  ]);
  const nowRow = nowRows?.[0];
  if (!nowRow) return null;
  const before = (startRows?.[0]?.answers ?? []) as Answer[];
  const now = (nowRow.answers ?? []) as Answer[];
  const c = compare(before, now);
  const checkup = checkRows?.[0] ? compare(before, checkRows[0].answers as Answer[]).sameScore : null;

  type Row = { node_id: string; sim: string; data: { wpm?: number; done?: number; total?: number } };
  const rows = (practice ?? []) as Row[];
  const typing = rows.filter((r) => r.sim === 'typing-trainer' && r.data.wpm != null);
  const typingNode = idOf('itf-w01-l03');
  const wpmStart = typing.find((r) => r.node_id === typingNode)?.data.wpm ?? typing[0]?.data.wpm ?? null;
  const wpmNow = typing.at(-1)?.data.wpm ?? null;
  const projectRows = rows.filter((r) => r.node_id === capstoneId && (r.sim === 'project' || r.sim === 'workspace') && r.data.done != null);
  const best = projectRows.reduce<Row | null>((b, r) => (!b || (r.data.done ?? 0) > (b.data.done ?? 0) ? r : b), null);
  const steps = best?.data.done ?? null;
  const stepsTotal = best?.data.total ?? null;

  const values: Record<string, number | null> = {
    start_score: c.startScore,
    checkup_score: checkup ?? c.sameScore,
    final_score: c.sameScore,
    new_score: c.newScore,
    wpm_start: wpmStart,
    wpm_now: wpmNow,
    capstone_steps: steps,
  };
  const hasStart = before.length > 0;
  const template = cfg.message_template;
  const filled = template?.replace(/\{(\w+)\}/g, (_, k: string) => (values[k] == null ? '?' : String(values[k]))).replace(/\/8\b/g, `/${c.outOf}`);
  const message =
    hasStart && filled && !filled.includes('?')
      ? filled
      : hasStart
        ? `You went from ${c.startScore}/${c.outOf} on your starting test to ${c.sameScore}/${c.outOf} today. Well done!`
        : `You scored ${c.sameScore + c.newScore}/${c.outOf + c.newOutOf}. Well done!`;

  const cert = cfg.certificate;
  return {
    hasStart,
    ...c,
    checkupScore: cfg.checkup_with ? checkup : null,
    wpmStart,
    wpmNow,
    steps,
    stepsTotal,
    finishedAt: nowRow.created_at as string,
    attemptId: nowRow.id as string,
    message,
    showTyping: (cfg.show ?? []).some((s) => /typing/i.test(s)),
    certificate: cert ? { title: cert.title, issuedBy: cert.issued_by ?? 'Jua Institute', earned: meets(cert.requires, values), requires: cert.requires ?? null } : null,
  };
}

/** Plain-words version of a certificate requirement, for learners. */
export function requirementText(requires: string | null, outOf: number) {
  if (!requires) return '';
  return requires
    .split(/\s+and\s+/i)
    .map((p) => {
      const m = /(\w+)\s*>=\s*(\d+)/.exec(p);
      if (!m) return p;
      if (m[1] === 'final_score') return `${m[2]} of the ${outOf} starting-test questions right`;
      if (m[1] === 'capstone_steps') return `${m[2]} project steps done`;
      if (m[1] === 'new_score') return `${m[2]} of the new questions right`;
      return p;
    })
    .join(' and ');
}
