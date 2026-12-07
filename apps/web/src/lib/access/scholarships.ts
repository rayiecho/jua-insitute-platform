import type { SupabaseClient } from '@supabase/supabase-js';
import { accessSettings, type AccessSettings } from './index';
import { TIER_PCT, type Tier } from './rules';
import { T } from '@/content/access-text';

/**
 * Jua Foundation Scholarships: rounds and slots, the suggested score, and award decisions.
 * The system suggests; a person decides (admin review at /admin/access).
 */
type Db = SupabaseClient;
export const TIERS: Tier[] = ['full', 'p80', 'p50'];
export const tierName = (t: Tier | null | undefined) => (t ? T.tiers[t].name : '');
/** "Full", "80%" or "50%", as in the award letter. */
export const tierShort = (t: Tier | null | undefined) => (t === 'full' ? 'Full' : t === 'p80' ? '80%' : t === 'p50' ? '50%' : '');

export type Round = { id: string; name: string; opens_at: string; closes_at: string; cap_full: number; cap_partial: number };
export type Slots = { round: Round; full: { cap: number; used: number; left: number }; partial: { cap: number; used: number; left: number } };

/** The round open now (the newest one, if two overlap). */
export async function currentRound(admin: Db): Promise<Round | null> {
  const now = new Date().toISOString();
  const { data } = await admin.from('scholarship_rounds').select('*').lte('opens_at', now).gte('closes_at', now).order('opens_at', { ascending: false }).limit(1);
  return (data?.[0] as Round | undefined) ?? null;
}

/** Slots used: offers waiting to be accepted and accepted awards. Paused, expired and declined free the slot. */
export async function slots(admin: Db, round: Round): Promise<Slots> {
  const { data } = await admin.from('scholarship_applications').select('tier_awarded, status, offer_expires_at').eq('round_id', round.id).in('status', ['awarded', 'accepted']);
  const now = Date.now();
  const live = (data ?? []).filter((r) => r.status === 'accepted' || !r.offer_expires_at || new Date(r.offer_expires_at).getTime() > now);
  const full = live.filter((r) => r.tier_awarded === 'full').length;
  const partial = live.filter((r) => r.tier_awarded === 'p80' || r.tier_awarded === 'p50').length;
  return {
    round,
    full: { cap: round.cap_full, used: full, left: Math.max(0, round.cap_full - full) },
    partial: { cap: round.cap_partial, used: partial, left: Math.max(0, round.cap_partial - partial) },
  };
}
export const tierFree = (s: Slots, t: Tier) => (t === 'full' ? s.full.left > 0 : s.partial.left > 0);

// ------------------------------------------------------------------ the suggested score
export type Score = {
  total: number;
  engagement: { score: number; lessons: string; practiceDays: number; quizAvg: number | null; activeDays: number };
  need: { score: number; doing: string; internet: string; afford: string };
  motivation: { score: number; words: number; voice: boolean };
  suggested: Tier | null;
  why: string;
};

const DOING: Record<string, number> = { 'In school': 0.6, 'Finished school, looking for work': 1, 'Informal work (jua kali)': 0.9, Employed: 0.3, 'Running a small business': 0.6, Other: 0.6 };
const INTERNET: Record<string, number> = { 'My own phone data': 0.5, 'A shared phone': 0.9, 'The Jua hub': 0.8, 'A cyber café': 0.8, 'Wi-Fi at school or work': 0.4 };
const AFFORD: Record<string, number> = { Nothing: 1, 'About US$10': 0.75, 'About US$25': 0.4, 'The full US$50': 0 };
const AFFORD_TIER: Record<string, Tier | null> = { Nothing: 'full', 'About US$10': 'p80', 'About US$25': 'p50', 'The full US$50': null };
const r2 = (n: number) => Math.round(n * 100) / 100;
const dayKey = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3_600_000).toISOString().slice(0, 10);

/** Engagement in the free weeks (50%), need (35%), motivation (15%), and the tier this suggests. */
export async function scoreApplication(admin: Db, app: { user_id: string; course_id: string; answers: Record<string, unknown>; voice_path?: string | null; tier_requested: Tier | null }, settings?: AccessSettings): Promise<Score> {
  const s = settings ?? (await accessSettings(admin));
  const { data: weeks } = await admin.from('course_weeks').select('id, week_number').eq('course_id', app.course_id).lte('week_number', s.free_weeks);
  const weekIds = (weeks ?? []).map((w) => w.id);
  const { data: nodes } = weekIds.length ? await admin.from('curriculum_nodes').select('id, content_status').in('week_id', weekIds) : { data: [] };
  const ids = (nodes ?? []).filter((n) => n.content_status !== 'draft' && n.content_status !== 'archived').map((n) => n.id);
  const [{ data: done }, { data: quizzes }, { data: practice }, { data: sims }] = await Promise.all([
    ids.length ? admin.from('lesson_completions').select('node_id, completed_at').eq('user_id', app.user_id).in('node_id', ids) : Promise.resolve({ data: [] as { node_id: string; completed_at: string }[] }),
    ids.length ? admin.from('lesson_quiz_attempts').select('score, total, created_at').eq('user_id', app.user_id).in('node_id', ids) : Promise.resolve({ data: [] as { score: number; total: number; created_at: string }[] }),
    admin.from('practice_days').select('day, items').eq('user_id', app.user_id).eq('course_id', app.course_id),
    ids.length ? admin.from('practice_results').select('created_at').eq('user_id', app.user_id).in('node_id', ids) : Promise.resolve({ data: [] as { created_at: string }[] }),
  ]);
  const lessonsDone = new Set((done ?? []).map((d) => d.node_id)).size;
  const lessonPart = ids.length ? lessonsDone / ids.length : 0;
  const practiceDays = (practice ?? []).filter((p) => p.items > 0).length;
  const scored = (quizzes ?? []).filter((q) => q.total > 0);
  const quizAvg = scored.length ? scored.reduce((a, q) => a + q.score / q.total, 0) / scored.length : null;
  const active = new Set([...(done ?? []).map((d) => dayKey(d.completed_at)), ...(quizzes ?? []).map((q) => dayKey(q.created_at)), ...(sims ?? []).map((x) => dayKey(x.created_at)), ...(practice ?? []).filter((p) => p.items > 0).map((p) => String(p.day))]);
  const engagement = 0.4 * lessonPart + 0.2 * Math.min(1, practiceDays / 8) + 0.2 * (quizAvg ?? 0) + 0.2 * Math.min(1, active.size / 10);

  const a = app.answers;
  const doing = String(a.doing ?? '');
  const internet = String(a.internet ?? '');
  const afford = String(a.afford ?? '');
  const need = 0.5 * (AFFORD[afford] ?? 0.5) + 0.25 * (DOING[doing] ?? 0.5) + 0.25 * (INTERNET[internet] ?? 0.5);

  const words = String(a.why ?? '').trim().split(/\s+/).filter(Boolean).length;
  const voice = !!app.voice_path;
  const motivation = Math.max(voice ? 0.8 : 0, words >= 40 ? 1 : words >= 20 ? 0.7 : words >= 8 ? 0.4 : words > 0 ? 0.15 : 0);

  const total = 0.5 * engagement + 0.35 * need + 0.15 * motivation;
  // The tier their answers point to, never more generous than they asked for, one step lower if the score is weak.
  const order: (Tier | null)[] = ['full', 'p80', 'p50', null];
  const fromAfford = afford in AFFORD_TIER ? AFFORD_TIER[afford] : app.tier_requested;
  let idx = Math.max(order.indexOf(fromAfford), order.indexOf(app.tier_requested));
  if (total < 0.4) idx = Math.min(order.length - 1, idx + 1);
  const suggested = order[idx] ?? null;
  const why = suggested
    ? `${tierName(suggested)}: they said they can afford "${afford || 'not answered'}"${total < 0.4 ? ', one step lower because engagement in the free weeks is low' : ''}.`
    : afford === 'The full US$50' ? 'They said they can afford the full price.' : 'The score is low; consider declining or a small partial award.';
  return {
    total: r2(total),
    engagement: { score: r2(engagement), lessons: `${lessonsDone} of ${ids.length}`, practiceDays, quizAvg: quizAvg === null ? null : r2(quizAvg), activeDays: active.size },
    need: { score: r2(need), doing, internet, afford },
    motivation: { score: r2(motivation), words, voice },
    suggested,
    why,
  };
}

export const tierPct = (t: Tier) => TIER_PCT[t];
