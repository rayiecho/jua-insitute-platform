import { NextResponse } from 'next/server';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { fullName, one } from '@/lib/portal/core';

/**
 * Entry to a booked session's private room, for its learner and its facilitator only, at any time from
 * approval until an hour after the end. The AI tutor never joins: it only enters rooms it is sent to.
 */
export async function POST(request: Request) {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { id, as } = (await request.json().catch(() => ({}))) as { id?: string; as?: 'learner' | 'facilitator' };
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  const { data: b } = await createAdminClient().from('bookings').select('id, user_id, starts_at, duration_minutes, status, kind, learner:platform_users(first_name, last_name), facilitator:facilitators(name, email, active)').eq('id', id).eq('kind', 'human').maybeSingle();
  const fac = b ? one(b.facilitator as unknown as { name: string; email: string; active: boolean } | { name: string; email: string; active: boolean }[]) : null;
  // Someone who is both (staff trying it out) enters as whichever page they came from.
  const facOk = Boolean(fac?.active && fac.email === (user.email ?? '').toLowerCase());
  const isLearner = b?.user_id === user.id;
  const isFac = facOk && !(as === 'learner' && isLearner);
  if (!b || (!isFac && !isLearner)) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  if (b.status !== 'approved') return NextResponse.json({ error: 'This session is not approved.' }, { status: 403 });
  const start = new Date(b.starts_at).getTime();
  const now = Date.now();
  if (now > start + (b.duration_minutes + 60) * 60_000) return NextResponse.json({ error: 'This session has ended.' }, { status: 403 });

  const { LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret, LIVEKIT_URL: serverUrl } = process.env;
  if (!key || !secret || !serverUrl) return NextResponse.json({ error: 'Sessions are not set up yet.' }, { status: 500 });
  const room = `meet-${b.id}`;
  await new RoomServiceClient(serverUrl, key, secret).createRoom({ name: room, emptyTimeout: 300, maxParticipants: 4 });
  const name = isFac ? fac!.name : fullName(one(b.learner as unknown as { first_name: string; last_name: string } | { first_name: string; last_name: string }[]) ?? {}) || 'Learner';
  const token = new AccessToken(key, secret, { identity: isFac ? `facilitator-${b.id}` : user.id, name, ttl: '15m' });
  token.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true });
  return NextResponse.json({ token: await token.toJwt(), serverUrl });
}
