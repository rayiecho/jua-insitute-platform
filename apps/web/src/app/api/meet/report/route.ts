import { NextResponse } from 'next/server';
import { RoomServiceClient } from 'livekit-server-sdk';
import { rateLimited } from '@/lib/auth/guards';
import { makeReport, meetAccess, roomName } from '@/lib/portal/meet';

/** Writes the session report: by itself when the last person leaves ({ auto: true }), or when someone asks for it. */
export async function POST(request: Request) {
  if (await rateLimited(request, 'meet-report', 10, 60_000)) return NextResponse.json({ error: 'Please wait a minute.' }, { status: 429 });
  const { id, as, auto } = (await request.json().catch(() => ({}))) as { id?: string; as?: string; auto?: boolean };
  const a = await meetAccess(id, as);
  if ('error' in a) return NextResponse.json({ error: a.error }, { status: a.status });
  if (auto) {
    const { LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret, LIVEKIT_URL: url } = process.env;
    const me = a.isFac ? `facilitator-${a.booking.id}` : a.user.id;
    const inside = key && secret && url ? await new RoomServiceClient(url, key, secret).listParticipants(roomName(a.booking.id)).catch(() => []) : [];
    if (inside.some((p) => p.identity !== me)) return NextResponse.json({ ok: true, message: 'The session is still going on.' });
  }
  const r = await makeReport(a);
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.message }, { status: auto ? 200 : 409 });
}
