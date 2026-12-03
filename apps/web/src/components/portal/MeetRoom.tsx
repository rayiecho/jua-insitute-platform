'use client';

import '@livekit/components-styles';
import './meet.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RoomEvent } from 'livekit-client';
import { LiveKitRoom, VideoConference, useLocalParticipant, useParticipants } from '@livekit/components-react';
import { LogoMark } from '@/components/brand/Logo';
import { btn, btnGhost } from './styles';

type As = 'learner' | 'facilitator';

/**
 * Turns what this person says into written notes: their own microphone only, while it is on, in pieces
 * cut at a pause. Silent pieces are never sent. `flushRef` sends the last piece when they leave.
 */
function useNotes(id: string, as: As, on: boolean, flushRef: React.RefObject<() => Promise<void>>) {
  const { localParticipant, isMicrophoneEnabled, microphoneTrack } = useLocalParticipant();
  const media = isMicrophoneEnabled ? microphoneTrack?.track?.mediaStreamTrack : undefined;
  useEffect(() => {
    if (!on || !media || typeof MediaRecorder === 'undefined') return;
    let stopped = false;
    const ctx = new AudioContext();
    const stream = new MediaStream([media]);
    const meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(meter);
    const buf = new Float32Array(meter.fftSize);
    const pending = new Set<Promise<unknown>>();
    let rec: MediaRecorder | null = null;
    let began = 0;
    let voiced = 0;
    let quietSince = 0;

    const piece = () => {
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const at = Date.now();
      began = at;
      voiced = 0;
      r.ondataavailable = (e) => chunks.push(e.data);
      const done = new Promise<void>((ok) => {
        r.onstop = () => {
          if (voiced >= 4) {
            const f = new FormData();
            f.append('id', id);
            f.append('as', as);
            f.append('at', String(at));
            f.append('audio', new Blob(chunks, { type: r.mimeType }));
            const send = async (n = 0): Promise<void> => {
              const res = await fetch('/api/meet/notes', { method: 'POST', body: f }).catch(() => null);
              if ((!res || res.status >= 500 || res.status === 429) && n < 2) {
                await new Promise((t) => setTimeout(t, 3000 * (n + 1)));
                return send(n + 1);
              }
            };
            void send().finally(ok);
          } else ok();
        };
      });
      pending.add(done);
      void done.finally(() => pending.delete(done));
      r.start();
      rec = r;
    };
    piece();
    const tick = setInterval(() => {
      meter.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
      const now = Date.now();
      if (rms > 0.012) {
        voiced++;
        quietSince = now;
      }
      const long = now - began;
      // Cut at a pause after 12 seconds, and at 28 seconds whatever happens.
      if (!stopped && ((long > 12_000 && now - quietSince > 600) || long > 28_000)) {
        rec?.stop();
        piece();
      }
    }, 100);
    const finish = async () => {
      if (!stopped) {
        stopped = true;
        clearInterval(tick);
        if (rec?.state === 'recording') rec.stop();
      }
      await Promise.race([Promise.all([...pending]), new Promise((t) => setTimeout(t, 12_000))]);
    };
    flushRef.current = finish;
    return () => {
      void finish().finally(() => ctx.close().catch(() => {}));
    };
  }, [on, media, id, as, flushRef, localParticipant]);
}

/** Facilitator only: records this tab and everyone's voice to a file on their own computer. */
function RecordButton({ title }: { title: string }) {
  const { localParticipant, microphoneTrack } = useLocalParticipant();
  const [on, setOn] = useState(false);
  const [error, setError] = useState('');
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  async function start() {
    setError('');
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include' } as DisplayMediaStreamOptions);
      if (!confirm('Everyone in the room will see that you are recording. Has everyone agreed?')) {
        screen.getTracks().forEach((t) => t.stop());
        return;
      }
      // The others' voices come from the tab; our own from the microphone.
      const ctx = new AudioContext();
      const mix = ctx.createMediaStreamDestination();
      if (screen.getAudioTracks().length) ctx.createMediaStreamSource(new MediaStream(screen.getAudioTracks())).connect(mix);
      const mic = microphoneTrack?.track?.mediaStreamTrack;
      if (mic) ctx.createMediaStreamSource(new MediaStream([mic])).connect(mix);
      const type = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(new MediaStream([...screen.getVideoTracks(), ...mix.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 1_200_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
        a.download = `Jua session - ${title.replace(/[^\w ]+/g, '').slice(0, 50)} - ${new Date().toISOString().slice(0, 10)}.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
        screen.getTracks().forEach((t) => t.stop());
        void ctx.close();
        void localParticipant.setAttributes({ recording: '' }).catch(() => {});
        stop.current = null;
        setOn(false);
      };
      stop.current = () => rec.state !== 'inactive' && rec.stop();
      screen.getVideoTracks()[0].addEventListener('ended', () => stop.current?.());
      await localParticipant.setAttributes({ recording: 'yes' });
      rec.start(5000);
      setOn(true);
      if (!screen.getAudioTracks().length) setError('The others’ voices are not being recorded: start again, choose this tab and tick “Also share tab audio”.');
    } catch (e) {
      if ((e as Error).name !== 'NotAllowedError') setError('Recording works in Chrome or Edge on a computer.');
    }
  }
  return (
    <>
      <button type="button" onClick={() => (on ? stop.current?.() : start())} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${on ? 'bg-red-600 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}>
        {on ? '■ Stop and save' : '● Record'}
      </button>
      {error && <span className="text-xs text-gold">{error}</span>}
    </>
  );
}

function Bar({ title, as, notes }: { title: string; as: As; notes: boolean }) {
  const people = useParticipants({ updateOnlyOn: [RoomEvent.ParticipantAttributesChanged, RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.ConnectionStateChanged] });
  const recording = people.some((p) => p.attributes?.recording === 'yes');
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 px-5 py-3 text-white">
      <LogoMark className="h-9 w-9" />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate font-serif text-lg font-semibold">{title}</p>
        <p className="text-xs text-gold">
          Jua Institute · {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
        </p>
      </div>
      {recording && (
        <span role="status" className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
          ● This session is being recorded
        </span>
      )}
      {notes && <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold text-gold">Notes are on</span>}
      {as === 'facilitator' && <RecordButton title={title} />}
    </div>
  );
}

function Inside({ id, as, title, notes, flushRef, problem }: { id: string; as: As; title: string; notes: boolean; flushRef: React.RefObject<() => Promise<void>>; problem: string }) {
  useNotes(id, as, notes, flushRef);
  return (
    <div className="flex h-full flex-col">
      <Bar title={title} as={as} notes={notes} />
      {problem && <p className="bg-red-700 px-5 py-2 text-sm font-semibold text-white">{problem}</p>}
      <div className="min-h-0 flex-1">
        <VideoConference />
      </div>
    </div>
  );
}

/** A private video session inside Jua: camera, microphone, screen sharing, chat, written notes and recording. */
export function MeetRoom({ id, as, title, sub, back, meet }: { id: string; as: As; title: string; sub: string; back: string; meet?: string | null }) {
  const router = useRouter();
  const [room, setRoom] = useState<{ token: string; serverUrl: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [notes, setNotes] = useState(true);
  const [ending, setEnding] = useState(false);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  async function join() {
    setBusy(true);
    setError('');
    const res = await fetch('/api/meet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, as }) }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) ?? {};
    setBusy(false);
    if (!res?.ok) return setError(data.error ?? 'We could not open the room. Check your internet and try again.');
    setRoom(data);
  }

  const left = useCallback(async () => {
    setEnding(true);
    // The last words first, then the report (written only when the last person has left).
    await flushRef.current().catch(() => {});
    await fetch('/api/meet/report', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, as, auto: true }) }).catch(() => {});
    router.push(back);
    router.refresh();
  }, [id, as, back, router]);

  if (ending)
    return (
      <div className="mx-auto max-w-lg rounded-[2rem] border border-border bg-white p-10 text-center">
        <LogoMark className="mx-auto h-16 w-16 animate-pulse" />
        <p className="mt-4 font-serif text-xl font-semibold text-ink">Finishing your session…</p>
        <p className="mt-2 text-ink/65">The notes are being saved and the report is being written. It will come to your email.</p>
      </div>
    );
  if (room)
    return (
      <div className="jua-meet overflow-hidden rounded-3xl bg-ink" data-lk-theme="default" style={{ height: 'calc(100vh - 10rem)', minHeight: 460 }}>
        <LiveKitRoom serverUrl={room.serverUrl} token={room.token} connect audio video options={{ adaptiveStream: true, dynacast: true }} onConnected={() => setProblem('')} onDisconnected={() => void left()} onMediaDeviceFailure={() => setProblem('Your camera or microphone could not start. Allow them in your browser (the icon by the web address), and close other apps that use the camera. You can still listen and use the chat.')} style={{ height: '100%' }}>
          <Inside id={id} as={as} title={title} notes={notes} flushRef={flushRef} problem={problem} />
        </LiveKitRoom>
      </div>
    );
  return (
    <div className="mx-auto max-w-lg rounded-[2rem] border border-border bg-white p-10 text-center">
      <LogoMark className="mx-auto mb-4 h-16 w-16" />
      <h1 className="font-serif text-2xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-ink/65">{sub}</p>
      <label className="mt-6 flex items-start gap-3 rounded-2xl bg-card p-4 text-left text-sm text-ink/80">
        <input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#E8A93C]" />
        <span>
          <b className="text-ink">Make written notes of what I say.</b> Your words become text, and a report comes by email to the learner and the facilitator. Your voice is not kept. Untick to stay out of the notes.
        </span>
      </label>
      <button type="button" onClick={join} disabled={busy} className={`${btn} mt-6`}>
        {busy ? 'Opening…' : 'Enter the room'}
      </button>
      {meet && (
        <a href={meet} target="_blank" rel="noreferrer" className={`${btnGhost} ml-3`}>
          Use Google Meet instead
        </a>
      )}
      {error && <p className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      <p className="mt-6 text-xs text-ink/50">You can enter now. The other person joins at the session time. Your browser will ask to use your camera and microphone. The room is private. If the facilitator records, everyone sees it.</p>
    </div>
  );
}
