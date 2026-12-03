import { NextResponse } from 'next/server';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { meetAccess, roomName } from '@/lib/portal/meet';

/**
 * Entry to a booked session's private room, for its learner and its facilitator only, at any time from
 * approval until an hour after the end. The AI tutor never joins: it only enters rooms it is sent to.
 */
export async function POST(request: Request) {
  const { id, as } = (await request.json().catch(() => ({}))) as { id?: string; as?: string };
  const a = await meetAccess(id, as);
  if ('error' in a) return NextResponse.json({ error: a.error }, { status: a.status });
  if (!a.isFac && !a.isLearner) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  const b = a.booking;
  if (b.status !== 'approved') return NextResponse.json({ error: 'This session is not approved.' }, { status: 403 });
  if (Date.now() > new Date(b.starts_at).getTime() + (b.duration_minutes + 60) * 60_000) return NextResponse.json({ error: 'This session has ended.' }, { status: 403 });

  const { LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret, LIVEKIT_URL: serverUrl } = process.env;
  if (!key || !secret || !serverUrl) return NextResponse.json({ error: 'Sessions are not set up yet.' }, { status: 500 });
  await new RoomServiceClient(serverUrl, key, secret).createRoom({ name: roomName(b.id), emptyTimeout: 300, maxParticipants: 4 });
  const token = new AccessToken(key, secret, { identity: a.isFac ? `facilitator-${b.id}` : a.user.id, name: a.isFac ? a.fac!.name : a.learnerName, ttl: '15m' });
  // canUpdateOwnMetadata: so a facilitator who records can say so to everyone in the room.
  token.addGrant({ room: roomName(b.id), roomJoin: true, canPublish: true, canSubscribe: true, canUpdateOwnMetadata: true });
  return NextResponse.json({ token: await token.toJwt(), serverUrl });
}
