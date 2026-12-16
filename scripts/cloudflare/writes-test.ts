// Write tests for the D1 client on a throwaway local copy (never on live data):
//   npx tsx scripts/cloudflare/writes-test.ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { makeClient, type Executor, type Row } from '../../apps/web/src/lib/db/query';

const REPO = path.resolve(__dirname, '..', '..');
const file = path.join(os.tmpdir(), `jua-writes-${Date.now()}.sqlite`);
const sqlite = new DatabaseSync(file);
sqlite.exec(fs.readFileSync(path.join(REPO, 'packages', 'd1', 'schema.sql'), 'utf8'));
const exec: Executor = {
  async all(sql, params) {
    return sqlite.prepare(sql).all(...(params as never[])) as Row[];
  },
  async run(sql, params) {
    const rows = sqlite.prepare(sql).all(...(params as never[])) as Row[];
    return { changes: rows.length, rows };
  },
};
const db = makeClient(exec);
let fails = 0;
const check = (name: string, ok: boolean, info?: unknown) => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}${ok ? '' : ` → ${JSON.stringify(info)}`}`);
  if (!ok) fails++;
};

async function main() {
  // insert + returning + defaults (id, created_at, booleans, json)
  const ins = await db.from('platform_users').insert({ email: 'a@example.com', first_name: 'Achieng', last_name: 'O' }).select('id, email, created_at').single();
  check('insert returns the row with an id and time', !ins.error && /^[0-9a-f-]{36}$/.test(String((ins.data as Row)?.id)) && Boolean((ins.data as Row)?.created_at), ins);
  const uid = (ins.data as Row).id as string;

  // unique violation → 23505
  const dup = await db.from('platform_users').insert({ id: uid, email: 'b@example.com', first_name: 'B', last_name: 'B' });
  check('duplicate gives code 23505', dup.error?.code === '23505', dup.error);

  // insert without select → data null, no error
  const course = await db.from('courses').insert({ slug: 'test-course', title: 'Test course', description: 'A test', status: 'live' }).select('id').single();
  const cid = (course.data as Row).id as string;
  const plain = await db.from('enrollments').insert({ user_id: uid, course_id: cid });
  check('insert without select: data null', plain.data === null && !plain.error, plain);

  // update + count + returning
  const up = await db.from('platform_users').update({ first_name: 'Achieng A' }, { count: 'exact' }).eq('id', uid).select('first_name');
  check('update returns rows and count', up.count === 1 && (up.data as Row[])[0]?.first_name === 'Achieng A', up);

  // upsert on a unique target (update path), and ignoreDuplicates
  const k = 'test_key';
  await db.from('app_integrations').upsert({ key: k, value: { a: 1 } });
  await db.from('app_integrations').upsert({ key: k, value: { a: 2, list: [1, 2] } });
  const got = await db.from('app_integrations').select('value').eq('key', k).single();
  check('upsert updates json', JSON.stringify((got.data as Row)?.value) === JSON.stringify({ a: 2, list: [1, 2] }), got);
  await db.from('app_integrations').upsert({ key: k, value: { a: 3 } }, { ignoreDuplicates: true });
  const kept = await db.from('app_integrations').select('value').eq('key', k).single();
  check('upsert ignoreDuplicates keeps the old row', JSON.stringify((kept.data as Row)?.value) === JSON.stringify({ a: 2, list: [1, 2] }), kept);

  // upsert with onConflict on a composite unique
  const node = await db.from('curriculum_nodes').insert({ course_id: cid, slug: 'n1', title: 'Lesson 1', lesson_type: 'lesson', sequence_order: 1, markdown_content: 'Hello' }).select('id').single();
  const nid = (node.data as Row)?.id as string;
  check('insert a lesson', Boolean(nid), node);
  const a1 = await db.from('lesson_completions').upsert({ user_id: uid, node_id: nid }, { onConflict: 'user_id,node_id' });
  const a2 = await db.from('lesson_completions').upsert({ user_id: uid, node_id: nid }, { onConflict: 'user_id,node_id' });
  const n = await db.from('lesson_completions').select('*', { count: 'exact', head: true }).eq('user_id', uid);
  check('composite upsert keeps one row', !a1.error && !a2.error && n.count === 1, { a1: a1.error, a2: a2.error, n });

  // booleans and arrays round trip
  const memIns = await db.from('tutor_learner_memory').insert({ user_id: uid, programme_slug: 'it-program', weak_topics: ['files', 'folders'], strong_topics: [] });
  if (memIns.error) console.log('    memory insert error:', memIns.error.message);
  const mem = await db.from('tutor_learner_memory').select('weak_topics, strong_topics, attendance').eq('user_id', uid).single();
  check('arrays come back as arrays, defaults applied', Array.isArray((mem.data as Row)?.weak_topics) && (mem.data as Row)?.attendance === 0, mem);

  // many rows in one insert (more than D1's 100 values per statement)
  const bad = await db.from('page_views').insert({ path: '/x', visitor_id: 'v', no_such_column: 1 });
  check('unknown column is an error (PGRST204)', bad.error?.code === 'PGRST204', bad.error);
  const many = Array.from({ length: 120 }, (_, i) => ({ path: `/p/${i}`, visitor_id: `vt-${uid}` }));
  const pv = await db.from('page_views').insert(many);
  const cnt = await db.from('page_views').select('id', { count: 'exact', head: true }).eq('visitor_id', `vt-${uid}`);
  check('120 rows in one insert', !pv.error && cnt.count === 120, { e: pv.error, cnt });

  // in() with more than 100 values
  const ids = (await db.from('page_views').select('id').eq('visitor_id', `vt-${uid}`)).data as Row[];
  const big = await db.from('page_views').select('id', { count: 'exact', head: true }).in('id', ids.map((r) => r.id));
  check('in() with 120 values', big.count === 120, big);

  // delete with count
  const del = await db.from('page_views').delete({ count: 'exact' }).eq('visitor_id', `vt-${uid}`).lt('path', '/p/5');
  check('delete with count', !del.error && (del.count ?? 0) > 0, del);

  // single on no rows → PGRST116 error; maybeSingle → null
  const none = await db.from('courses').select('id').eq('slug', 'nope').single();
  const maybe = await db.from('courses').select('id').eq('slug', 'nope').maybeSingle();
  check('single with no row is an error (PGRST116)', none.error?.code === 'PGRST116', none.error);
  check('maybeSingle with no row is null', maybe.data === null && !maybe.error, maybe);

  // time filters agree whatever the input format
  const t1 = await db.from('platform_users').select('id').gte('created_at', '2000-01-01T00:00:00+00:00');
  check('time filter with +00:00 input', (t1.data as Row[]).length >= 1, t1);

  sqlite.close();
  fs.rmSync(file, { force: true });
  console.log(fails ? `${fails} failed` : 'all write tests pass');
  process.exit(fails ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
