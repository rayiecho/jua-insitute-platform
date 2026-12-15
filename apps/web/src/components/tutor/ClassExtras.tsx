'use client';

import { useState } from 'react';
import { ParticipantKind } from 'livekit-client';
import { useRemoteParticipants } from '@livekit/components-react';

/** After a class or AI tutor session: 1-5 stars and "what was confusing?" (1-2 stars raise a flag for review). */
export function RatingCard({ room, courseId, onDone }: { room: string | null; courseId?: string; onDone: () => void }) {
  const [stars, setStars] = useState(0);
  const [confusing, setConfusing] = useState('');
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!stars) return onDone();
    setBusy(true);
    await fetch('/api/tutor-rating', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room, stars, confusing, courseId }) }).catch(() => undefined);
    onDone();
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-6 text-center">
      <p className="font-serif text-2xl font-semibold text-ink">How was this session?</p>
      <div className="flex justify-center gap-2" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setStars(n)} className={`text-4xl transition ${n <= stars ? 'text-gold' : 'text-ink/20 hover:text-gold/60'}`}>
            ★
          </button>
        ))}
      </div>
      <textarea value={confusing} onChange={(e) => setConfusing(e.target.value)} rows={3} maxLength={1000} placeholder="What was confusing? (optional)" className="rounded-2xl border-2 border-border p-3 text-sm outline-none focus:border-gold" />
      <div className="flex justify-center gap-3">
        <button type="button" onClick={send} disabled={busy} className="rounded-full bg-gold px-6 py-2.5 font-semibold text-ink disabled:opacity-50">
          {stars ? 'Send' : 'Skip'}
        </button>
      </div>
    </main>
  );
}

/** The human host's controls in a live class: mute or remove a participant, take over from the tutor, end the class. */
export function HostPanel({ room }: { room: string }) {
  const people = useRemoteParticipants().filter((p) => p.kind === ParticipantKind.STANDARD);
  const [paused, setPaused] = useState(false);
  const [msg, setMsg] = useState('');
  const act = async (action: string, identity?: string) => {
    const r = await fetch('/api/class-host', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room, action, identity }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setMsg(d.message ?? d.error ?? (r?.ok ? 'Done.' : 'That did not work.'));
    if (r?.ok && (action === 'takeover' || action === 'handback')) setPaused(action === 'takeover');
  };
  return (
    <div className="border-t border-border bg-ink px-4 py-3 text-sm text-white">
      <div className="flex flex-wrap items-center gap-2">
        <b className="mr-2 text-gold">Host</b>
        <button type="button" onClick={() => act(paused ? 'handback' : 'takeover')} className="rounded-full bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20">
          {paused ? 'Hand back to the tutor' : 'Take over from the tutor'}
        </button>
        <button type="button" onClick={() => confirm('End the class for everyone?') && act('end')} className="rounded-full bg-red-600 px-3 py-1.5 font-semibold hover:bg-red-700">
          End class
        </button>
        {msg && <span className="text-white/70">{msg}</span>}
      </div>
      {people.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {people.map((p) => (
            <li key={p.identity} className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-3 pr-1">
              {p.name || 'Learner'}
              <button type="button" onClick={() => act('mute', p.identity)} className="rounded-full bg-white/15 px-2 py-0.5 text-xs hover:bg-white/25">
                Mute
              </button>
              <button type="button" onClick={() => confirm(`Remove ${p.name || 'this learner'} from the class?`) && act('remove', p.identity)} className="rounded-full bg-white/15 px-2 py-0.5 text-xs hover:bg-red-600">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
