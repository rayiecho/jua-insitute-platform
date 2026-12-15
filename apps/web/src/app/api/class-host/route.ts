import { NextResponse } from 'next/server';
import { DataPacket_Kind, RoomServiceClient, TrackSource } from 'livekit-server-sdk';
import { requireAdmin } from '@/lib/auth/guards';

/**
 * The human host of a live class (staff: Learning & support, facilitators, Tutor Coaches, the super admin):
 * mute a learner, remove a disruptive participant, take over from the AI tutor and hand back, end the class.
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const { denied } = await requireAdmin(['learning', 'facilitator', 'tutor_coach']);
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { room?: string; action?: string; identity?: string };
  const room = String(b.room ?? '');
  if (!/^class-[0-9a-f-]{36}$/.test(room)) return bad('Not a class room.');
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  if (!url || !key || !secret) return bad('LiveKit is not configured.', 500);
  const rsc = new RoomServiceClient(url, key, secret);
  const identity = String(b.identity ?? '');
  const encoder = new TextEncoder();

  switch (b.action) {
    case 'mute': {
      // Stop the learner's microphone and lock it again (they can still raise a hand).
      const p = await rsc.getParticipant(room, identity).catch(() => null);
      if (!p) return bad('That participant is not in the class.', 404);
      for (const t of p.tracks.filter((t) => t.source === TrackSource.MICROPHONE)) await rsc.mutePublishedTrack(room, identity, t.sid, true).catch(() => undefined);
      await rsc.updateParticipant(room, identity, undefined, { canPublish: true, canSubscribe: true, canPublishData: true, canPublishSources: [TrackSource.CAMERA] }).catch(() => undefined);
      return NextResponse.json({ ok: true, message: `${p.name || 'The learner'} is muted.` });
    }
    case 'remove': {
      await rsc.removeParticipant(room, identity).catch(() => undefined);
      return NextResponse.json({ ok: true, message: 'Removed from the class.' });
    }
    case 'takeover':
    case 'handback': {
      // The tutor listens on the "host" topic (apps/agent/src/classroom.ts).
      await rsc.sendData(room, encoder.encode(JSON.stringify({ action: b.action === 'takeover' ? 'pause' : 'resume' })), DataPacket_Kind.RELIABLE, { topic: 'host' }).catch(() => undefined);
      return NextResponse.json({ ok: true, message: b.action === 'takeover' ? 'You have the class: the tutor is quiet until you hand it back.' : 'Handed back to the tutor.' });
    }
    case 'end': {
      const all = await rsc.listParticipants(room).catch(() => []);
      await Promise.all(all.map((p) => rsc.removeParticipant(room, p.identity).catch(() => undefined)));
      await rsc.deleteRoom(room).catch(() => undefined);
      return NextResponse.json({ ok: true, message: 'The class has ended.' });
    }
  }
  return bad('Unknown action.');
}
