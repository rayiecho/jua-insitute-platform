'use client';

import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { useDataChannel, useLocalParticipant } from '@livekit/components-react';

type QuizScreen = { type: 'quiz'; id: string; question: string; options: string[]; seconds?: number; reveal?: boolean; answer?: number; tally?: number[] };
type TeachingScreenState =
  | { type: 'code'; title: string; code: string; output: string | null; ranSuccessfully: boolean | null }
  | { type: 'slide'; title: string; points: string[] }
  | { type: 'picture'; url: string; caption: string }
  | QuizScreen;

// The "displaying screen while it is teaching... like in google meet" ask —
// the tutor (apps/agent/src/teaching-screen.ts) decides what to show and
// broadcasts it over a reliable data channel, exactly like
// SessionGuidePanel's shared-video and HandRaiseListener's hand-raise.
// Renders as the primary stage content in TutorSessionUI whenever active,
// the same way a real screen-share would.
export function useTeachingScreen(): TeachingScreenState | null {
  const [screen, setScreen] = useState<TeachingScreenState | null>(null);

  useDataChannel('teaching-screen', (msg) => {
    try {
      const parsed = JSON.parse(new TextDecoder().decode(msg.payload)) as TeachingScreenState;
      setScreen(parsed);
    } catch {
      // malformed payload — ignore, keep whatever was showing
    }
  });

  return screen;
}

export function TeachingScreen({ screen }: { screen: TeachingScreenState }) {
  if (screen.type === 'code') return <CodeScreen screen={screen} />;
  if (screen.type === 'picture') return <PictureScreen screen={screen} />;
  if (screen.type === 'quiz') return <QuizBoard key={screen.id + String(screen.reveal ?? '')} screen={screen} />;
  return <SlideScreen screen={screen} />;
}

/** A lesson picture, slowly drifting, with its caption. */
function PictureScreen({ screen }: { screen: Extract<TeachingScreenState, { type: 'picture' }> }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={screen.url} src={screen.url} alt={screen.caption} className="h-full w-full object-cover" style={{ animation: 'kb 18s ease-out both' }} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-6 pb-5 pt-16">
        <p className="text-lg font-semibold text-white sm:text-xl">{screen.caption}</p>
      </div>
      <style>{`@keyframes kb { from { transform: scale(1.02); } to { transform: scale(1.1) translateX(-1.5%); } }`}</style>
    </div>
  );
}

/** A quick quiz: every learner taps an answer on their own screen; the tutor reveals and reacts by name. */
function QuizBoard({ screen }: { screen: QuizScreen }) {
  const { localParticipant } = useLocalParticipant();
  const [mine, setMine] = useState<number | null>(null);
  const [others, setOthers] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(screen.seconds ?? 20);
  const { send } = useDataChannel('quiz-answer', (msg) => {
    try {
      const a = JSON.parse(new TextDecoder().decode(msg.payload)) as { id: string; option: number };
      const from = msg.from?.identity;
      if (a.id === screen.id && from) setOthers((o) => ({ ...o, [from]: a.option }));
    } catch {
      // ignore malformed answers
    }
  });
  useEffect(() => {
    if (screen.reveal) return;
    const t = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [screen.reveal]);
  const answered = Object.keys(others).length + (mine !== null ? 1 : 0);
  const choose = (i: number) => {
    if (mine !== null || screen.reveal) return;
    setMine(i);
    void send(new TextEncoder().encode(JSON.stringify({ id: screen.id, option: i, name: localParticipant?.name })), { reliable: true });
  };
  const total = screen.tally?.reduce((a, b) => a + b, 0) ?? 0;
  return (
    <div className="relative flex h-full w-full flex-col justify-center overflow-hidden bg-ink px-8 py-8 sm:px-14">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
      <div className="relative mx-auto w-full max-w-2xl">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          <span>Quick quiz</span>
          <span>{screen.reveal ? 'Answer' : mine !== null ? 'Answer sent ✓' : `${left}s · tap your answer`}</span>
        </div>
        <h2 className="mt-3 font-serif text-2xl font-semibold leading-snug text-white sm:text-3xl">{screen.question}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {screen.options.map((o, i) => {
            const right = screen.reveal && i === screen.answer;
            const wrongMine = screen.reveal && i === mine && i !== screen.answer;
            const n = screen.tally?.[i] ?? 0;
            return (
              <button
                key={i}
                type="button"
                onClick={() => choose(i)}
                disabled={screen.reveal || mine !== null}
                className={`relative overflow-hidden rounded-2xl border-2 px-5 py-4 text-left text-lg font-semibold transition ${right ? 'border-emerald-400 bg-emerald-500/20 text-white' : wrongMine ? 'border-red-400 bg-red-500/15 text-white' : i === mine ? 'border-gold bg-gold/25 text-white' : 'border-white/15 bg-white/5 text-white/90 hover:border-gold'}`}
              >
                {screen.reveal && total > 0 && <span className="absolute inset-y-0 left-0 bg-white/10" style={{ width: `${(n / total) * 100}%` }} />}
                <span className="relative flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold text-sm font-bold text-ink">{String.fromCharCode(65 + i)}</span>
                  <span className="flex-1">{o}</span>
                  {right && <span>✓</span>}
                  {screen.reveal && <span className="text-sm text-white/60">{n}</span>}
                </span>
              </button>
            );
          })}
        </div>
        {!screen.reveal && <p className="mt-4 text-sm text-white/60">{answered} answered so far</p>}
      </div>
    </div>
  );
}

/** The tutor asking a specific learner: shown to everyone; the named learner is told to unmute. */
export function useCallOn() {
  const [call, setCall] = useState<{ name: string; question: string; at: number } | null>(null);
  useDataChannel('call-on', (msg) => {
    try {
      setCall(JSON.parse(new TextDecoder().decode(msg.payload)) as { name: string; question: string; at: number });
    } catch {
      // ignore malformed messages
    }
  });
  useEffect(() => {
    if (!call) return;
    const t = setTimeout(() => setCall(null), 15000);
    return () => clearTimeout(t);
  }, [call]);
  return call;
}

export function CallOnBanner({ call, myName }: { call: { name: string; question: string }; myName?: string }) {
  const me = !!myName && myName.trim().toLowerCase() === call.name.toLowerCase();
  return (
    <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-4" style={{ animation: 'callon-in 0.4s ease-out both' }}>
      <div className={`max-w-xl rounded-2xl px-5 py-3 text-center shadow-xl ${me ? 'bg-gold text-ink ring-4 ring-gold/40' : 'bg-ink text-white'}`}>
        <p className="text-sm font-bold uppercase tracking-[0.18em]">{me ? `Your turn, ${call.name}!` : `${call.name}, your turn`}</p>
        <p className="mt-1 text-lg font-semibold leading-snug">{call.question}</p>
        {me && <p className="mt-1 text-sm font-semibold">Unmute your microphone and answer.</p>}
      </div>
      <style>{`@keyframes callon-in { from { opacity: 0; transform: translateY(-12px) scale(0.97); } to { opacity: 1; transform: none; } }`}</style>
    </div>
  );
}

function CodeScreen({ screen }: { screen: Extract<TeachingScreenState, { type: 'code' }> }) {
  const lineCount = screen.code.split('\n').length;
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#1e1e1e]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-white/60">
        <span className="flex items-center gap-2 font-mono">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
          <span className="ml-1">{screen.title}</span>
        </span>
        <span className="flex items-center gap-1.5 font-medium text-gold">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
          Live demo
        </span>
      </div>
      <div className={screen.output ? 'flex-[3] min-h-0' : 'flex-1 min-h-0'}>
        <Editor
          height="100%"
          defaultLanguage="python"
          theme="vs-dark"
          value={screen.code}
          options={{
            readOnly: true,
            minimap: { enabled: lineCount > 25 },
            fontSize: 13,
            lineHeight: 20,
            padding: { top: 14 },
            scrollBeyondLastLine: false,
            fontFamily: 'var(--font-mono), Menlo, Consolas, monospace',
          }}
        />
      </div>
      {screen.output && (
        <div className="flex-[1] min-h-0 overflow-y-auto border-t border-white/10 bg-black/40 px-4 py-3">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wide text-white/40">
            {screen.ranSuccessfully === false ? 'Output (error)' : 'Output'}
          </p>
          <pre
            className={`whitespace-pre-wrap break-words font-mono text-xs ${
              screen.ranSuccessfully === false ? 'text-red-400' : 'text-[#8ee08e]'
            }`}
          >
            {screen.output}
          </pre>
        </div>
      )}
    </div>
  );
}

const SLIDE_ACCENTS = ['#c98a2c', '#8a6d3b', '#b5762a', '#a9762f', '#c39a4d', '#9c6b2e'];

function SlideScreen({ screen }: { screen: Extract<TeachingScreenState, { type: 'slide' }> }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-center overflow-hidden bg-ink px-10 py-10 sm:px-16">
      {/* Decorative depth so it reads as a designed slide, not a plain text
          box — two soft blurred fields, dark background, no clipart. */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative mx-auto w-full max-w-2xl">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-gold">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          Jua Institute
        </span>
        <h2
          key={screen.title}
          className="mt-4 font-serif text-3xl font-semibold leading-[1.15] text-white sm:text-4xl"
          style={{ animation: 'slide-in-up 0.5s ease-out' }}
        >
          {screen.title}
        </h2>
        <div className="mt-7 h-px w-20 bg-gradient-to-r from-gold to-transparent" />
        <ul className="mt-8 flex flex-col gap-5">
          {screen.points.map((point, i) => (
            <li
              key={`${screen.title}-${i}`}
              className="flex items-start gap-4"
              style={{ animation: `slide-in-up 0.45s ease-out ${0.08 * (i + 1)}s both` }}
            >
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-ink shadow-sm"
                style={{ backgroundColor: SLIDE_ACCENTS[i % SLIDE_ACCENTS.length] }}
              >
                {i + 1}
              </span>
              <span className="pt-1 text-lg leading-snug text-white/90 sm:text-xl">{point}</span>
            </li>
          ))}
        </ul>
      </div>
      <style>{`
        @keyframes slide-in-up {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
