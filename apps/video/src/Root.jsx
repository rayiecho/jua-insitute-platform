import React from 'react';
import { Composition } from 'remotion';
import { HubPicture } from './hub/pictures';
import { JuaIntro, INTRO_OUTRO } from './intro/JuaIntro';
import { loadFont } from '@remotion/google-fonts/Fraunces';
import scenes from '../scenes.json';
import { LessonVideo } from './LessonVideo';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { HubLesson, OUTRO_FRAMES } from './hub/HubLesson';
import { JuaAd, adFrames } from './ad/JuaAd';

loadInter('normal', { weights: ['500', '600', '700', '800'], subsets: ['latin'] });

const { fontFamily: fraunces } = loadFont('normal', { weights: ['600', '700'], subsets: ['latin'] });

const FPS = 30;

// Real per-scene durations come from the actual synthesized narration audio
// (measured via ffprobe in scripts/render.mjs) and are injected as a prop at
// render time — this file only needs a reasonable default so the Studio
// preview (if ever opened) doesn't crash before that data exists.
const DEFAULT_DURATION_FRAMES = scenes.length * FPS * 6;

export const RemotionRoot = () => {
  return (
    <>
    {/* Ads from the Ad studio (scripts/ad/make-ad.mjs): the same ad in 9:16 and 16:9. */}
    <Composition id="JuaAdVertical" component={JuaAd} fps={FPS} width={1080} height={1920} durationInFrames={FPS * 10} defaultProps={{ scenes: [], endLine: 'Apply for Cohort 1' }} calculateMetadata={({ props }) => ({ durationInFrames: adFrames(props.scenes) })} />
    <Composition id="JuaAdWide" component={JuaAd} fps={FPS} width={1920} height={1080} durationInFrames={FPS * 10} defaultProps={{ scenes: [], endLine: 'Apply for Cohort 1' }} calculateMetadata={({ props }) => ({ durationInFrames: adFrames(props.scenes) })} />
    {/* Hub lessons (each lesson video-script.md), built by scripts/hub/make-video.mjs. */}
    <Composition
      id="HubLesson"
      component={HubLesson}
      fps={FPS}
      width={1280}
      height={720}
      durationInFrames={FPS * 10}
      defaultProps={{ scenes: [], lessonTitle: '', lessonLabel: '', courseLabel: '' }}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(FPS, props.scenes.reduce((n, s) => n + s.durationInFrames, 0) + OUTRO_FRAMES),
      })}
    />
    {/* The Jua intro video for the About page (scripts/intro/make-intro.mjs). */}
    <Composition
      id="JuaIntro"
      component={JuaIntro}
      fps={FPS}
      width={1280}
      height={720}
      durationInFrames={FPS * 10}
      defaultProps={{ scenes: [] }}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.max(FPS, props.scenes.reduce((n, s) => n + s.durationInFrames, 0) + INTRO_OUTRO) })}
    />
    {/* Still lesson pictures (scripts/hub/make-pictures.mjs). */}
    <Composition id="HubPicture" component={HubPicture} fps={FPS} width={1280} height={720} durationInFrames={1} defaultProps={{ name: 'desktop-labelled' }} />
    <Composition
      id="LessonVideo"
      component={LessonVideo}
      durationInFrames={DEFAULT_DURATION_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{
        scenes: scenes.map((s) => ({ ...s, durationInFrames: FPS * 6, audioSrc: `/public/audio/${s.id}.mp3` })),
        fraunces,
      }}
    />
    </>
  );
};
