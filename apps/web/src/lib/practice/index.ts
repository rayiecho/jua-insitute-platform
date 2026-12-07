import type { SupabaseClient } from '@supabase/supabase-js';
import type { Block, GlossaryEntry, QuizQuestion } from '@/lib/learn/blocks';
import { loadAccess, type CourseAccess } from '@/lib/access';

/**
 * The practice area: everything is made from lessons that already exist, and only from weeks the
 * learner has open. Questions come from lesson quizzes (not the starting or final tests),
 * flashcards from each lesson's glossary, hands-on tasks from :::try blocks. Answers are checked
 * on the server, so lesson quiz answers never reach the browser before they are given.
 *
 * Spaced repetition: each item sits in a box (0-5); a right answer moves it up and brings it back
 * later (1, 3, 7, 14, 30 days); a wrong one sends it back to box 0 for tomorrow.
 */
type Db = SupabaseClient;
export const BOX_DAYS = [0, 1, 3, 7, 14, 30];

export type QItem = { kind: 'q'; key: string; week: number; lesson: string; slug: string; q: QuizQuestion };
export type GItem = { kind: 'g'; key: string; week: number; lesson: string; slug: string; g: GlossaryEntry };
export type TItem = { kind: 't'; key: string; week: number; lesson: string; slug: string; sim: string; instructions: string };
export type Item = QItem | GItem | TItem;
export type Pool = { access: CourseAccess; items: Item[]; weeks: { n: number; title: string; open: boolean }[]; tutorNotes: { week: number; lesson: string; goal: string | null }[] };

const today = () => new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
export const kenyaDay = today;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Every practice item from the learner's open weeks of one course. */
export async function practicePool(admin: Db, userId: string, courseId: string, opts: { staff?: boolean } = {}): Promise<Pool> {
  const [access, { data: weeks }, { data: nodes }] = await Promise.all([
    loadAccess(admin, userId, courseId, opts),
    admin.from('course_weeks').select('id, week_number, title').eq('course_id', courseId).order('week_number'),
    admin.from('curriculum_nodes').select('id, title, slug, week_id, lesson_type, content_status, blocks, glossary, goal, sequence_order').eq('course_id', courseId),
  ]);
  const weekOf = new Map((weeks ?? []).map((w) => [w.id, w.week_number]));
  const open = new Set((weeks ?? []).filter((w) => access.week(w.week_number).open).map((w) => w.week_number));
  const items: Item[] = [];
  const tutorNotes: Pool['tutorNotes'] = [];
  const sorted = (nodes ?? []).filter((n) => n.week_id && !['draft', 'archived'].includes(n.content_status ?? '')).sort((a, b) => (weekOf.get(a.week_id!) ?? 0) - (weekOf.get(b.week_id!) ?? 0) || a.sequence_order - b.sequence_order);
  for (const n of sorted) {
    const week = weekOf.get(n.week_id!) ?? 0;
    if (!open.has(week) || n.lesson_type === 'quiz') continue; // tests stay tests
    const base = { week, lesson: n.title, slug: n.slug };
    const blocks = (Array.isArray(n.blocks) ? n.blocks : []) as Block[];
    blocks.forEach((b, bi) => {
      if (b.type === 'quiz' || b.type === 'practice') b.questions.forEach((q, qi) => q.answer && items.push({ kind: 'q', key: `q:${n.id}:${bi}:${qi}`, ...base, q }));
      if (b.type === 'try') items.push({ kind: 't', key: `t:${n.id}:${bi}`, ...base, sim: b.sim, instructions: String(b.instructions ?? '') });
    });
    for (const g of (Array.isArray(n.glossary) ? n.glossary : []) as GlossaryEntry[]) if (g?.en && (g.sw || g.rw)) items.push({ kind: 'g', key: `g:${n.id}:${g.en.toLowerCase()}`, ...base, g });
    tutorNotes.push({ week, lesson: n.title, goal: n.goal ?? null });
  }
  return { access, items, weeks: (weeks ?? []).map((w) => ({ n: w.week_number, title: w.title, open: open.has(w.week_number) })), tutorNotes };
}

export type Card = { item_key: string; box: number; due_on: string; seen: number; right_count: number };

export async function cardsOf(admin: Db, userId: string, courseId: string) {
  const { data } = await admin.from('practice_cards').select('item_key, box, due_on, seen, right_count').eq('user_id', userId).eq('course_id', courseId);
  return new Map(((data ?? []) as Card[]).map((c) => [c.item_key, c]));
}

/** Today's set: new items from the newest open week first, then reviews that are due, mixed. About 12 items. */
export function dailySet(pool: Pool, cards: Map<string, Card>, size = 12): Item[] {
  const d = today();
  const study = pool.items.filter((i) => i.kind !== 't');
  const newest = Math.max(0, ...study.map((i) => i.week));
  const fresh = study.filter((i) => !cards.has(i.key)).sort((a, b) => b.week - a.week);
  const due = study.filter((i) => cards.has(i.key) && cards.get(i.key)!.due_on <= d).sort((a, b) => cards.get(a.key)!.box - cards.get(b.key)!.box);
  const thisWeek = fresh.filter((i) => i.week === newest).slice(0, Math.ceil(size * 0.5));
  const pick = [...thisWeek, ...due.slice(0, size - thisWeek.length)];
  for (const i of fresh) if (pick.length < size && !pick.includes(i)) pick.push(i);
  // A stable shuffle for the day, so a refresh shows the same set.
  const h = (s: string) => [...(s + d)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return pick.sort((a, b) => h(a.key) - h(b.key));
}

/** Record one answer: move the card, count the day (streaks and the scholarship engagement score). */
export async function recordAnswer(admin: Db, userId: string, courseId: string, key: string, right: boolean, seconds = 20) {
  const d = today();
  const { data: c } = await admin.from('practice_cards').select('box, seen, right_count').eq('user_id', userId).eq('item_key', key).maybeSingle();
  const box = right ? Math.min(BOX_DAYS.length - 1, (c?.box ?? 0) + 1) : 0;
  await admin.from('practice_cards').upsert({ user_id: userId, item_key: key, course_id: courseId, box, due_on: addDays(d, right ? BOX_DAYS[box] : 1), seen: (c?.seen ?? 0) + 1, right_count: (c?.right_count ?? 0) + (right ? 1 : 0), updated_at: new Date().toISOString() });
  await bumpDay(admin, userId, courseId, { items: 1, correct: right ? 1 : 0, seconds });
}

export async function bumpDay(admin: Db, userId: string, courseId: string, add: { items?: number; correct?: number; seconds?: number; tutor_turns?: number }) {
  const d = today();
  const { data: row } = await admin.from('practice_days').select('items, correct, seconds, tutor_turns').eq('user_id', userId).eq('course_id', courseId).eq('day', d).maybeSingle();
  await admin.from('practice_days').upsert({
    user_id: userId,
    course_id: courseId,
    day: d,
    items: (row?.items ?? 0) + (add.items ?? 0),
    correct: (row?.correct ?? 0) + (add.correct ?? 0),
    seconds: (row?.seconds ?? 0) + Math.min(600, add.seconds ?? 0),
    tutor_turns: (row?.tutor_turns ?? 0) + (add.tutor_turns ?? 0),
  });
  return row;
}

/** Days in a row with practice (today counts if done; otherwise the streak up to yesterday stands). */
export async function streak(admin: Db, userId: string) {
  const { data } = await admin.from('practice_days').select('day, items, tutor_turns').eq('user_id', userId).order('day', { ascending: false }).limit(400);
  const days = new Set((data ?? []).filter((r) => r.items > 0 || r.tutor_turns > 0).map((r) => String(r.day)));
  let d = today();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return { days: n, today: days.has(today()) };
}

/** Shuffle with a seed (new order every try). */
export function shuffle<T>(list: T[], seed = Math.random()): T[] {
  const a = [...list];
  let s = Math.floor(seed * 2 ** 31) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A question as the browser may see it (no answer, no explanation), options shuffled. */
export const publicQuestion = (i: QItem) => ({ key: i.key, kind: 'q' as const, week: i.week, lesson: i.lesson, q: i.q.q, options: shuffle(i.q.options.map(String)) });
export const publicCard = (i: GItem) => ({ key: i.key, kind: 'g' as const, week: i.week, lesson: i.lesson, en: i.g.en, sw: i.g.sw, rw: i.g.rw ?? null });
