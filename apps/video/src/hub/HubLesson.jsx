// One Jua hub lesson video: a title, then one animated scene per script scene, each with
// its own narration, a headline that builds word by word, and captions that light up
// each word as it is spoken. All timing comes from the props the generator measured.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, clamp, usePop, useT, Sun } from './kit';
import { Visual } from './visuals';
import { captionLines } from './captions.mjs';

export const LEAD = 0.35; // seconds of quiet before each scene's narration starts
const FADE = 10; // frames

function Background() {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      <div
        style={{
          position: 'absolute',
          width: 900,
          height: 900,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(232,169,60,0.22), rgba(232,169,60,0) 65%)',
          left: 700 + 60 * Math.sin(t / 6),
          top: -380 + 30 * Math.cos(t / 7),
        }}
      />
    </AbsoluteFill>
  );
}

function Headline({ text }) {
  const code = /[{}]|<[!/\w]|="/.test(text);
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <div style={{ position: 'absolute', top: 64, left: 80, right: 80, textAlign: 'center', fontFamily: code ? 'Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace' : 'Fraunces', fontWeight: code ? 700 : 600, fontSize: words.length > 9 ? 38 : code ? 40 : 46, lineHeight: 1.15, color: C.ink }}>
      {words.map((w, i) => (
        <Word key={i} i={i} w={w} />
      ))}
    </div>
  );
}
function Word({ i, w }) {
  const v = usePop(0.1 + i * 0.07, 16);
  return <span style={{ display: 'inline-block', marginRight: 12, opacity: v, transform: `translateY(${(1 - v) * 18}px)` }}>{w}</span>;
}

function Captions({ words }) {
  const t = useT() - LEAD;
  const lines = captionLines(words);
  const line = lines.find((l, i) => t < (lines[i + 1]?.[0].s ?? Infinity)) ?? lines.at(-1);
  if (!line || t < line[0].s - 0.25 || t > line.at(-1).e + 0.6) return null;
  return (
    <div style={{ position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: C.ink, borderRadius: 22, padding: '12px 26px', fontFamily: 'Inter', fontSize: 30, fontWeight: 600, color: C.white, maxWidth: 1100, textAlign: 'center' }}>
        {line.map((w, i) => {
          const active = t >= w.s - 0.05 && t <= w.e + 0.05;
          const spoken = t > w.e;
          return (
            <span key={i} style={{ padding: '2px 5px', borderRadius: 8, background: active ? C.gold : 'transparent', color: active ? C.ink : spoken ? C.white : 'rgba(255,255,255,0.55)' }}>
              {w.w}{' '}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Corner({ lessonLabel, index, total }) {
  return (
    <>
      <div style={{ position: 'absolute', top: 22, left: 30, display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Inter', fontSize: 18, fontWeight: 700, color: C.amber, letterSpacing: 1.5, textTransform: 'uppercase' }}>
        <Sun size={30} spin={false} />
        {lessonLabel}
      </div>
      <div style={{ position: 'absolute', top: 32, right: 34, display: 'flex', gap: 8 }}>
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} style={{ width: i === index ? 26 : 10, height: 10, borderRadius: 5, background: i <= index ? C.gold : C.line }} />
        ))}
      </div>
    </>
  );
}

function SceneFrame({ scene, index, total, lessonLabel }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;
  const opacity = interpolate(frame, [0, FADE, dur - FADE, dur], [0, 1, 1, 0], clamp);
  const lift = interpolate(frame, [0, FADE * 1.5], [24, 0], clamp);
  const D = dur / fps;
  const at = (re, fallback) => {
    const w = scene.words.find((x) => re.test(x.w));
    return w ? w.s + LEAD : fallback;
  };
  return (
    <AbsoluteFill style={{ opacity }}>
      <Background />
      <Corner lessonLabel={lessonLabel} index={index} total={total} />
      <Headline text={scene.onScreen || scene.title} />
      <div style={{ position: 'absolute', top: (scene.onScreen || scene.title).length > 44 ? 196 : 165, left: 0, right: 0, transform: `translateY(${lift}px)` }}>
        <Visual visual={scene.visual} D={D} at={at} onScreen={scene.onScreen} />
      </div>
      <Captions words={scene.words} />
    </AbsoluteFill>
  );
}

function TitleScene({ scene, lessonLabel, courseLabel }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const dur = scene.durationInFrames;
  const rise = interpolate(t, [0, 1.6], [260, 0], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const opacity = interpolate(frame, [dur - FADE, dur], [1, 0], clamp);
  const title = usePop(0.6, 15);
  const eyebrow = usePop(0.3);
  return (
    <AbsoluteFill style={{ background: C.ink, opacity, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 640 - 260, top: 500 + rise, opacity: 0.95 }}>
        <Sun size={520} />
      </div>
      <div style={{ position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ opacity: eyebrow, fontFamily: 'Inter', fontSize: 22, fontWeight: 700, color: C.gold, letterSpacing: 4, textTransform: 'uppercase' }}>
          {courseLabel} · {lessonLabel}
        </div>
        <div style={{ opacity: title, transform: `translateY(${(1 - title) * 30}px) scale(${0.94 + title * 0.06})`, fontFamily: 'Fraunces', fontWeight: 700, fontSize: 86, color: C.white, marginTop: 18 }}>
          {scene.lessonTitle}
        </div>
      </div>
      <Captions words={scene.words} />
    </AbsoluteFill>
  );
}

/** Title card with the lesson's illustration: title on the left, the picture slowly drifting on the right. */
function PictureTitle({ scene, lessonLabel, courseLabel }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const dur = scene.durationInFrames;
  const opacity = interpolate(frame, [dur - FADE, dur], [1, 0], clamp);
  const eyebrow = usePop(0.2);
  const title = usePop(0.45, 15);
  const pic = usePop(0.1, 18);
  const long = scene.lessonTitle.length > 28;
  return (
    <AbsoluteFill style={{ background: C.ink, opacity, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -140, bottom: -260, opacity: 0.9 }}>
        <Sun size={460} />
      </div>
      <div style={{ position: 'absolute', left: 70, top: 150, width: 500 }}>
        <div style={{ opacity: eyebrow, fontFamily: 'Inter', fontSize: 20, fontWeight: 700, color: C.gold, letterSpacing: 3, textTransform: 'uppercase', lineHeight: 1.4 }}>
          {courseLabel}
          <br />
          {lessonLabel}
        </div>
        <div style={{ opacity: title, transform: `translateY(${(1 - title) * 26}px)`, fontFamily: 'Fraunces', fontWeight: 700, fontSize: long ? 54 : 66, lineHeight: 1.08, color: C.white, marginTop: 16 }}>
          {scene.lessonTitle}
        </div>
      </div>
      <div style={{ position: 'absolute', right: 60, top: 110, width: 620, height: 350, borderRadius: 28, overflow: 'hidden', border: `6px solid ${C.gold}`, boxShadow: '0 30px 70px rgba(0,0,0,0.45)', opacity: pic, transform: `translateX(${(1 - pic) * 60}px) rotate(${(1 - pic) * 3}deg)` }}>
        <Img src={staticFile(scene.visual.src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + t * 0.012}) translateX(${-t * 3}px)` }} />
      </div>
      <Captions words={scene.words} />
    </AbsoluteFill>
  );
}

function Outro() {
  const v = usePop(0.1);
  return (
    <AbsoluteFill style={{ background: C.ink, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: v, transform: `scale(${0.9 + v * 0.1})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <Sun size={150} />
        <div style={{ fontFamily: 'Fraunces', fontWeight: 700, fontSize: 54, color: C.white }}>Jua Institute</div>
        <div style={{ fontFamily: 'Inter', fontSize: 26, color: C.gold }}>Learning that reaches every village.</div>
      </div>
    </AbsoluteFill>
  );
}

export const OUTRO_FRAMES = 75;

export function HubLesson({ scenes, lessonTitle, lessonLabel, courseLabel, music = 'hub-music/warm.wav' }) {
  let from = 0;
  const contentEnd = scenes.reduce((n, s) => n + s.durationInFrames, 0);
  const titleEnd = scenes[0]?.durationInFrames ?? 0;
  // Music sits under the voice: fuller on the opening and closing, quiet while the narrator teaches.
  const musicVolume = (f) => {
    const under = 0.05;
    const full = 0.2;
    if (f < titleEnd) return interpolate(f, [0, 20, titleEnd - 25, titleEnd], [0, full, full * 0.6, under], clamp);
    if (f > contentEnd - 20) return interpolate(f, [contentEnd - 20, contentEnd + 10, contentEnd + OUTRO_FRAMES - 15, contentEnd + OUTRO_FRAMES], [under, full, full, 0], clamp);
    return under;
  };
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      {music && <Audio src={staticFile(music)} loop volume={musicVolume} />}
      {scenes.map((scene, i) => {
        const start = from;
        from += scene.durationInFrames;
        return (
          <Sequence key={i} from={start} durationInFrames={scene.durationInFrames}>
            {i === 0 ? (
              scene.visual?.src ? (
                <PictureTitle scene={{ ...scene, lessonTitle }} lessonLabel={lessonLabel} courseLabel={courseLabel} />
              ) : (
                <TitleScene scene={{ ...scene, lessonTitle }} lessonLabel={lessonLabel} courseLabel={courseLabel} />
              )
            ) : (
              <SceneFrame scene={scene} index={i} total={scenes.length} lessonLabel={lessonLabel} />
            )}
            <Sequence from={Math.round(LEAD * 30)}>
              <Audio src={staticFile(scene.audio)} />
            </Sequence>
          </Sequence>
        );
      })}
      <Sequence from={from} durationInFrames={OUTRO_FRAMES}>
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
}
