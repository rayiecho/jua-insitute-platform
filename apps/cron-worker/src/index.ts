/**
 * The web app's scheduled jobs:
 *  - once a day at 07:00 Kenya time (04:00 UTC): access jobs and the AI tutors' daily check (/api/cron/access);
 *  - every hour: booking reminders, a day and an hour before (/api/cron/hourly).
 */
interface Env {
  SITE: string;
  CRON_SECRET: string;
}

const DAILY = '0 4 * * *';

async function run(env: Env, path: string) {
  const res = await fetch(`${env.SITE}${path}`, { headers: { authorization: `Bearer ${env.CRON_SECRET}` } });
  const body = await res.text();
  console.log(path, res.status, body.slice(0, 300));
  return { status: res.status, body };
}

export default {
  async scheduled(event: { cron: string }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    ctx.waitUntil(run(env, '/api/cron/hourly'));
    if (event.cron === DAILY) ctx.waitUntil(run(env, '/api/cron/access'));
  },
  // Nothing public here.
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
