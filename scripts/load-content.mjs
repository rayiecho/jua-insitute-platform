#!/usr/bin/env node
// Loads hub lessons written as files (content/courses/<course>/**/lesson.md, format in
// docs/LESSON_CONTENT_SPEC.md) into the database, so writing a lesson never means
// touching code.
//
//   node scripts/load-content.mjs                    check every lesson, change nothing
//   node scripts/load-content.mjs --apply            load reviewed/live lessons
//   node scripts/load-content.mjs --apply --include-drafts
//   node scripts/load-content.mjs --apply --include-drafts --course slug-a,slug-b   only these courses
//                                                    also load drafts (only staff see them)
//
// Re-runnable: lessons are matched by their `id`, so running it again updates them.
// With --apply, the older lessons in each week that hub lessons now fill are removed
// (course.yml says which course; weeks with no hub lessons are left alone).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(REPO, 'content', 'courses');
const PUBLIC_MEDIA = path.join(REPO, 'apps', 'web', 'public', 'lesson-media');
const args = new Set(process.argv.slice(2));
const APPLY = args.has('--apply');
const DRAFTS = args.has('--include-drafts');
// --course a,b  only these course folders (so loading a new programme never touches the others).
const ONLY = (() => {
  const i = process.argv.indexOf('--course');
  return i > 0 && process.argv[i + 1] ? new Set(process.argv[i + 1].split(',')) : null;
})();

// Pictures drawn in code by the lesson page (components/lesson/diagrams.tsx).
export const DIAGRAMS = new Set(['parts-of-a-computer', 'keyboard-main-keys', 'window-buttons', 'browser-parts', 'search-results']);
// :::practice is a bank of extra questions for the practice area only: never shown in the lesson.
const BLOCK_TYPES = new Set(['video', 'text', 'illustration', 'tip', 'warning', 'try', 'code', 'quiz', 'practice', 'tutor', 'results', 'share']);
// Google Workspace simulators (drive/docs/sheets/slides/calendar/forms) load now; until each is built,
// the lesson shows "This practice is being built".
const TRY_TYPES = new Set(['label-the-parts', 'mouse-practice', 'typing-trainer', 'file-explorer-sim', 'browser-sim', 'spot-the-scam', 'email-sim', 'project', 'drive-sim', 'docs-sim', 'sheets-sim', 'slides-sim', 'calendar-sim', 'forms-sim', 'phone-security-sim', 'pc-fix-sim', 'phone-sim', 'money-sim', 'ai-chat-sim', 'listen-sim', 'speak-sim', 'sentence-builder', 'word-match', 'dictation', 'writing-box', 'code-editor', 'sheet-sim', 'form-sim']);

// Picture and video blocks are plain "name: value" lines whose values are free sentences
// (they may contain colons), so they are read line by line rather than as YAML.
function keyLines(text) {
  const out = {};
  let last = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^([a-z_]+):\s?(.*)$/);
    if (m) out[(last = m[1])] = m[2].trim();
    else if (last && line.trim()) out[last] += ` ${line.trim()}`;
  }
  return out;
}

const problems = [];
const warnings = [];

function parseLesson(file, prefix) {
  const dir = path.dirname(file);
  const rel = path.relative(CONTENT, file).replace(/\\/g, '/');
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) return problems.push(`${rel}: no frontmatter`), null;
  const meta = YAML.parse(fm[1]);
  for (const k of ['id', 'title', 'goal', 'status']) if (meta[k] == null) problems.push(`${rel}: frontmatter is missing "${k}"`);
  if (!['draft', 'reviewed', 'live'].includes(meta.status)) problems.push(`${rel}: status must be draft, reviewed or live`);

  const blocks = [];
  const lines = raw.slice(fm[0].length).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^:::([a-z]+)\s*$/);
    if (!open) continue;
    const type = open[1];
    const body = [];
    for (i++; i < lines.length && lines[i].trim() !== ':::'; i++) body.push(lines[i]);
    if (i >= lines.length) problems.push(`${rel}: block :::${type} is never closed`);
    if (!BLOCK_TYPES.has(type)) {
      problems.push(`${rel}: unknown block type :::${type}`);
      continue;
    }
    const text = body.join('\n').trim();
    const where = `${rel} (:::${type} #${blocks.length + 1})`;
    let data;
    try {
      data = ['try', 'quiz', 'practice', 'results'].includes(type) ? YAML.parse(text) : ['video', 'illustration'].includes(type) ? keyLines(text) : { text };
    } catch (e) {
      problems.push(`${where}: not valid YAML: ${e.message.split('\n')[0]}`);
      continue;
    }
    if (type === 'quiz' || type === 'practice') blocks.push({ type, questions: data });
    else if (type === 'try') {
      // A practice block names its simulator in its own `type:` field.
      const { type: sim, ...rest } = data ?? {};
      // A capstone hand-in (:::try with type: submission) becomes an assignment block with named
      // fields, marked by a facilitator (components/lesson/CapstoneForm.tsx).
      if (sim === 'submission') {
        const fields = (rest.fields ?? []).map((f) => ({ id: String(f.id), label: String(f.label), kind: String(f.kind), required: f.required !== false, ...(f.options ? { options: f.options.map(String) } : {}), ...(f.multiple ? { multiple: true } : {}) }));
        const kinds = new Set(['text', 'long_text', 'long_text_or_upload', 'choice', 'upload', 'link_or_upload']);
        for (const f of fields) if (!kinds.has(f.kind)) problems.push(`${where}: field "${f.id}" has unknown kind "${f.kind}"`);
        if (!fields.length) problems.push(`${where}: a submission needs fields`);
        blocks.push({ type: 'assignment', id: `${meta.id}-capstone`, title: meta.title, instructions: rest.instructions ?? '', submit: ['text', 'file', 'link'], files: 'any', max_score: rest.max_score ?? 10, capstone: true, fields });
        continue;
      }
      if (!TRY_TYPES.has(sim)) problems.push(`${where}: practice type "${sim}" is not one of ${[...TRY_TYPES].join(', ')}`);
      blocks.push({ type, sim, ...rest });
    } else if (type === 'results' && data?.type) {
      // A placement result says type: placement; kept as result_type so it stays a results block.
      const { type: kind, ...rest } = data;
      blocks.push({ type, result_type: kind, ...rest });
    } else blocks.push({ type, ...data });
  }

  for (const b of blocks) {
    const where = `${rel} (:::${b.type})`;
    if (b.type === 'video' && b.script) {
      const scriptFile = path.join(dir, b.script);
      if (!fs.existsSync(scriptFile)) problems.push(`${where}: video script ${b.script} not found`);
      else {
        // The narration doubles as the "read instead" text under the video.
        const script = fs.readFileSync(scriptFile, 'utf8').replace(/\r\n/g, '\n');
        b.transcript = [...script.matchAll(/^Narration:\s*(.+)$/gm)].map((m) => m[1].trim());
        if (!b.transcript.length) problems.push(`${where}: ${b.script} has no Narration lines`);
      }
    }
    if (b.type === 'illustration' || (b.type === 'try' && b.image)) {
      const src = b.type === 'try' ? b.image : b.src;
      if (!src) { problems.push(`${where}: no src`); continue; }
      if (b.type === 'illustration' && !b.alt) problems.push(`${where}: every picture needs alt text`);
      const base = path.basename(src).replace(/\.[a-z]+$/i, '');
      const found = ['webp', 'png', 'jpg', 'jpeg', 'svg'].map((e) => path.join(dir, 'images', `${base}.${e}`)).find((p) => fs.existsSync(p));
      const media = {};
      if (found) {
        media.url = `/lesson-media/${prefix}/${meta.id}/${path.basename(found)}`;
        media.file = found;
      } else if (DIAGRAMS.has(base)) media.diagram = base;
      else {
        media.missing = true;
        warnings.push(`${where}: picture "${base}" not made yet (a placeholder shows until it is added)`);
      }
      if (b.type === 'try') b.imageMedia = media;
      else Object.assign(b, media);
    }
    // Images a code-editor lesson uses (start.assets, e.g. "images/bread.jpg"): from the lesson's
    // images folder or the course's assets folder, published with the lesson under the same name.
    if (b.type === 'try' && Array.isArray(b.start?.assets)) {
      b.start.assets = b.start.assets.map((name) => {
        const rel = String(name);
        const found = [path.join(dir, rel), path.join(dir, 'images', path.basename(rel)), path.join(dir, '..', '..', 'assets', rel)].find((x) => fs.existsSync(x));
        if (!found) warnings.push(`${where}: asset "${rel}" not found`);
        return found ? { name: rel, url: `/lesson-media/${prefix}/${meta.id}/${path.basename(found)}`, file: found } : { name: rel, url: null };
      });
    }
    // Sample photos a practice can attach (ai-chat-sim multimodal): published with the lesson.
    if (b.type === 'try' && Array.isArray(b.start?.sample_photos)) {
      b.start.sample_photos = b.start.sample_photos.map((name) => {
        const base = path.basename(String(name)).replace(/\.[a-z]+$/i, '');
        const found = ['webp', 'png', 'jpg', 'jpeg'].map((e) => path.join(dir, 'images', `${base}.${e}`)).find((x) => fs.existsSync(x));
        if (!found) warnings.push(`${where}: sample photo "${base}" not made yet`);
        return found ? { name: base, url: `/lesson-media/${prefix}/${meta.id}/${path.basename(found)}`, file: found } : { name: base, url: null };
      });
    }
    if (b.type === 'quiz' || b.type === 'practice') {
      if (!Array.isArray(b.questions) || !b.questions.length) problems.push(`${where}: no questions`);
      for (const [qi, q] of (b.questions ?? []).entries()) {
        const w = `${where} question ${qi + 1}`;
        if (!q.q || !Array.isArray(q.options) || q.options.length < 2) problems.push(`${w}: needs q and at least 2 options`);
        else if (q.answer !== 'none' && !q.options.map(String).includes(String(q.answer))) problems.push(`${w}: answer "${q.answer}" is not one of the options`);
        if (q.answer !== 'none' && !q.why) warnings.push(`${w}: no "why" explanation`);
      }
    }
  }
  return { meta, blocks, dir, rel };
}

function plainText(lesson) {
  const out = [`Goal: ${lesson.meta.goal}`];
  for (const b of lesson.blocks) {
    if (['text', 'tip', 'warning'].includes(b.type)) out.push(b.type === 'text' ? b.text : `${b.type.toUpperCase()}: ${b.text}`);
    if (b.type === 'try') out.push(`PRACTICE (${b.sim}): ${b.instructions ?? ''}`);
    if (b.type === 'quiz') for (const q of b.questions) out.push(`QUESTION: ${q.q} Options: ${q.options.join(' / ')}`);
  }
  return out.join('\n\n');
}

function collect() {
  const courses = [];
  for (const c of fs.readdirSync(CONTENT, { withFileTypes: true })) {
    if (ONLY && !ONLY.has(c.name)) continue;
    // Folders starting with _ (like _template) are examples, never loaded.
    if (!c.isDirectory() || c.name.startsWith('_')) continue;
    const cfgFile = path.join(CONTENT, c.name, 'course.yml');
    if (!fs.existsSync(cfgFile)) { warnings.push(`content/courses/${c.name}: no course.yml, skipped`); continue; }
    const cfg = YAML.parse(fs.readFileSync(cfgFile, 'utf8'));
    const lessons = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name === 'lesson.md') {
          const l = parseLesson(p, cfg.slug_prefix);
          if (l) lessons.push(l);
        }
      }
    };
    walk(path.join(CONTENT, c.name));
    const ids = new Map();
    for (const l of lessons) {
      if (ids.has(l.meta.id)) problems.push(`Lesson id ${l.meta.id} is used twice: ${ids.get(l.meta.id)} and ${l.rel}`);
      ids.set(l.meta.id, l.rel);
    }
    courses.push({ name: c.name, cfg, lessons });
  }
  return courses;
}

// ---------------------------------------------------------------- database (service role)
function env() {
  const file = path.join(REPO, 'apps', 'web', '.env.local');
  const vars = fs.existsSync(file)
    ? Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^"|"$/g, '')]))
    : {};
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? vars.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? vars.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase URL / service role key not found');
  return { url, key };
}

async function db(method, pathAndQuery, body, prefer = 'return=representation') {
  const { url, key } = env();
  const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: prefer },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${pathAndQuery.split('?')[0]}: ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

// Pictures ship with the website (apps/web/public/lesson-media), cached by Cloudflare.
function copyMedia(l, cfg) {
  for (const b of l.blocks) {
    for (const ph of b.type === 'try' ? [...(Array.isArray(b.start?.sample_photos) ? b.start.sample_photos : []), ...(Array.isArray(b.start?.assets) ? b.start.assets : [])] : []) {
      if (!ph.file) continue;
      const dest = path.join(PUBLIC_MEDIA, cfg.slug_prefix, l.meta.id, path.basename(ph.file));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(ph.file, dest);
      delete ph.file;
    }
    const media = b.type === 'try' ? b.imageMedia : b;
    if (media?.file) {
      const dest = path.join(PUBLIC_MEDIA, cfg.slug_prefix, l.meta.id, path.basename(media.file));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(media.file, dest);
      delete media.file;
    }
  }
}

async function load(course) {
  const { cfg } = course;
  let [target] = await db('GET', `courses?select=id,title&slug=eq.${cfg.target_course}`);
  // A new course: created from the course: block of course.yml, hidden until staff make it live.
  if (!target) {
    const c = cfg.course;
    if (!c?.title || !c?.description) throw new Error(`Course "${cfg.target_course}" not found, and course.yml has no course: block (title, description) to create it`);
    [target] = await db('POST', 'courses', { slug: cfg.target_course, title: c.title, tagline: c.tagline ?? null, description: c.description, difficulty_level: c.difficulty ?? 'Beginner', status: 'hidden' });
    console.log(`  created course "${c.title}" (${cfg.target_course}), hidden until you make it live`);
  }
  const weeks = await db('GET', `course_weeks?select=id,week_number,title,summary,is_final_assessment&course_id=eq.${target.id}&order=week_number`);
  const weekByNumber = new Map(weeks.map((w) => [w.week_number, w]));
  const isFinal = (title) => /capstone|final project/i.test(title ?? '');
  // Weeks the course file names but the database does not have yet are created.
  for (const [no, w] of Object.entries(cfg.weeks ?? {})) {
    const n = Number(no);
    if (!w?.title) continue;
    // A week that exists takes the course file's title and summary, even before it has lessons
    // (new weeks are placeholders until their lessons are written).
    const have = weekByNumber.get(n);
    if (have && (have.title !== w.title || (have.summary ?? '') !== (w.summary ?? '') || !!have.is_final_assessment !== isFinal(w.title))) {
      if (APPLY) await db('PATCH', `course_weeks?id=eq.${have.id}`, { title: w.title, summary: w.summary ?? '', is_final_assessment: isFinal(w.title) }, 'return=minimal');
      console.log(`  week ${n} ${APPLY ? 'renamed' : 'would be renamed'}: ${have.title} → ${w.title}`);
      have.title = w.title;
      have.summary = w.summary ?? '';
      continue;
    }
    if (have) continue;
    const [created] = await db('POST', 'course_weeks', { course_id: target.id, week_number: n, title: w.title, summary: w.summary ?? '', is_final_assessment: isFinal(w.title) }, 'return=representation');
    weekByNumber.set(n, created);
    console.log(`  week ${n} created: ${w.title}`);
  }

  const chosen = course.lessons.filter((l) => DRAFTS || ['reviewed', 'live'].includes(l.meta.status));
  const skipped = course.lessons.length - chosen.length;
  console.log(`\n${target.title}: loading ${chosen.length} lesson(s)${skipped ? `, skipping ${skipped} draft(s) (use --include-drafts)` : ''}`);

  const filledWeeks = new Set();
  for (const l of chosen) {
    const n = Number(l.meta.week ?? 0);
    const weekNo = cfg.weeks?.[n]?.into_week ?? n;
    const week = weekByNumber.get(weekNo);
    if (!week) throw new Error(`${l.rel}: week ${weekNo} does not exist in ${target.title}`);
    filledWeeks.add(weekNo);
    const wcfg = cfg.weeks?.[weekNo];
    if (wcfg?.title && (week.title !== wcfg.title)) {
      await db('PATCH', `course_weeks?id=eq.${week.id}`, { title: wcfg.title, summary: wcfg.summary ?? '', is_final_assessment: isFinal(wcfg.title) }, 'return=minimal');
      week.title = wcfg.title;
      console.log(`  week ${weekNo} renamed: ${wcfg.title}`);
    }

    if (!approved) approved = new Map((await db('GET', 'curriculum_nodes?select=external_id,content_status&external_id=not.is.null')).map((r) => [r.external_id, r.content_status]));
    // A lesson edited in Admin → Content studio belongs to the studio now: the file never overwrites it.
    if (!studioOwned) studioOwned = new Set((await db('GET', 'curriculum_nodes?select=external_id&external_id=not.is.null&studio_edited_at=not.is.null').catch(() => [])).map((r) => r.external_id));
    if (studioOwned.has(l.meta.id)) {
      console.log(`  ↷ ${l.meta.id}  edited in the content studio: left as it is`);
      continue;
    }
    copyMedia(l, cfg);
    const folder = path.basename(l.dir).replace(/^lesson-\d+-/, '');
    const tutor = l.blocks.filter((b) => b.type === 'tutor').map((b) => b.text).join('\n\n');
    const row = {
      external_id: l.meta.id,
      course_id: target.id,
      week_id: week.id,
      title: l.meta.title,
      slug: `${cfg.slug_prefix}-${folder}`,
      sequence_order: Number(l.meta.order ?? 0),
      lesson_type: l.meta.type === 'assessment' ? 'quiz' : 'video',
      goal: l.meta.goal,
      duration_min: l.meta.duration_min ?? null,
      // An approval given in admin (reviewed/live) is never undone by reloading a file that says draft.
      content_status: l.meta.status === 'draft' && ['reviewed', 'live'].includes(approved.get(l.meta.id)) ? approved.get(l.meta.id) : l.meta.status,
      blocks: l.blocks.filter((b) => b.type !== 'tutor'),
      glossary: l.meta.glossary ?? [],
      tutor_notes: tutor || null,
      markdown_content: plainText(l),
    };
    await db('POST', 'curriculum_nodes?on_conflict=external_id', row, 'resolution=merge-duplicates,return=minimal');
    console.log(`  ✓ ${l.meta.id}  ${l.meta.title}  [${l.meta.status}]`);
  }

  // Archive the older lessons in the weeks the hub lessons now fill: out of the weeks and hidden,
  // but kept, so learners' old submissions and completions are not lost.
  for (const weekNo of filledWeeks) {
    const week = weekByNumber.get(weekNo);
    const old = await db('GET', `curriculum_nodes?select=id,slug&week_id=eq.${week.id}&external_id=is.null`);
    if (!old.length) continue;
    const ids = old.map((o) => o.id).join(',');
    await db('PATCH', `enrollments?last_viewed_node_id=in.(${ids})`, { last_viewed_node_id: null }, 'return=minimal');
    await db('PATCH', `curriculum_nodes?id=in.(${ids})`, { week_id: null, content_status: 'draft' }, 'return=minimal');
    console.log(`  week ${weekNo}: archived ${old.length} older lesson(s): ${old.map((o) => o.slug).join(', ')}`);
  }

  // `last_week: N` ends the course there: later weeks (old placeholders) are removed. Their lessons
  // are archived like above, not deleted, so old submissions and completions are kept.
  if (cfg.last_week) {
    for (const week of weeks.filter((w) => w.week_number > Number(cfg.last_week))) {
      const old = await db('GET', `curriculum_nodes?select=id,slug&week_id=eq.${week.id}`);
      if (old.length) {
        const ids = old.map((o) => o.id).join(',');
        await db('PATCH', `enrollments?last_viewed_node_id=in.(${ids})`, { last_viewed_node_id: null }, 'return=minimal');
        await db('PATCH', `curriculum_nodes?id=in.(${ids})`, { week_id: null, content_status: 'draft' }, 'return=minimal');
      }
      // Nothing may still point at the week: live classes and placement results lose the link.
      await db('PATCH', `class_sessions?week_id=eq.${week.id}`, { week_id: null }, 'return=minimal');
      await db('PATCH', `enrollment_applications?recommended_week_id=eq.${week.id}`, { recommended_week_id: null }, 'return=minimal');
      await db('DELETE', `course_weeks?id=eq.${week.id}`, null, 'return=minimal');
      console.log(`  week ${week.week_number} (${week.title}): removed${old.length ? `, ${old.length} placeholder lesson(s) archived` : ''}`);
    }
  }
}

let approved = null; // external_id → current status in the database
let studioOwned = null; // external_ids edited in the content studio
// ---------------------------------------------------------------- listening audio (English)
// Every audio_text (and role-play script line) is spoken once with Deepgram and kept as an mp3
// in apps/web/public/lesson-media/<prefix>/audio/, named by a hash of voice + text, so it is only
// made again when the words change. Lines with a Kenya version, "(Kenya: …)", get two files.
// Without a Deepgram key the lesson still works: the phone's own voice reads the text.
import crypto from 'node:crypto';
const VOICE = 'aura-2-thalia-en';
function deepgramKey() {
  for (const f of [path.join(REPO, 'apps', 'agent', '.env.local'), path.join(REPO, 'apps', 'web', '.env.local')]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, 'utf8').match(/^DEEPGRAM_API_KEY\s*=\s*"?([^"\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.DEEPGRAM_API_KEY ?? null;
}
const versions = (t) => {
  const m = /^(.*?)\s*\(Kenya:\s*(.*?)\)\s*$/.exec(t);
  return m ? { rw: m[1], ke: m[2] } : { rw: t, ke: null };
};
async function speakFile(text, prefix, key) {
  const hash = crypto.createHash('sha1').update(`${VOICE}\n${text}`).digest('hex').slice(0, 16);
  const dir = path.join(PUBLIC_MEDIA, prefix, 'audio');
  const file = path.join(dir, `${hash}.mp3`);
  const url = `/lesson-media/${prefix}/audio/${hash}.mp3`;
  if (fs.existsSync(file)) return url;
  if (!key) return null;
  for (let i = 0; i < 3; i++) {
    const res = await fetch(`https://api.deepgram.com/v1/speak?model=${VOICE}&encoding=mp3`, {
      method: 'POST',
      headers: { Authorization: `Token ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    }).catch(() => null);
    if (res?.ok) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return url;
    }
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  warnings.push(`audio for "${text.slice(0, 40)}" could not be made (the phone's voice will read it)`);
  return null;
}
async function addAudio(courses) {
  const key = deepgramKey();
  let made = 0;
  for (const c of courses) {
    for (const l of c.lessons) {
      for (const b of l.blocks) {
        if (b.type !== 'try') continue;
        const voice = async (o) => {
          const t = String(o.audio_text ?? '').replace(/^\((fast|muted)\)\s*/i, '');
          // A stage direction in brackets, e.g. "(You see the person's lips moving…)", is shown, not spoken.
          if (/^\(.*\)$/.test(t.trim()) && t !== '(same audio)') {
            o.audio_note = t.trim().slice(1, -1);
            return;
          }
          const v = versions(t);
          o.audio_url = await speakFile(v.rw, c.cfg.slug_prefix, key);
          if (v.ke) o.audio_url_ke = await speakFile(v.ke, c.cfg.slug_prefix, key);
          made++;
        };
        if (b.audio_text) await voice(b);
        let prev = null;
        for (const it of [...(b.items ?? []), ...(b.questions ?? [])]) {
          if (it.audio_text === '(same audio)' && prev) {
            it.audio_url = prev.audio_url;
            it.audio_url_ke = prev.audio_url_ke;
            continue;
          }
          if (it.audio_text) {
            await voice(it);
            prev = it;
          }
        }
        if (Array.isArray(b.script)) {
          b.script_audio = [];
          b.script_audio_ke = [];
          for (const line of b.script) {
            const t = String(line).replace(/^\((fast|muted)\)\s*/i, '');
            if (/^\(.*\)$/.test(t.trim()) || /^\.\.\.$/.test(t.trim()) || /^\(muted\)/i.test(line)) {
              b.script_audio.push(null);
              b.script_audio_ke.push(null);
              continue;
            }
            const v = versions(t);
            b.script_audio.push(await speakFile(v.rw, c.cfg.slug_prefix, key));
            b.script_audio_ke.push(v.ke ? await speakFile(v.ke, c.cfg.slug_prefix, key) : null);
            made++;
          }
        }
      }
    }
  }
  if (made) console.log(`Audio: ${made} listening item(s) ready${key ? '' : ' (no Deepgram key: the phone will read them aloud)'}`);
}

const courses = collect();
await addAudio(courses);
for (const c of courses) console.log(`${c.name}: ${c.lessons.length} lesson file(s) → ${c.cfg.target_course}`);
for (const w of warnings) console.log(`  note: ${w}`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s) to fix before loading:`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
if (args.has('--dump')) {
  // Local preview only (the dev page /dev/lessons reads this file; it is git-ignored).
  const out = [];
  for (const c of courses)
    for (const l of c.lessons) {
      copyMedia(l, c.cfg);
      out.push({ id: l.meta.id, title: l.meta.title, goal: l.meta.goal, status: l.meta.status, week: l.meta.week, glossary: l.meta.glossary ?? [], blocks: l.blocks });
    }
  fs.writeFileSync(path.join(REPO, 'apps', 'web', '.dev-lessons.json'), JSON.stringify(out, null, 1));
  console.log(`\nWrote ${out.length} lessons to apps/web/.dev-lessons.json for local preview.`);
  process.exit(0);
}
if (!APPLY) {
  console.log('\nAll lesson files are valid. Nothing was changed (add --apply to load them).');
  process.exit(0);
}
for (const c of courses) await load(c);
console.log('\nDone.');
