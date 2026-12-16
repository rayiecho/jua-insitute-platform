import { getDb } from '@/lib/db/d1';
import { internalAllowed, replay } from '@/lib/db/internal';

/**
 * POST { table, calls: [[method, args], …] }  or  { rpc, args }  or  { batch: [ …those… ] }
 * → the same { data, error, count } the Supabase client gave. For Jua's own back-end programs only.
 */
export async function POST(request: Request) {
  if (!(await internalAllowed(request))) return new Response('Forbidden', { status: 403 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: { message: 'Bad request', code: '400' } }, { status: 400 });
  const db = await getDb();
  const one = async (q: Record<string, unknown>) => {
    try {
      const r = await replay(db, q);
      return { data: r.data, error: r.error, count: r.count };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : String(e), code: '400' }, count: null };
    }
  };
  if (Array.isArray(body.batch)) {
    const out = [];
    for (const q of body.batch.slice(0, 50)) out.push(await one(q as Record<string, unknown>));
    return Response.json({ batch: out });
  }
  return Response.json(await one(body));
}
