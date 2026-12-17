'use client';

import '@livekit/components-styles';
import { useEffect, useState } from 'react';
import { LiveKitRoom, RoomAudioRenderer } from '@livekit/components-react';
import { HostPanel, RatingCard } from './ClassExtras';
import { TutorSessionUI } from './TutorSessionUI';
import { ClassroomShell } from './ClassroomShell';
import { LearnerGate } from '@/components/learner/LearnerGate';
import { LogoMark } from '@/components/brand/Logo';
import type { Learner } from '@/lib/learner';

interface ConnectionDetails {
  token: string;
  serverUrl: string;
  /** A class taught by the programme's AI tutor with floor control: learners start muted, camera off. */
  floor?: boolean;
  host?: boolean;
  room?: string;
  /** The programme's AI tutor by name (Baraka, Neema…) when certified; null for Jua's general AI tutor. */
  tutor?: string | null;
}

// `learner` is optional so /session/[room] (a lower-level direct-join route)
// keeps working unchanged via its own LearnerGate; the lobby-driven /tutor
// flow passes an already-identified learner and skips straight to
// connecting. `onLeave` lets a caller (TutorLobby) return to its own "ready
// to join again?" screen instead of this component silently trying to
// reconnect on its own.
export function TutorSessionRoom({
  learner,
  courseId,
  onLeave,
  mode,
}: {
  learner?: Learner;
  courseId?: string;
  onLeave?: () => void;
  /** 'weekly': the learner's own minutes with the AI tutor this week, no booking. */
  mode?: 'weekly';
}) {
  if (learner) return <Connector learner={learner} courseId={courseId} onLeave={onLeave} mode={mode} />;
  return <LearnerGate>{(l) => <Connector learner={l} courseId={courseId} onLeave={onLeave} mode={mode} />}</LearnerGate>;
}

function Connector({ learner, courseId, onLeave, mode }: { learner: Learner; courseId?: string; onLeave?: () => void; mode?: 'weekly' }) {
  const [details, setDetails] = useState<ConnectionDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  // After a session: the rating card (then back to where the learner came from).
  const [rateRoom, setRateRoom] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    // Live classes are session-independent by design (see TutorLobby) —
    // identity is resolved server-side from firstName + email against
    // platform_users, not from a browser session or a client-supplied id.
    // courseId is only meaningful when the learner has more than one
    // enrollment — TutorLobby collects it via a program picker so the tutor
    // coaches on the program the learner actually means, instead of
    // guessing from whichever they touched most recently.
    fetch('/api/livekit-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName: learner.firstName, email: learner.email, courseId, mode }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          if (body.error === 'class_capacity_full') {
            throw new Error('The AI tutor is busy with other learners right now. Please try again in a few minutes.');
          }
          if (body.error === 'not_booked') throw new Error('Your AI tutor session opens 10 minutes before the time you booked. Book a time on this page if you have not yet.');
          if (body.error === 'week_used') throw new Error("You've used this month's time with the AI tutor. It opens again on the 1st of next month.");
          throw new Error(body.error ?? `Failed to fetch session token (${res.status})`);
        }
        return res.json() as Promise<ConnectionDetails>;
      })
      .then((data) => {
        if (!cancelled) setDetails(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to join session');
      });
    return () => {
      cancelled = true;
    };
  }, [learner.firstName, learner.email, courseId, mode]);

  if (rateRoom !== undefined) {
    return (
      <ClassroomShell>
        <RatingCard room={rateRoom} courseId={courseId} onDone={() => onLeave?.()} />
      </ClassroomShell>
    );
  }

  if (error) {
    return (
      <ClassroomShell>
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-6">
          <p className="text-sm text-red-600">{error}</p>
          {onLeave && (
            <button type="button" onClick={() => onLeave()} className="self-start text-sm font-semibold text-tan hover:text-ink">
              ← Back
            </button>
          )}
        </main>
      </ClassroomShell>
    );
  }

  if (!details) {
    return (
      <ClassroomShell>
        <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-5 px-6">
          <div className="animate-pulse">
            <LogoMark className="h-14 w-14" />
          </div>
          <p className="font-serif text-lg font-semibold text-ink">Hi {learner.firstName},</p>
          <p className="text-center text-sm text-ink/60">Your tutor will let you in shortly.</p>
          <button
            type="button"
            onClick={() => onLeave?.()}
            className="mt-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Hang up
          </button>
        </main>
      </ClassroomShell>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={details.serverUrl}
      token={details.token}
      connect
      // Floor control: the microphone is locked until the tutor gives the floor (TutorSessionUI turns it on).
      audio={!details.floor || Boolean(details.host)}
      video={!details.floor}
      onDisconnected={() => {
        // Staff hosts go straight back; learners rate the session first.
        if (details.host) onLeave?.();
        else setRateRoom(details.room ?? null);
        setDetails(null);
      }}
      onError={(err) => setError(err.message)}
      className="min-h-screen"
    >
      <TutorSessionUI learner={learner} floor={Boolean(details.floor) && !details.host} tutor={details.tutor ?? null} />
      {details.host && details.room?.startsWith('class-') && <HostPanel room={details.room} />}
      {/* Reverted the volume={1.6} boost (2026-08-19): setting a non-default
          volume switches livekit-client's playback onto a WebAudio
          AudioContext + gain-node path instead of a plain <audio> element,
          and confirmed live that produced total silence, not just louder
          audio — worse than the "too quiet" it was meant to fix. Volume is
          plain default (1.0, native <audio> element) until a safer way to
          boost it is confirmed working live before shipping again. */}
      <RoomAudioRenderer />
    </LiveKitRoom>
  );
}
