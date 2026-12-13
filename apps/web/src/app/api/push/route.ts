import { NextResponse } from 'next/server';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { mayLearn } from '@/lib/learnerGate';
import { pushToUsers } from '@/lib/push';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Turn pop-up notifications on for this device (save its push subscription), off, or send a test. */
export async function POST(request: Request) {
  if (await rateLimited(request, 'push', 20, 60_000)) return bad('Too many requests.', 429);
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  if (!(await mayLearn())) return bad('Alerts are for admitted learners.', 403);
  const b = (await request.json().catch(() => ({}))) as { action?: string; endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  const endpoint = String(b.endpoint ?? '').slice(0, 800);
  const admin = createAdminClient();
  if (b.action === 'unsubscribe') {
    if (endpoint) await admin.from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', user.id);
    return NextResponse.json({ ok: true });
  }
  if (b.action === 'test') {
    const r = await pushToUsers(admin, [user.id], { title: 'Alerts are on', body: 'This is how Jua will tell you about new lessons, resources and messages.', url: '/dashboard' });
    return NextResponse.json({ ok: true, sent: r.sent });
  }
  // A real push service address, and the two keys the browser gave (base64url).
  if (!/^https:\/\/[^\s]+$/.test(endpoint)) return bad('This device did not give a valid address.');
  const p256dh = String(b.keys?.p256dh ?? ''), auth = String(b.keys?.auth ?? '');
  if (!/^[\w-]{80,100}$/.test(p256dh) || !/^[\w-]{16,30}$/.test(auth)) return bad('This device did not give valid keys.');
  const { error } = await admin
    .from('push_subscriptions')
    .upsert({ user_id: user.id, endpoint, p256dh, auth, user_agent: (request.headers.get('user-agent') ?? '').slice(0, 200), failures: 0 }, { onConflict: 'endpoint' });
  if (error) return bad('Alerts could not be turned on yet. Please try again later.', 500);
  return NextResponse.json({ ok: true });
}
