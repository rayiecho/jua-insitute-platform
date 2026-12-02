// The Jua Institute intro video: ten short chapters, a warm narrator, word-by-word captions,
// and animated pictures timed to the words. Props come from scripts/intro/make-intro.mjs.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, clamp, ease, usePop, useT, Sun } from '../hub/kit';
import { IdeaIcon } from '../hub/ui';
import { captionLines } from '../hub/captions.mjs';

const LEAD = 0.35;
const FADE = 12;
const F = 'Inter';

function Glow() {
  const t = useT();
  return (
    <div
      style={{
        position: 'absolute',
        width: 1000,
        height: 1000,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(232,169,60,0.24), rgba(232,169,60,0) 65%)',
        left: 640 + 80 * Math.sin(t / 5),
        top: -420 + 40 * Math.cos(t / 6),
      }}
    />
  );
}

function Captions({ words, dark }) {
  const t = useT() - LEAD;
  const lines = captionLines(words);
  const line = lines.find((l, i) => t < (lines[i + 1]?.[0].s ?? Infinity)) ?? lines.at(-1);
  if (!line || t < line[0].s - 0.25 || t > line.at(-1).e + 0.6) return null;
  return (
    <div style={{ position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: dark ? 'rgba(23,20,15,0.88)' : C.ink, border: dark ? '2px solid rgba(232,169,60,0.5)' : 'none', borderRadius: 22, padding: '12px 26px', fontFamily: F, fontSize: 28, fontWeight: 600, color: C.white, maxWidth: 1120, textAlign: 'center' }}>
        {line.map((w, i) => {
          const active = t >= w.s - 0.05 && t <= w.e + 0.05;
          return (
            <span key={i} style={{ padding: '2px 5px', borderRadius: 8, background: active ? C.gold : 'transparent', color: active ? C.ink : t > w.e ? C.white : 'rgba(255,255,255,0.55)' }}>
              {w.w}{' '}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Headline({ text, dark }) {
  const words = text.split(' ');
  return (
    <div style={{ position: 'absolute', top: 60, left: 70, right: 70, textAlign: 'center', fontFamily: 'Fraunces', fontWeight: 600, fontSize: words.length > 6 ? 48 : 58, lineHeight: 1.1, color: dark ? C.white : C.ink }}>
      {words.map((w, i) => (
        <Word key={i} i={i} w={w} />
      ))}
    </div>
  );
}
function Word({ i, w }) {
  const v = usePop(0.15 + i * 0.08, 16);
  return <span style={{ display: 'inline-block', marginRight: 14, opacity: v, transform: `translateY(${(1 - v) * 22}px)` }}>{w}</span>;
}

function Chapter({ n, total, label, dark }) {
  return (
    <div style={{ position: 'absolute', top: 22, left: 30, right: 30, display: 'flex', alignItems: 'center', gap: 10, fontFamily: F, fontSize: 17, fontWeight: 700, letterSpacing: 1.6, textTransform: 'uppercase', color: dark ? C.gold : C.amber }}>
      <Sun size={28} spin={false} />
      <span style={{ flex: 1 }}>Jua Institute · {label}</span>
      <span style={{ display: 'flex', gap: 7 }}>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{ width: i === n ? 24 : 9, height: 9, borderRadius: 5, background: i <= n ? C.gold : dark ? 'rgba(255,255,255,0.2)' : C.line }} />
        ))}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- pictures
const Center = ({ children, top = 190 }) => <div style={{ position: 'absolute', top, left: 0, right: 0, height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>;

function OpenScene({ title = 'Jua Institute', tagline = 'Learning that reaches every village.', welcome = false }) {
  const t = useT();
  const rise = interpolate(t, [0, 2.4], [300, 0], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const word = usePop(1.2, 15);
  const tag = usePop(2.0);
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 640 - 300, top: 330 + rise }}>
        <Sun size={600} />
      </div>
      <div style={{ position: 'absolute', top: 110, left: 0, right: 0, textAlign: 'center' }}>
        {welcome && <div style={{ opacity: word, fontFamily: F, fontSize: 26, fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase', color: C.gold, marginBottom: 8 }}>Welcome to</div>}
        <div style={{ opacity: word, transform: `scale(${0.92 + word * 0.08})`, fontFamily: 'Fraunces', fontWeight: 700, fontSize: title.length > 16 ? 86 : 104, color: C.white }}>{title}</div>
        <div style={{ opacity: tag, fontFamily: F, fontSize: 30, color: welcome ? C.white : C.gold, marginTop: 6 }}>{tagline}</div>
      </div>
    </AbsoluteFill>
  );
}

function ProblemScene({ at }) {
  const t = useT();
  const tData = at(/twenty|shillings/i, 1);
  const drain = interpolate(t, [tData + 1.2, tData + 4.2], [1, 0], clamp);
  const tTown = at(/town/i, 6);
  const town = ease(t, tTown, tTown + 0.6);
  return (
    <Center>
      <div style={{ display: 'flex', gap: 60, alignItems: 'center' }}>
        <div style={{ width: 380, background: C.white, borderRadius: 28, border: `4px solid ${C.ink}`, padding: 28, fontFamily: F }}>
          <div style={{ fontSize: 22, color: C.ink, opacity: 0.6 }}>KSh 20 of data</div>
          <div style={{ fontSize: 56, fontWeight: 800, color: C.ink }}>{Math.round(250 * drain)} MB</div>
          <div style={{ height: 26, borderRadius: 13, background: C.line, marginTop: 14, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${drain * 100}%`, background: drain > 0.3 ? C.gold : '#c0392b', borderRadius: 13 }} />
          </div>
          <div style={{ fontSize: 22, marginTop: 14, color: '#c0392b', fontWeight: 700, opacity: drain < 0.2 ? 1 : 0 }}>Gone in minutes.</div>
        </div>
        <div style={{ opacity: town, transform: `translateY(${(1 - town) * 30}px)`, width: 420, background: C.white, borderRadius: 28, border: `4px solid ${C.ink}`, padding: 28, fontFamily: F }}>
          <div style={{ fontSize: 22, color: C.ink, opacity: 0.6 }}>The nearest digital hub</div>
          <div style={{ fontSize: 40, fontWeight: 800, color: C.ink, lineHeight: 1.1, marginTop: 6 }}>In town, far away</div>
          <div style={{ marginTop: 16, display: 'inline-block', background: C.ink, color: C.gold, borderRadius: 999, padding: '10px 18px', fontSize: 22, fontWeight: 700 }}>“Bring your own laptop”</div>
        </div>
      </div>
    </Center>
  );
}

function HubScene({ at }) {
  const t = useT();
  const z = 1 + t * 0.012;
  const chips = [
    ['Ogwedhi, Muhoroni, Kisumu County', /ogwedhi/i],
    ['15-minute sessions', /fifteen|sessions/i],
    ['Our computers, close to home', /computers/i],
    ['Learn at your own pace', /pace|sessions/i],
  ];
  return (
    <Center top={180}>
      <div style={{ display: 'flex', gap: 40, alignItems: 'center' }}>
        <div style={{ width: 620, height: 350, borderRadius: 28, overflow: 'hidden', background: C.white, border: `6px solid ${C.white}`, boxShadow: '0 24px 60px rgba(23,20,15,0.2)' }}>
          <Img src={staticFile('intro/hub.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})` }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {chips.map(([s, re], i) => {
            const v = interpolate(t, [at(re, 1 + i) - 0.2, at(re, 1 + i) + 0.3], [0, 1], clamp);
            return (
              <div key={s} style={{ opacity: v, transform: `translateX(${(1 - v) * 30}px)`, background: i === 3 ? C.gold : C.white, border: `3px solid ${C.ink}`, borderRadius: 999, padding: '12px 22px', fontFamily: F, fontSize: 24, fontWeight: 700, color: C.ink }}>
                {s}
              </div>
            );
          })}
        </div>
      </div>
    </Center>
  );
}

function GrowIcon() {
  return (
    <svg width={80} height={80} viewBox="0 0 60 60">
      <path d="M6 50 h48 M12 44 v-10 M24 44 v-18 M36 44 v-24 M48 44 v-32" stroke={C.ink} strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg width={80} height={80} viewBox="0 0 60 60">
      <rect x="6" y="12" width="48" height="36" rx="6" stroke={C.ink} strokeWidth="4" fill="none" />
      <path d="M25 22 L39 30 L25 38 Z" fill={C.ink} />
    </svg>
  );
}
function LiveIcon() {
  return (
    <svg width={80} height={80} viewBox="0 0 60 60">
      <circle cx="30" cy="30" r="7" fill={C.ink} />
      <path d="M19 19 a15 15 0 0 0 0 22 M41 19 a15 15 0 0 1 0 22 M12 12 a25 25 0 0 0 0 36 M48 12 a25 25 0 0 1 0 36" stroke={C.ink} strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
function CardsScene({ items, at, D }) {
  const t = useT();
  return (
    <Center>
      <div style={{ display: 'flex', gap: 24 }}>
        {items.map(([icon, label, re], i) => {
          const when = at(re, D * (0.15 + i * 0.18));
          const v = interpolate(t, [when - 0.25, when + 0.3], [0, 1], clamp);
          return (
            <div key={label} style={{ width: 250, height: 280, opacity: 0.2 + 0.8 * v, transform: `translateY(${(1 - v) * 26}px) scale(${0.94 + 0.06 * v})`, background: v > 0.6 ? C.white : 'rgba(255,255,255,0.6)', border: `5px solid ${v > 0.6 ? C.gold : C.line}`, borderRadius: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, padding: 20 }}>
              <div style={{ width: 120, height: 120, borderRadius: 60, background: v > 0.6 ? C.gold : C.line, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {icon === 'grow' ? <GrowIcon /> : icon === 'play' ? <PlayIcon /> : icon === 'live' ? <LiveIcon /> : <IdeaIcon kind={icon} s={80} />}
              </div>
              <div style={{ fontFamily: F, fontSize: 27, fontWeight: 800, color: C.ink, textAlign: 'center', lineHeight: 1.15 }}>{label}</div>
            </div>
          );
        })}
      </div>
    </Center>
  );
}

/** The course, week by week: each week lights up as the narrator reaches it. */
function CourseScene({ weeks, next: nextLabel, at, D }) {
  const t = useT();
  const n = weeks.length;
  const wide = n <= 4;
  const rows = wide ? [weeks] : [weeks.slice(0, Math.ceil(n / 2)), weeks.slice(Math.ceil(n / 2))];
  const tNext = at(/workspace|next/i, D * 0.85);
  const next = nextLabel ? interpolate(t, [tNext - 0.2, tNext + 0.4], [0, 1], clamp) : 0;
  let k = 0;
  return (
    <Center top={wide ? 190 : 160}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: wide ? 26 : 16 }}>
        {rows.map((row, r) => (
          <div key={r} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            {row.map(([icon, wk, title, re]) => {
              const i = k++;
              const when = at(re, 1 + i * ((D * 0.8) / n));
              const v = interpolate(t, [when - 0.2, when + 0.3], [0, 1], clamp);
              return (
                <div
                  key={wk}
                  style={{ width: wide ? 230 : 300, opacity: 0.25 + 0.75 * v, background: C.white, border: `4px solid ${v > 0.6 ? C.gold : C.line}`, borderRadius: 24, padding: wide ? '22px 16px' : '14px 16px', textAlign: wide ? 'center' : 'left', display: wide ? 'block' : 'flex', gap: 14, alignItems: 'center', transform: `translateY(${(1 - v) * 20}px)` }}
                >
                  <div style={{ display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                    <IdeaIcon kind={icon} s={wide ? 70 : 54} />
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontSize: wide ? 18 : 15, fontWeight: 800, color: C.amber, letterSpacing: 2, textTransform: 'uppercase', marginTop: wide ? 10 : 0 }}>{wk}</div>
                    <div style={{ fontFamily: F, fontSize: wide ? 24 : 21, fontWeight: 700, color: C.ink, marginTop: 4, lineHeight: 1.15 }}>{title}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        {nextLabel && <div style={{ opacity: next, background: C.ink, color: C.gold, borderRadius: 999, padding: '12px 26px', fontFamily: F, fontSize: 24, fontWeight: 700 }}>{nextLabel}</div>}
      </div>
    </Center>
  );
}

/** "Learning is better together": the invitation goes out from a phone and reaches three people. */
function ShareScene({ message, at, D }) {
  const t = useT();
  const tSend = at(/tell|share|send/i, D * 0.45);
  const sent = interpolate(t, [tSend - 0.2, tSend + 0.5], [0, 1], clamp);
  return (
    <Center top={175}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 70 }}>
        <div style={{ width: 300, height: 400, background: C.ink, borderRadius: 40, padding: 12, boxShadow: '0 24px 60px rgba(23,20,15,0.25)' }}>
          <div style={{ width: '100%', height: '100%', background: '#efeae2', borderRadius: 30, overflow: 'hidden', fontFamily: F }}>
            <div style={{ background: '#075e54', color: C.white, padding: '16px 18px', fontSize: 20, fontWeight: 700 }}>Share Jua</div>
            <div style={{ padding: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ opacity: 0.3 + 0.7 * sent, transform: `translateY(${(1 - sent) * 16}px)`, background: '#d9fdd3', borderRadius: '16px 16px 4px 16px', padding: '12px 14px', fontSize: 20, lineHeight: 1.3, color: C.ink, maxWidth: 240 }}>
                {message}
                <div style={{ textAlign: 'right', fontSize: 14, color: '#53bdeb', marginTop: 6, opacity: sent }}>✓✓</div>
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {['A friend', 'A neighbour', 'A colleague'].map((label, i) => {
            const v = interpolate(t, [tSend + 0.5 + i * 0.45, tSend + 0.9 + i * 0.45], [0, 1], clamp);
            return (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: 0.25 + 0.75 * v, transform: `translateX(${(1 - v) * -30}px)` }}>
                <div style={{ width: 84, height: 84, borderRadius: 42, background: v > 0.6 ? C.gold : C.line, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <IdeaIcon kind="user" s={56} />
                </div>
                <div style={{ fontFamily: F, fontSize: 30, fontWeight: 800, color: C.ink, width: 220 }}>{label}</div>
                <div style={{ fontFamily: F, fontSize: 26, color: C.amber, fontWeight: 800, opacity: v }}>✓ invited</div>
              </div>
            );
          })}
        </div>
      </div>
    </Center>
  );
}

function LiveScene() {
  const t = useT();
  const bars = Array.from({ length: 28 });
  return (
    <Center>
      <div style={{ width: 860, height: 340, background: C.ink, borderRadius: 34, display: 'flex', alignItems: 'center', gap: 40, padding: '0 50px', boxShadow: '0 24px 60px rgba(23,20,15,0.25)' }}>
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', inset: -14 - 10 * (0.5 + 0.5 * Math.sin(t * 4)), borderRadius: '50%', border: `4px solid ${C.gold}`, opacity: 0.5 }} />
          <Sun size={170} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F, fontSize: 20, fontWeight: 700, color: C.gold, letterSpacing: 2, textTransform: 'uppercase' }}>● Live class · AI tutor speaking</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 110, marginTop: 14 }}>
            {bars.map((_, i) => (
              <div key={i} style={{ width: 10, borderRadius: 5, background: C.gold, height: 16 + 80 * Math.abs(Math.sin(t * 5 + i * 0.6) * Math.sin(t * 1.7 + i * 0.25)) }} />
            ))}
          </div>
          <div style={{ marginTop: 16, display: 'inline-block', background: 'rgba(255,255,255,0.1)', color: C.white, borderRadius: 18, padding: '12px 18px', fontFamily: F, fontSize: 22 }}>You: “Can you explain that again, slowly?”</div>
        </div>
      </div>
    </Center>
  );
}

function FounderScene({ at, D }) {
  const t = useT();
  const v = usePop(0.3);
  const facts = [
    ['Grew up in the village', /grew/i],
    ['Software engineering, ALU Kigali', /software|kigali/i],
    ['Saw the talent, and the missing tools', /talent|tools/i],
  ];
  return (
    <Center top={175}>
      <div style={{ display: 'flex', gap: 50, alignItems: 'center' }}>
        <div style={{ width: 300, height: 390, borderRadius: 30, overflow: 'hidden', border: `6px solid ${C.white}`, boxShadow: '0 24px 60px rgba(23,20,15,0.22)', opacity: v, transform: `scale(${0.92 + 0.08 * v})` }}>
          <Img src={staticFile('intro/founder.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '58% 28%' }} />
        </div>
        <div style={{ width: 560 }}>
          <div style={{ fontFamily: 'Fraunces', fontWeight: 700, fontSize: 52, color: C.ink }}>Regan Ayiecho</div>
          <div style={{ fontFamily: F, fontSize: 24, fontWeight: 700, color: C.amber, marginBottom: 20 }}>Founder, Jua Institute</div>
          {facts.map(([s, re], i) => {
            const w = interpolate(t, [at(re, D * (0.3 + i * 0.2)) - 0.2, at(re, D * (0.3 + i * 0.2)) + 0.3], [0, 1], clamp);
            return (
              <div key={s} style={{ opacity: w, transform: `translateX(${(1 - w) * 24}px)`, display: 'flex', gap: 14, alignItems: 'center', fontFamily: F, fontSize: 25, color: C.ink, marginTop: 12 }}>
                <span style={{ width: 34, height: 34, borderRadius: 17, background: C.gold, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>✓</span>
                {s}
              </div>
            );
          })}
        </div>
      </div>
    </Center>
  );
}

function VisionScene({ at }) {
  const t = useT();
  const tGoal = at(/thousand/i, 5);
  const k = ease(t, tGoal - 0.3, tGoal + 3.2);
  const n = Math.round(1 + 999 * k);
  const COLS = 50, ROWS = 20; // 1,000 villages
  return (
    <Center top={175}>
      <div style={{ display: 'flex', gap: 50, alignItems: 'center' }}>
        <svg width={620} height={260} viewBox="0 0 620 260">
          {Array.from({ length: COLS * ROWS }).map((_, i) => {
            const on = i < n;
            const x = (i % COLS) * 12.4 + 6;
            const y = Math.floor(i / COLS) * 12.6 + 6;
            return <circle key={i} cx={x} cy={y} r={on ? 4.6 : 3} fill={on ? (i === 0 ? C.amber : C.gold) : C.line} />;
          })}
        </svg>
        <div style={{ fontFamily: F }}>
          <div style={{ fontFamily: 'Fraunces', fontWeight: 700, fontSize: 110, color: C.ink, lineHeight: 1 }}>{n.toLocaleString('en-US')}</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: C.ink, marginTop: 6 }}>underserved villages</div>
          <div style={{ fontSize: 28, color: C.amber, fontWeight: 800, marginTop: 4, opacity: k > 0.95 ? 1 : 0.2 }}>across Africa by 2040</div>
          <div style={{ fontSize: 20, color: C.ink, opacity: 0.6, marginTop: 14 }}>Starting in Ogwedhi, Kisumu County</div>
        </div>
      </div>
    </Center>
  );
}

function CtaScene({ headline = 'Start learning today', button = 'juainstitute.tech' }) {
  const a = usePop(0.4);
  const b = usePop(1.4);
  const t = useT();
  return (
    <AbsoluteFill style={{ background: C.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 640 - 360, top: 430 }}>
        <Sun size={720} />
      </div>
      <div style={{ position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ opacity: a, fontFamily: 'Fraunces', fontWeight: 700, fontSize: 80, color: C.white }}>{headline}</div>
        <div style={{ opacity: b, transform: `scale(${1 + 0.02 * Math.sin(t * 3)})`, display: 'inline-block', marginTop: 26, background: C.gold, color: C.ink, borderRadius: 999, padding: '18px 40px', fontFamily: F, fontSize: button.length > 24 ? 32 : 40, fontWeight: 800 }}>{button}</div>
      </div>
    </AbsoluteFill>
  );
}

function Scene({ scene, n, total }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;
  const opacity = interpolate(frame, [0, FADE, dur - FADE, dur], [0, 1, 1, 0], clamp);
  const D = dur / fps;
  const at = (re, fallback) => {
    const w = scene.words.find((x) => re.test(x.w));
    return w ? w.s + LEAD : fallback;
  };
  const dark = scene.kind === 'open' || scene.kind === 'cta';
  let body;
  switch (scene.kind) {
    case 'open':
      body = <OpenScene title={scene.title ?? undefined} tagline={scene.onScreen || undefined} welcome={Boolean(scene.title)} />;
      break;
    case 'path':
      body = <CourseScene weeks={scene.weeks.map(([i, w, l, re]) => [i, w, l, new RegExp(re.source, re.flags)])} next={scene.next} at={at} D={D} />;
      break;
    case 'share':
      body = <ShareScene message={scene.onScreen} at={at} D={D} />;
      break;
    case 'problem':
      body = <ProblemScene at={at} />;
      break;
    case 'hub':
      body = <HubScene at={at} />;
      break;
    case 'cards':
      body = <CardsScene items={scene.items.map(([i, l, re]) => [i, l, new RegExp(re.source, re.flags)])} at={at} D={D} />;
      break;
    case 'live':
      body = <LiveScene />;
      break;
    case 'founder':
      body = <FounderScene at={at} D={D} />;
      break;
    case 'vision':
      body = <VisionScene at={at} />;
      break;
    default:
      body = scene.title ? <CtaScene headline={scene.headline} button={scene.onScreen} /> : <CtaScene />;
  }
  return (
    <AbsoluteFill style={{ opacity, background: dark ? C.ink : C.cream, overflow: 'hidden' }}>
      {!dark && <Glow />}
      {body}
      {!dark && <Headline text={scene.headline} />}
      {scene.kind !== 'open' && <Chapter n={n} total={total} label={scene.chapter} dark={dark} />}
      <Captions words={scene.words} dark={dark} />
    </AbsoluteFill>
  );
}

export const INTRO_OUTRO = 60;

export function JuaIntro({ scenes, music = 'hub-music/warm.wav' }) {
  let from = 0;
  const end = scenes.reduce((n, s) => n + s.durationInFrames, 0);
  const volume = (f) => {
    const first = scenes[0]?.durationInFrames ?? 0;
    if (f < first) return interpolate(f, [0, 20, first], [0, 0.22, 0.08], clamp);
    if (f > end - 30) return interpolate(f, [end - 30, end, end + INTRO_OUTRO], [0.08, 0.22, 0], clamp);
    return 0.07;
  };
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      {music && <Audio src={staticFile(music)} loop volume={volume} />}
      {scenes.map((s, i) => {
        const start = from;
        from += s.durationInFrames;
        return (
          <Sequence key={s.id} from={start} durationInFrames={s.durationInFrames}>
            <Scene scene={s} n={i} total={scenes.length} />
            <Sequence from={Math.round(LEAD * 30)}>
              <Audio src={staticFile(s.audio)} />
            </Sequence>
          </Sequence>
        );
      })}
      <Sequence from={from} durationInFrames={INTRO_OUTRO}>
        <AbsoluteFill style={{ background: C.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Img src={staticFile('intro/logo.jpg')} style={{ width: 300, height: 300, borderRadius: 40 }} />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
}
