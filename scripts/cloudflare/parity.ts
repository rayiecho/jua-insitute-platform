// The parity check: the same real queries run on Supabase and on the D1 client (a local SQLite copy
// of the same data), and the results compared field by field.
//   npx tsx scripts/cloudflare/parity.ts <data dir> [--reload]
// Run from apps/web (for @supabase/supabase-js). Exit code 1 if any query differs.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient } from '@supabase/supabase-js';
import { makeClient, type Executor, type Row } from '../../apps/web/src/lib/db/query';

const REPO = path.resolve(__dirname, '..', '..');
const dataDir = process.argv[2];
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(REPO, 'apps', 'web', '.env.local'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);

// ---------------------------------------------------------------- the local D1 copy
const file = path.join(dataDir, '..', 'local.sqlite');
const fresh = process.argv.includes('--reload') || !fs.existsSync(file);
if (fresh && fs.existsSync(file)) fs.rmSync(file);
const sqlite = new DatabaseSync(file);
const exec: Executor = {
  async all(sql, params) {
    return sqlite.prepare(sql).all(...(params as never[])) as Row[];
  },
  async run(sql, params) {
    const rows = sqlite.prepare(sql).all(...(params as never[])) as Row[];
    return { changes: rows.length, rows };
  },
};
const d1 = makeClient(exec);

async function load() {
  sqlite.exec(fs.readFileSync(path.join(REPO, 'packages', 'd1', 'schema.sql'), 'utf8'));
  let n = 0;
  for (const f of fs.readdirSync(dataDir).filter((x) => x.endsWith('.json'))) {
    const rows = JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')) as Row[];
    if (!rows.length) continue;
    const { error } = await d1.from(f.replace(/\.json$/, '')).insert(rows);
    if (error) throw new Error(`${f}: ${error.message}`);
    n += rows.length;
  }
  console.log(`loaded ${n} rows into the local D1 copy`);
}

// ---------------------------------------------------------------- comparing
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
function norm(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(norm);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Row).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, norm(x)]));
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v)) {
    const d = new Date(v);
    return isNaN(d.getTime()) ? v : d.toISOString();
  }
  return v;
}
type Q = (db: typeof d1 | typeof sb) => PromiseLike<{ data: unknown; error: unknown; count?: number | null }>;

async function main() {
  if (fresh) await load();
  const first = <T,>(t: string) => (JSON.parse(fs.readFileSync(path.join(dataDir, `${t}.json`), 'utf8')) as T[])[0];
  const U = (first<Row>('enrollments')?.user_id as string) ?? '';
  const C = (first<Row>('courses')?.id as string) ?? '';
  const email = (first<Row>('inbox_emails')?.to_address as string) ?? 'x@example.com';
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const courseIds = (JSON.parse(fs.readFileSync(path.join(dataDir, 'courses.json'), 'utf8')) as Row[]).slice(0, 4).map((c) => c.id as string);

  const cases: [string, Q][] = [
    ['plain select, filter, order', (db) => db.from('courses').select('id, slug, title, status').eq('status', 'live').order('title')],
    ['inner join + filter on joined column', (db) => db.from('enrollments').select('course_id, last_viewed_at, course:courses!inner(id, title, status)').eq('user_id', U).eq('course.status', 'live').order('last_viewed_at', { ascending: false, nullsFirst: false })],
    ['nested joins (3 levels)', (db) => db.from('lesson_completions').select('user_id, node_id, completed_at, node:curriculum_nodes(title, slug, lesson_type, course_id, week:course_weeks(week_number), course:courses(title, status))').order('completed_at', { ascending: false }).limit(15)],
    ['count only', (db) => db.from('curriculum_nodes').select('id', { count: 'exact', head: true }).eq('course_id', C)],
    ['count with neq', (db) => db.from('curriculum_nodes').select('id', { count: 'exact', head: true }).neq('content_status', 'draft')],
    ['join many-to-one, order, limit', (db) => db.from('class_sessions').select('id, scheduled_start, duration_minutes, status, course:courses(title)').order('scheduled_start', { ascending: false }).limit(5)],
    ['or()', (db) => db.from('inbox_emails').select('id, subject, to_address, from_address').or(`to_address.eq.${email},from_address.eq.${email}`).order('created_at', { ascending: false }).limit(5)],
    ['in()', (db) => db.from('programme_tutors').select('programme_slug, name, status, playbook_version').in('status', ['certified', 'live']).order('programme_slug')],
    ['star + join', (db) => db.from('bookings').select('*, facilitator:facilitators(name, role)').order('starts_at', { ascending: false }).limit(10)],
    ['is null', (db) => db.from('platform_users').select('id, email, first_name').is('archived_at', null).order('created_at')],
    ['not is null', (db) => db.from('curriculum_nodes').select('id, external_id').not('external_id', 'is', null).order('id').limit(10)],
    ['count + gte on time', (db) => db.from('page_views').select('id', { count: 'exact', head: true }).gte('created_at', since)],
    ['one-to-many join', (db) => db.from('courses').select('id, title, weeks:course_weeks(id, week_number)').order('title').order('week_number', { referencedTable: 'weeks' }).limit(3)],
    ['count inside join', (db) => db.from('class_sessions').select('id, seats:class_session_enrollments(count)').order('id').limit(5)],
    ['maybeSingle json', (db) => db.from('app_integrations').select('key, value').eq('key', 'programme').maybeSingle()],
    ['order by two columns', (db) => db.from('course_weeks').select('id, course_id, week_number, title').order('course_id').order('week_number').limit(30)],
    ['range', (db) => db.from('page_views').select('id, path, created_at').order('created_at').order('id').range(10, 19)],
    ['ilike', (db) => db.from('platform_users').select('id, email').ilike('email', '%a%').order('email')],
    ['not like', (db) => db.from('curriculum_nodes').select('id, slug').not('slug', 'like', 'itf-%').order('slug').limit(10)],
    ['in() on joined column + nested', (db) => db.from('lesson_completions').select('node_id, node:curriculum_nodes!inner(title, course_id, course:courses(title))').in('node.course_id', courseIds).order('node_id').limit(20)],
    ['booleans', (db) => db.from('tutor_exam_runs').select('id, passed, total, certified, model').order('created_at', { ascending: false }).limit(10)],
    ['arrays and json', (db) => db.from('tutor_learner_memory').select('user_id, weak_topics, strong_topics, recall').limit(5)],
    ['lte + order desc nulls', (db) => db.from('class_sessions').select('id, scheduled_start').lte('scheduled_start', new Date().toISOString()).order('scheduled_start', { ascending: false }).limit(5)],
    ['single by slug', (db) => db.from('courses').select('id, slug, title').eq('slug', 'it-program').single()],
    ['empty in()', (db) => db.from('courses').select('id').in('id', [])],
  ];

  let bad = 0;
  for (const [name, fn] of cases) {
    let a: Awaited<ReturnType<Q>> | null = null;
    for (let i = 0; i < 6 && !a; i++) {
      try {
        a = await fn(sb);
      } catch {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    const b = await fn(d1);
    const ea = a?.error ? String((a.error as { message?: string }).message) : null;
    const eb = b.error ? String((b.error as { message?: string }).message) : null;
    const same = JSON.stringify(norm(a?.data)) === JSON.stringify(norm(b.data)) && (a?.count ?? null) === (b.count ?? null) && Boolean(ea) === Boolean(eb);
    if (same) console.log(`  ok   ${name}`);
    else {
      bad++;
      if (process.argv.includes('--verbose')) console.log(`SUPABASE ${JSON.stringify(a?.data)}\nD1 ${JSON.stringify(b.data)}`);
      console.log(`  DIFF ${name}\n    supabase: ${JSON.stringify(norm(a?.data)).slice(0, 300)} count=${a?.count} err=${ea}\n    d1:       ${JSON.stringify(norm(b.data)).slice(0, 300)} count=${b.count} err=${eb}`);
    }
  }
  console.log(bad ? `${bad} of ${cases.length} differ` : `all ${cases.length} queries match`);
  process.exit(bad ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
