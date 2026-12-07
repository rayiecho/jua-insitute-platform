/** Once a day at 07:00 Kenya time (04:00 UTC): run the web app's access jobs. */
interface Env {
  SITE: string;
  CRON_SECRET: string;
}

async function run(env: Env) {
  const res = await fetch(`${env.SITE}/api/cron/access`, { headers: { authorization: `Bearer ${env.CRON_SECRET}` } });
  const body = await res.text();
  console.log('access jobs', res.status, body.slice(0, 300));
  return { status: res.status, body };
}

export default {
  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    ctx.waitUntil(run(env));
  },
  // Nothing public here.
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
