/**
 * The web app's scheduled jobs, and Jua's monitor:
 *  - once a day at 07:00 Kenya time (04:00 UTC): access jobs and the AI tutors' daily check (/api/cron/access);
 *  - every hour: booking reminders, a day and an hour before (/api/cron/hourly);
 *  - every night at 01:00 UTC (04:00 Kenya time): a backup of the database (/api/cron/backup);
 *  - every 10 minutes: are the website, learning app, staff site, database and media answering? And problems
 *    learners hit in the learning app are emailed, grouped (/api/cron/issues);
 *
 * Problems are emailed to the staff Gmail by the email worker (service binding MAILER), so alerts
 * still go out when the website itself is down. A page must fail twice in a row before an alert (a failed job alerts at once);
 * while it stays broken the alert repeats every 6 hours, and an "all clear" follows when it recovers.
 * State is kept in the table monitor_state (D1).
 */
interface Env {
  SITE: string;
  CRON_SECRET: string;
  DB: D1Database;
  MAILER: { fetch(input: string, init?: RequestInit): Promise<Response> };
}
type D1Database = { prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown>; all<T>(): Promise<{ results: T[] }> } } };

const DAILY = '0 4 * * *';
const NIGHTLY = '0 1 * * *';
const HOURLY = '0 * * * *';
const REPEAT_MS = 6 * 3600_000;

type Result = { key: string; ok: boolean; detail: string };

async function job(env: Env, path: string): Promise<Result> {
  try {
    const res = await fetch(`${env.SITE}${path}`, { headers: { authorization: `Bearer ${env.CRON_SECRET}` }, signal: AbortSignal.timeout(110_000) });
    const body = await res.text();
    console.log(path, res.status, body.slice(0, 300));
    return { key: `job ${path}`, ok: res.status < 500, detail: `HTTP ${res.status}: ${body.slice(0, 300)}` };
  } catch (e) {
    return { key: `job ${path}`, ok: false, detail: `no answer: ${e instanceof Error ? e.message : String(e)}` };
  }
}

async function page(key: string, url: string, check?: (body: string) => string | null): Promise<Result> {
  const t = Date.now();
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Jua monitor' }, signal: AbortSignal.timeout(20_000), redirect: 'manual' });
    const body = res.status < 400 ? await res.text() : '';
    const problem = res.status >= 400 ? `HTTP ${res.status}` : check ? check(body) : null;
    return { key, ok: !problem, detail: problem ?? `fine in ${Date.now() - t} ms` };
  } catch (e) {
    return { key, ok: false, detail: `no answer after ${Date.now() - t} ms: ${e instanceof Error ? e.message : String(e)}` };
  }
}

/** Claude's credit (and the AI safety net), from /api/cron/ai-status. */
async function aiStatus(env: Env): Promise<Result> {
  const key = 'AI help (Claude credit)';
  try {
    const res = await fetch(`${env.SITE}/api/cron/ai-status`, { headers: { authorization: `Bearer ${env.CRON_SECRET}` }, signal: AbortSignal.timeout(20_000) });
    const b = (await res.json().catch(() => ({}))) as { ok?: boolean; problem?: string };
    if (res.status === 503 && b.problem) return { key, ok: false, detail: b.problem };
    return { key, ok: true, detail: `HTTP ${res.status}` };
  } catch {
    // The website checks report an unreachable site; this one is only about the credit.
    return { key, ok: true, detail: 'not checked' };
  }
}

function checks(env: Env): Promise<Result>[] {
  return [
    aiStatus(env),
    page('Website (juainstitute.tech)', 'https://juainstitute.tech/'),
    page('Learning app sign-in (elearn.)', 'https://elearn.juainstitute.tech/login'),
    page('Staff site sign-in (admins.)', 'https://admins.juainstitute.tech/admin/login'),
    page('Database (health check)', 'https://juainstitute.tech/api/health', (b) => {
      try {
        return (JSON.parse(b) as { db?: boolean }).db ? null : 'the database did not answer';
      } catch {
        return 'unexpected answer';
      }
    }),
    page('Videos and pictures (media.)', 'https://media.juainstitute.tech/lesson-videos/site/jua-intro.jpg'),
  ];
}

type State = { key: string; failing: number; fails: number; since: string | null; alerted_at: number | null };

async function record(env: Env, results: Result[]) {
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS monitor_state (key TEXT PRIMARY KEY, failing INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0, since TEXT, alerted_at INTEGER, detail TEXT)',
  ).bind().run();
  // The very first run says hello, which also proves alerts reach the staff inbox.
  const started = (await env.DB.prepare('SELECT key FROM monitor_state WHERE key = ?').bind('_started').all<{ key: string }>()).results.length > 0;
  if (!started) {
    const sent = await alert(env, 'Jua monitor is on', `From now on, every 10 minutes Jua checks the website, the learning app, the staff site, the database, the videos and the Claude credit, and every night it backs up the database.

If something stops working, an email like this one tells you what and since when. Nothing to do now.`);
    if (sent) await env.DB.prepare('INSERT INTO monitor_state (key, detail) VALUES (?, ?)').bind('_started', new Date().toISOString()).run();
  }
  const now = Date.now();
  const down: string[] = [];
  const up: string[] = [];
  for (const r of results) {
    const s = (await env.DB.prepare('SELECT * FROM monitor_state WHERE key = ?').bind(r.key).all<State>()).results[0];
    if (r.ok) {
      if (s?.alerted_at) up.push(`${r.key}: working again (it had been failing since ${s.since}).`);
      if (s?.failing || s?.fails) await env.DB.prepare('UPDATE monitor_state SET failing = 0, fails = 0, since = NULL, alerted_at = NULL, detail = ? WHERE key = ?').bind(r.detail, r.key).run();
      continue;
    }
    const fails = (s?.fails ?? 0) + 1;
    const since = s?.since ?? new Date(now).toISOString();
    // Pages must fail twice in a row (a blip is not a problem); a failed job is reported at once.
    const due = fails >= (r.key.startsWith('job ') ? 1 : 2) && (!s?.alerted_at || now - s.alerted_at > REPEAT_MS);
    if (due) down.push(`${r.key}: ${r.detail} (failing since ${since}).`);
    await env.DB.prepare(
      `INSERT INTO monitor_state (key, failing, fails, since, alerted_at, detail) VALUES (?, 1, ?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET failing = 1, fails = excluded.fails, since = excluded.since, alerted_at = excluded.alerted_at, detail = excluded.detail`,
    )
      .bind(r.key, fails, since, due ? now : (s?.alerted_at ?? null), r.detail)
      .run();
  }
  if (down.length) await alert(env, `Jua: ${down.length === 1 ? 'something is' : `${down.length} things are`} not working`, `The Jua monitor found a problem:\n\n${down.join('\n\n')}\n\nThis repeats every 6 hours while it lasts, and you get an "all clear" when it is fixed.`);
  if (up.length) await alert(env, 'Jua: all clear', `${up.join('\n\n')}\n\nNothing else needs doing.`);
}

async function alert(env: Env, subject: string, text: string): Promise<boolean> {
  const res = await env.MAILER.fetch('https://mailer/alert', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subject, text: `${text}\n\nJua monitor (apps/cron-worker), ${new Date().toUTCString()}` }) }).catch((e) => e as Error);
  if (res instanceof Response && res.ok) return true;
  console.error('alert not sent', res instanceof Response ? await res.text() : res.message);
  return false;
}

export default {
  async scheduled(event: { cron: string }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const work = async () => {
      const results: Result[] = [];
      if (event.cron === NIGHTLY) results.push(await job(env, '/api/cron/backup'));
      else if (event.cron === HOURLY) results.push(await job(env, '/api/cron/hourly'));
      else if (event.cron === DAILY) results.push(await job(env, '/api/cron/access'));
      else results.push(...(await Promise.all([...checks(env), job(env, '/api/cron/issues')])));
      await record(env, results);
    };
    ctx.waitUntil(work());
  },
  // Nothing public here.
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
