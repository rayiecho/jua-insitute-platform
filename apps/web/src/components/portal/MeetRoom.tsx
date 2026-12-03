'use client';

import '@livekit/components-styles';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import { btn } from './styles';

/** A private video session inside Jua: camera, microphone, screen sharing and chat. */
export function MeetRoom({ id, title, sub, back }: { id: string; title: string; sub: string; back: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<{ token: string; serverUrl: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function join() {
    setBusy(true);
    setError('');
    const res = await fetch('/api/meet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) ?? {};
    setBusy(false);
    if (!res?.ok) return setError(data.error ?? 'We could not open the room. Check your internet and try again.');
    setRoom(data);
  }

  if (room)
    return (
      <div className="overflow-hidden rounded-3xl bg-ink" data-lk-theme="default" style={{ height: 'calc(100vh - 11rem)', minHeight: 420 }}>
        <LiveKitRoom serverUrl={room.serverUrl} token={room.token} connect audio video onDisconnected={() => router.push(back)} onMediaDeviceFailure={() => setError('Your camera or microphone could not start. You can still listen, and use the chat.')} style={{ height: '100%' }}>
          <VideoConference />
        </LiveKitRoom>
      </div>
    );
  return (
    <div className="mx-auto max-w-lg rounded-[2rem] border border-border bg-white p-10 text-center">
      <h1 className="font-serif text-2xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-ink/65">{sub}</p>
      <button type="button" onClick={join} disabled={busy} className={`${btn} mt-6`}>
        {busy ? 'Opening…' : 'Enter the room'}
      </button>
      {error && <p className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      <p className="mt-6 text-xs text-ink/50">Your browser will ask to use your camera and microphone. The session is private and is not recorded.</p>
    </div>
  );
}
