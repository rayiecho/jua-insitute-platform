// Which weeks don't have enough practice material yet, written to docs/practice-content-gaps.md.
// Usage: node scripts/practice-gaps.mjs   (reads the live lessons with apps/web/.env.local)
//
// Target: 20 minutes a day, 5 days a week of practice per open week. The daily set is about
// 12 questions or flashcards (10-15 minutes) and spaced repetition brings items back, so a week
// needs about 30 different questions + flashcards, plus at least 2 hands-on tasks.
// The AI tutor practice has no limit of material (it is a conversation about the week).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, 'apps/web/.env.local'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const U = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, '');
const H = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
const get = async (q) => {
  const r = await fetch(`${U}/rest/v1/${q}`, { headers: H });
  if (!r.ok) throw new Error(`${q}: ${await r.text()}`);
  return r.json();
};

const NEED_ITEMS = 30;
const NEED_TASKS = 2;

const courses = (await get('courses?select=id,title,slug&status=eq.live&order=title')).filter((c) => !/^(entrepreneurship|python|frontend|artificial|university|vibe)/.test(c.slug));
let out = `# Practice content gaps\n\nMade by \`node scripts/practice-gaps.mjs\` on ${new Date().toISOString().slice(0, 10)}. Run it again after adding lessons.\n\n`;
out += `Each open week should give at least **20 minutes of practice a day, 5 days a week**. The practice area builds it from the lessons: quiz questions in lessons, glossary words (flashcards), and \`:::try\` tasks (hands-on). The daily set is about 12 items and older items come back with spaced repetition, so a week needs about **${NEED_ITEMS} different questions and flashcards**, plus **${NEED_TASKS} hands-on tasks**. Starting tests and final tests are not used for practice.\n\n`;
out += `How to fix a gap: add 3 to 5 more questions to a lesson's \`:::quiz\` block (each with \`answer\` and \`why\`), add glossary words (en + sw) in the front matter, or add a \`:::try\` block. Then load the course again with \`node scripts/load-content.mjs --apply\`.\n\n`;
const summary = [];
let detail = '';
for (const c of courses) {
  const weeks = await get(`course_weeks?select=id,week_number,title&course_id=eq.${c.id}&order=week_number`);
  const nodes = await get(`curriculum_nodes?select=id,title,external_id,week_id,lesson_type,content_status,blocks,glossary&course_id=eq.${c.id}`);
  const rows = [];
  for (const w of weeks) {
    const lessons = nodes.filter((n) => n.week_id === w.id && !['draft', 'archived'].includes(n.content_status) && n.lesson_type !== 'quiz');
    const per = lessons.map((n) => {
      const blocks = Array.isArray(n.blocks) ? n.blocks : [];
      const q = blocks.filter((b) => b.type === 'quiz' || b.type === 'practice').reduce((s, b) => s + (b.questions ?? []).filter((x) => x.answer).length, 0);
      const t = blocks.filter((b) => b.type === 'try').length;
      const g = (Array.isArray(n.glossary) ? n.glossary : []).filter((x) => x?.en && (x.sw || x.rw)).length;
      return { id: n.external_id ?? n.id, title: n.title, q, g, t };
    });
    const items = per.reduce((s, p) => s + p.q + p.g, 0);
    const tasks = per.reduce((s, p) => s + p.t, 0);
    // A week with only the final project and test: its practice is review of the earlier weeks.
    rows.push({ w, per, items, tasks, ok: !lessons.length || (items >= NEED_ITEMS && tasks >= NEED_TASKS), review: !lessons.length });
  }
  const gaps = rows.filter((r) => !r.ok);
  const review = rows.filter((r) => r.review).map((r) => r.w.week_number);
  summary.push(`| ${c.title} | ${rows.length} | ${rows.length - gaps.length}${review.length ? ` (week ${review.join(', ')}: final project and test, practice is review)` : ''} | ${gaps.length ? gaps.map((r) => r.w.week_number).join(', ') : '–'} |`);
  if (!gaps.length) continue;
  detail += `\n## ${c.title}\n`;
  for (const r of gaps) {
    const needQ = Math.max(0, NEED_ITEMS - r.items);
    const needT = Math.max(0, NEED_TASKS - r.tasks);
    detail += `\n### Week ${r.w.week_number}: ${r.w.title}\n\nHas ${r.items} questions and flashcards, ${r.tasks} hands-on tasks. **Needs ${[needQ && `${needQ} more questions or glossary words`, needT && `${needT} more hands-on task${needT > 1 ? 's' : ''}`].filter(Boolean).join(' and ')}.**\n\n| Lesson | Questions | Glossary words | Hands-on |\n|---|---|---|---|\n`;
    for (const p of r.per) detail += `| ${p.id} ${p.title} | ${p.q} | ${p.g} | ${p.t} |\n`;
  }
}
out += `| Course | Weeks | Weeks with enough | Weeks that need more |\n|---|---|---|---|\n${summary.join('\n')}\n${detail}`;
fs.writeFileSync(path.join(root, 'docs/practice-content-gaps.md'), out);
console.log(out.split('\n').slice(0, 14).join('\n'));
