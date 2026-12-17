import React from 'react';
import { AbsoluteFill, Audio, Easing, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { JuaLogo } from '../JuaLogo';

/**
 * A Jua ad from still pictures (the Ad studio, apps/web /admin/ads): each picture moves with a
 * slow, eased camera, scenes flow into each other with a soft blurred crossfade and a warm light
 * sweep, the voice's words appear one by one in time, music sits under the voice, and the ad
 * ends on the Jua card. Rendered in 9:16 (JuaAdVertical) and 16:9 (JuaAdWide).
 */
const { fontFamily: SERIF } = loadFraunces('normal', { weights: ['600', '700'], subsets: ['latin'] });
const { fontFamily: SANS } = loadInter('normal', { weights: ['600', '700', '800'], subsets: ['latin'] });

export const FPS = 30;
export const OVERLAP = 16; // frames two scenes share (the crossfade)
export const END_FRAMES = 105; // the Jua end card
const GOLD = '#E8A93C';
const INK = '#17140F';
const AMBER = '#C97A2B';
const ease = Easing.bezier(0.45, 0, 0.25, 1);

/** Total length: scenes overlap by OVERLAP frames, then the end card. */
export function adFrames(scenes) {
  const body = scenes.reduce((t, s) => t + s.frames, 0) - OVERLAP * Math.max(0, scenes.length - 1);
  return Math.max(1, body + END_FRAMES - OVERLAP);
}

const MOVES = ['in', 'left', 'out', 'right', 'up'];
function camera(motion, p, index) {
  const m = motion && motion !== 'auto' ? motion : MOVES[index % MOVES.length];
  const e = ease(p);
  switch (m) {
    case 'out':
      return { scale: interpolate(e, [0, 1], [1.22, 1.06]), x: 0, y: 0 };
    case 'left':
      return { scale: 1.16, x: interpolate(e, [0, 1], [3.5, -3.5]), y: 0 };
    case 'right':
      return { scale: 1.16, x: interpolate(e, [0, 1], [-3.5, 3.5]), y: 0 };
    case 'up':
      return { scale: 1.16, x: 0, y: interpolate(e, [0, 1], [3, -3]) };
    default:
      return { scale: interpolate(e, [0, 1], [1.06, 1.22]), x: 0, y: 0 };
  }
}

/** The voice's words, a few at a time, each one lighting up as it is said. */
const VOICE_DELAY = 6; // frames: the voice starts just after its scene does

function Captions({ words, vertical }) {
  const frame = useCurrentFrame();
  const t = (frame - VOICE_DELAY) / FPS;
  if (!words?.length) return null;
  const per = vertical ? 3 : 6;
  const groups = [];
  for (let i = 0; i < words.length; i += per) groups.push(words.slice(i, i + per));
  const g = groups.find((grp) => t < grp[grp.length - 1].e + 0.15) ?? groups[groups.length - 1];
  if (t < g[0].s - 0.25) return null;
  // Exactly one word lights up: the one being said now.
  let lit = -1;
  g.forEach((w, i) => {
    if (t >= w.s - 0.04) lit = i;
  });
  if (lit >= 0 && t > g[lit].e + 0.3) lit = -1;
  return (
    <div style={{ position: 'absolute', left: '6%', right: '6%', ...(vertical ? { top: '64%' } : { bottom: '11%' }), display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: vertical ? '4px 30px' : '2px 24px' }}>
      {g.map((w, i) => {
        const shown = interpolate(t, [w.s - 0.12, w.s + 0.05], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const active = i === lit;
        return (
          <span
            key={i}
            style={{
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: vertical ? 76 : 58,
              lineHeight: 1.15,
              color: active ? GOLD : '#ffffff',
              opacity: 0.25 + shown * 0.75,
              transform: `translateY(${(1 - shown) * 14}px) scale(${active ? 1.04 : 1})`,
              textShadow: '0 4px 18px rgba(0,0,0,0.65), 0 2px 4px rgba(0,0,0,0.6)',
              display: 'inline-block',
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
}

/**
 * A scene brought to life (a moving clip made in the Ad studio): it plays in place of the camera
 * move. A clip that is a little shorter or longer than its scene is slowed or sped up to fit
 * (never past 0.6x or 1.5x); if it is still too short, its last frame holds.
 */
function MovingPicture({ scene, frame }) {
  const sceneSeconds = scene.frames / FPS;
  const rate = scene.clipSeconds ? Math.min(1.5, Math.max(0.6, scene.clipSeconds / sceneSeconds)) : 1;
  const playable = scene.clipSeconds ? Math.max(1, Math.floor((scene.clipSeconds * FPS) / rate) - 2) : scene.frames;
  const video = <OffthreadVideo src={staticFile(scene.clip)} muted playbackRate={rate} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.02)' }} />;
  return frame < playable ? video : <Freeze frame={playable}>{video}</Freeze>;
}

/** One scene: the moving picture, its headline and its words. */
function Scene({ scene, index, vertical }) {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const p = Math.min(1, frame / scene.frames);
  const cam = camera(scene.motion, p, index);
  // Flow in: fade and sharpen from a soft blur (the scene before stays underneath).
  const enter = index === 0 ? 1 : interpolate(frame, [0, OVERLAP], [0, 1], { extrapolateRight: 'clamp', easing: ease });
  const blur = index === 0 ? 0 : interpolate(frame, [0, OVERLAP], [14, 0], { extrapolateRight: 'clamp' });
  const head = scene.headline
    ? interpolate(frame, [OVERLAP * 0.6, OVERLAP * 0.6 + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease })
    : 0;
  const headOut = interpolate(frame, [scene.frames - OVERLAP - 6, scene.frames - OVERLAP + 4], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ opacity: enter, filter: blur ? `blur(${blur}px)` : undefined, overflow: 'hidden', backgroundColor: INK }}>
      {scene.clip ? <MovingPicture scene={scene} frame={frame} /> : <Img src={staticFile(scene.image)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${cam.scale}) translate(${cam.x}%, ${cam.y}%)`, willChange: 'transform' }} />}
      {/* Warm grade and depth: a soft gold glow, a vignette, and shade where the words sit. */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 30% 20%, rgba(232,169,60,0.16), transparent 55%)`, mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.38) 100%)' }} />
      <AbsoluteFill style={{ background: vertical ? 'linear-gradient(to bottom, rgba(0,0,0,0.28) 0%, transparent 22%, transparent 52%, rgba(0,0,0,0.62) 100%)' : 'linear-gradient(to bottom, transparent 55%, rgba(0,0,0,0.6) 100%)' }} />
      {scene.headline && (
        <div style={{ position: 'absolute', left: '7%', right: '7%', top: vertical ? '9%' : '9%', opacity: head * headOut, transform: `translateY(${(1 - head) * 28}px)` }}>
          <div style={{ display: 'inline-block', background: 'rgba(23,20,15,0.72)', borderLeft: `${vertical ? 12 : 9}px solid ${GOLD}`, borderRadius: 18, padding: vertical ? '22px 30px' : '16px 24px' }}>
            <span style={{ fontFamily: SERIF, fontWeight: 700, color: '#fff', fontSize: vertical ? 74 : 56, lineHeight: 1.1 }}>{scene.headline}</span>
          </div>
        </div>
      )}
      {/* Words fade out before the next scene flows in, and come in once this one has. */}
      <div style={{ position: 'absolute', inset: 0, opacity: Math.min(index === 0 ? 1 : interpolate(frame, [OVERLAP * 0.5, OVERLAP], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), interpolate(frame, [scene.frames - OVERLAP - 6, scene.frames - OVERLAP], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) }}>
        <Captions words={scene.words} vertical={vertical} />
      </div>
      {/* A warm light sweeps across as the scene arrives. */}
      {index > 0 && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(105deg, transparent 30%, rgba(246,194,90,0.55) 50%, transparent 70%)`,
            transform: `translateX(${interpolate(frame, [0, OVERLAP + 8], [-width, width], { extrapolateRight: 'clamp' })}px)`,
            opacity: interpolate(frame, [0, OVERLAP + 8], [0.9, 0], { extrapolateRight: 'clamp' }),
            mixBlendMode: 'screen',
          }}
        />
      )}
    </AbsoluteFill>
  );
}

/** The closing card: the Jua sun, the call to action and the web address. */
function EndCard({ line, vertical }) {
  const frame = useCurrentFrame();
  const inn = interpolate(frame, [0, OVERLAP], [0, 1], { extrapolateRight: 'clamp', easing: ease });
  const logo = interpolate(frame, [6, 30], [0.6, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) });
  const txt = interpolate(frame, [18, 38], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const url = interpolate(frame, [32, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const size = vertical ? 1500 : 1300;
  return (
    <AbsoluteFill style={{ opacity: inn, backgroundColor: INK, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute', opacity: 0.16, transform: `rotate(${frame * 0.25}deg)` }}>
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1="50" y1="50" x2={50 + 60 * Math.cos((i * Math.PI) / 8)} y2={50 + 60 * Math.sin((i * Math.PI) / 8)} stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" />
        ))}
      </svg>
      <AbsoluteFill style={{ background: `radial-gradient(circle at center, rgba(201,122,43,0.35), transparent 60%)` }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: vertical ? 46 : 30, textAlign: 'center', padding: '0 8%' }}>
        <div style={{ transform: `scale(${logo})` }}>
          <JuaLogo size={vertical ? 230 : 170} />
        </div>
        <div style={{ opacity: txt, transform: `translateY(${(1 - txt) * 24}px)`, fontFamily: SERIF, fontWeight: 700, color: '#fff', fontSize: vertical ? 96 : 76, lineHeight: 1.08 }}>{line}</div>
        <div style={{ opacity: url, transform: `translateY(${(1 - url) * 18}px)`, fontFamily: SANS, fontWeight: 800, color: INK, background: GOLD, borderRadius: 999, padding: vertical ? '22px 48px' : '16px 38px', fontSize: vertical ? 52 : 40 }}>juainstitute.tech</div>
      </div>
    </AbsoluteFill>
  );
}

export function JuaAd({ scenes = [], endLine = 'Apply for Cohort 1', music = 'hub-music/warm.wav' }) {
  const { width, height, durationInFrames } = useVideoConfig();
  const vertical = height > width;
  const starts = [];
  let at = 0;
  for (const s of scenes) {
    starts.push(at);
    at += s.frames - OVERLAP;
  }
  const endAt = at;
  // Music: quiet under the voice, fuller on the end card, fading out at the very end.
  const musicVolume = (f) => {
    const talking = scenes.some((s, i) => s.audio && f >= starts[i] + VOICE_DELAY && f < starts[i] + VOICE_DELAY + Math.round((s.voiceSeconds ?? 0) * FPS));
    const base = talking ? 0.1 : 0.32;
    return base * interpolate(f, [0, 12, durationInFrames - 30, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  };
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      {music && <Audio src={staticFile(music)} loop volume={musicVolume} />}
      {scenes.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={s.frames}>
          <Scene scene={s} index={i} vertical={vertical} />
          {s.audio && (
            <Sequence from={VOICE_DELAY}>
              <Audio src={staticFile(s.audio)} />
            </Sequence>
          )}
        </Sequence>
      ))}
      <Sequence from={endAt} durationInFrames={END_FRAMES}>
        <EndCard line={endLine} vertical={vertical} />
      </Sequence>
      {/* The Jua mark, small, while the pictures play. */}
      <Sequence from={0} durationInFrames={Math.max(1, endAt)}>
        <div style={{ position: 'absolute', top: vertical ? 54 : 36, right: vertical ? 48 : 44, display: 'flex', alignItems: 'center', gap: 12, opacity: 0.92 }}>
          <JuaLogo size={vertical ? 64 : 54} />
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: vertical ? 34 : 28, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>Jua</span>
        </div>
      </Sequence>
    </AbsoluteFill>
  );
}

export const AMBER_COLOR = AMBER;
