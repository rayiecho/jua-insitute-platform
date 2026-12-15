import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Each programme's knowledge: chunks of its own approved lessons (text, tips, warnings, quizzes with
 * their answers and reasons, key words, video narration and the notes written for the tutor), plus
 * an approved FAQ that staff edit. Searched with Postgres full-text search, one programme at a time,
 * so a tutor can only ever draw on its own programme.
 */
type Block = { type: string; text?: string; transcript?: string[]; questions?: { q: string; options?: string[]; answer?: string; why?: string }[] };
type Node = { slug: string; title: string; goal: string | null; week_id: string | null; blocks: Block[] | null; glossary: { en: string; sw?: string }[] | null; content_status: string | null };
export type Chunk = { title: string; body: string; source: string; week: number | null; kind: 'lesson' | 'faq' };

const MAX = 1400;
/** Split long text at paragraph breaks into pieces of at most MAX characters. */
function pieces(text: string) {
  const out: string[] = [];
  let cur = '';
  for (const p of text.split(/\n{2,}/)) {
    if ((cur + '\n\n' + p).length > MAX && cur) {
      out.push(cur);
      cur = p;
    } else cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur.trim()) out.push(cur);
  return out.flatMap((x) => (x.length <= MAX ? [x] : x.match(new RegExp(`[\\s\\S]{1,${MAX}}`, 'g')) ?? []));
}

/** The chunks for one programme, from its approved (not draft) lessons. */
export async function programmeChunks(admin: SupabaseClient, slug: string): Promise<Chunk[]> {
  const { data: course } = await admin.from('courses').select('id').eq('slug', slug).maybeSingle();
  if (!course) return [];
  const [{ data: nodes }, { data: weeks }] = await Promise.all([
    admin.from('curriculum_nodes').select('slug, title, goal, week_id, blocks, glossary, content_status').eq('course_id', course.id),
    admin.from('course_weeks').select('id, week_number, title').eq('course_id', course.id),
  ]);
  const weekNo = new Map((weeks ?? []).map((w) => [w.id as string, w.week_number as number]));
  const out: Chunk[] = [];
  for (const n of (nodes ?? []) as Node[]) {
    if (n.content_status === 'draft') continue;
    const week = n.week_id ? (weekNo.get(n.week_id) ?? null) : null;
    const head = `${n.title}${week ? ` (week ${week})` : ''}`;
    const add = (body: string, title = head) => body.trim() && out.push({ title, body: body.trim(), source: n.slug, week, kind: 'lesson' });
    if (n.goal) add(`Lesson goal: ${n.goal}`);
    for (const b of n.blocks ?? []) {
      if (['text', 'tip', 'warning', 'tutor'].includes(b.type) && b.text) {
        const label = b.type === 'tip' ? 'Tip: ' : b.type === 'warning' ? 'Warning: ' : b.type === 'tutor' ? 'Note for the tutor: ' : '';
        for (const p of pieces(b.text)) add(label + p);
      }
      if (b.type === 'video' && b.transcript?.length) for (const p of pieces(b.transcript.join(' '))) add(`Video: ${p}`);
      if (b.type === 'quiz' && b.questions?.length) {
        const qa = b.questions.filter((q) => q.answer && q.answer !== 'none').map((q) => `Q: ${q.q}\nA: ${q.answer}${q.why ? `\nWhy: ${q.why}` : ''}`);
        for (const p of pieces(qa.join('\n\n'))) add(`Quiz questions and answers:\n${p}`);
      }
    }
    if (n.glossary?.length) add(`Key words: ${n.glossary.map((g) => `${g.en}${g.sw ? ` (Kiswahili: ${g.sw})` : ''}`).join('; ')}`);
  }
  return out;
}

/** Rebuild a programme's lesson knowledge (the FAQ is kept). Returns the new version and chunk count. */
export async function rebuildKnowledge(admin: SupabaseClient, slug: string, by: string) {
  const chunks = await programmeChunks(admin, slug);
  const { data: tutor } = await admin.from('programme_tutors').select('id, knowledge_version').eq('programme_slug', slug).maybeSingle();
  const version = (tutor?.knowledge_version ?? 0) + 1;
  await admin.from('tutor_knowledge').delete().eq('programme_slug', slug).eq('kind', 'lesson');
  for (let i = 0; i < chunks.length; i += 200) {
    const rows = chunks.slice(i, i + 200).map((c) => ({ programme_slug: slug, kind: 'lesson', source: c.source, week: c.week, title: c.title, body: c.body, version, updated_by: by }));
    const { error } = await admin.from('tutor_knowledge').insert(rows);
    if (error) throw new Error(error.message);
  }
  if (tutor) await admin.from('programme_tutors').update({ knowledge_version: version, updated_by: by, updated_at: new Date().toISOString() }).eq('id', tutor.id);
  return { version, chunks: chunks.length };
}

const STOP = new Set(['what', 'when', 'where', 'which', 'with', 'that', 'this', 'there', 'their', 'about', 'have', 'does', 'from', 'your', 'would', 'could', 'should', 'please', 'tell', 'explain', 'mean', 'means', 'how', 'why', 'the', 'and', 'for', 'are', 'can', 'you', 'is', 'do', 'it', 'a', 'an', 'to', 'of', 'in', 'on', 'me', 'my', 'i', 'already', 'finished', 'still', 'understand', 'don', 'dont', 'one', 'answer', 'choices', 'were', 'help', 'know', 'really', 'again', 'just', 'want', 'get']);

/** The best-matching knowledge for a question, from this programme only (FAQ first when it matches). */
export async function searchKnowledge(admin: SupabaseClient, slug: string, query: string, limit = 6) {
  // Quoted text ("How are you?") is looked up as an exact phrase first: it is often all common words.
  const quoted = [...query.matchAll(/["“]([^"”]{3,80})["”]/g)].map((m) => m[1].trim()).slice(0, 3);
  const exact: Chunk[] = [];
  for (const q of quoted) {
    const { data } = await admin.from('tutor_knowledge').select('title, body, source, week, kind').eq('programme_slug', slug).eq('approved', true).ilike('body', `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`).limit(4);
    for (const c of (data ?? []) as Chunk[]) if (!exact.some((e) => e.body === c.body)) exact.push(c);
  }
  // Numbers ("8:30") count even when short.
  const words = (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => (w.length > 2 || /\d/.test(w)) && !STOP.has(w)).slice(0, 12);
  if (!words.length) return exact.slice(0, limit);
  // Any of the words (OR), ranked by Postgres: broad enough for learners' everyday wording.
  const { data, error } = await admin
    .from('tutor_knowledge')
    .select('title, body, source, week, kind')
    .eq('programme_slug', slug)
    .eq('approved', true)
    .textSearch('search', words.join(' | '), { config: 'english' })
    .limit(400);
  if (error || !data) return exact.slice(0, limit);
  // Rank: how many of the question's words each piece contains, double for word pairs from the
  // question (phrases like "not responding"), a little for the FAQ. Rare words count more than common ones.
  const all = (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(Boolean);
  const pairs = all.slice(1).map((w, i) => `${all[i]} ${w}`).filter((p) => p.split(' ').some((w) => w.length > 2 && !STOP.has(w)));
  const docs = (data as Chunk[]).map((c) => ({ c, t: `${c.title} ${c.body}`.toLowerCase() }));
  const df = new Map(words.map((w) => [w, docs.filter((d) => d.t.includes(w)).length || 1]));
  const score = ({ c, t }: { c: Chunk; t: string }) =>
    words.reduce((n, w) => n + (t.includes(w) ? Math.log(1 + docs.length / df.get(w)!) : 0), 0) + pairs.filter((p) => t.includes(p)).length * 2 + (c.kind === 'faq' ? 0.5 : 0);
  const ranked = docs.sort((a, b) => score(b) - score(a)).map((d) => d.c).filter((c) => !exact.some((e) => e.body === c.body));
  return [...exact, ...ranked].slice(0, limit);
}

/** This week's lessons in full: the lesson plan for a live class (the brief: "the week's 3 lessons"). */
export async function weekKnowledge(admin: SupabaseClient, slug: string, week: number) {
  const { data } = await admin.from('tutor_knowledge').select('title, body, source, week, kind').eq('programme_slug', slug).eq('kind', 'lesson').eq('week', week).limit(200);
  return (data ?? []) as Chunk[];
}
