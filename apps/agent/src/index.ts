import './env.js';

import { fileURLToPath } from 'node:url';
import {
  type JobContext,
  ServerOptions,
  cli,
  defineAgent,
  voice,
  llm,
  AgentSessionEventTypes,
} from '@livekit/agents';
import * as openai from '@livekit/agents-plugin-openai';
import * as silero from '@livekit/agents-plugin-silero';
import { TrackPublishOptions, TrackSource } from '@livekit/rtc-node';
import { RoomServiceClient } from 'livekit-server-sdk';

import { buildOpeningContext, buildGroupOpeningContext } from './continuity.js';
import { StateInjector } from './state-injection.js';
import { CompactionManager } from './compaction.js';
import { logConnectionEvent } from './supabase.js';
import { logSessionUsage } from './cost-tracking.js';
import { HandRaiseListener, publishJson, publishPreparedVideo } from './room-interactions.js';
import { createTeachingScreenTools } from './teaching-screen.js';
import { ChatListener } from './chat-listener.js';
import { Classroom, loadCoursePictures } from './classroom.js';
import { loadClassTutor, saveClassMemory, updateLearnerMemory, type ClassTutor } from './programme-tutor.js';
import { supabase } from './supabase.js';
import { recordWeeklyUse, writeTutorNote } from './learning-loop.js';
import { SimliAvatarSession } from './simli-avatar.js';
import { FIXED, PhraseCache, SHORT_REPLIES_RULE, changedFromDefaults, loadVoiceSettings, makeStt, makeTts, settingsLabel } from './providers.js';

// Live classes are capped at 45 minutes — deliberately shorter than
// course_weeks.live_session_duration_minutes' original 90, because Simli
// (the avatar vendor) is only affordable at a max of 2 concurrent sessions
// on the current plan, so shorter sessions let more learners actually get a
// slot per day. Enforced twice: as Simli's own maxSessionLength (kills the
// avatar) and as a hard room-level timer below (ends the whole class, not
// just the video) in case those ever drift apart.
const CLASS_DURATION_MINUTES = 45;
const CLASS_DURATION_MS = CLASS_DURATION_MINUTES * 60 * 1000;

// The endClass tool was firing after just a few minutes on ordinary
// conversation (confirmed live 2026-08-18/19 via Railway logs — the model
// judged a learner explaining the new camera feature to someone nearby as
// "disengaged"). A hard floor makes that class of over-eager call
// structurally impossible for the first chunk of every session, regardless
// of how the model reads the conversation.
const MIN_MINUTES_BEFORE_END_CLASS = 10;

// Section 4.1 / 4.2 / 4.3 of platform-technical-specification-mvp.md drive the
// shape of this worker. Each numbered section below maps to one behavior
// requirement from the spec — keep the mapping when this file grows.

export default defineAgent({
  entry: async (ctx: JobContext) => {
    // Dispatch metadata is JSON now (see apps/web/src/app/api/livekit-token/
    // route.ts). Scheduled cohort classes send { classSessionId } — several
    // learners share one room and the tutor teaches the group. The older
    // { learnerId, courseId } shape (and a bare-string fallback) is kept for
    // robustness against any dispatch path that hasn't moved to the group
    // model.
    let learnerId = 'unknown-learner';
    let courseId: string | undefined;
    let classSessionId: string | undefined;
    // The weekly AI tutor (apps/web/src/app/api/livekit-token/route.ts, mode 'weekly'): a private
    // session that may last at most the learner's minutes left this week.
    let weekly: { weekStart: string; maxSeconds: number } | null = null;
    try {
      const parsed = JSON.parse(ctx.job.metadata || '{}');
      if (parsed && typeof parsed === 'object' && parsed.classSessionId) {
        classSessionId = parsed.classSessionId;
      } else if (parsed && typeof parsed === 'object' && parsed.learnerId) {
        learnerId = parsed.learnerId;
        courseId = parsed.courseId ?? undefined;
        if (parsed.weekly && typeof parsed.weekStart === 'string' && Number(parsed.maxSeconds) > 0) {
          weekly = { weekStart: parsed.weekStart, maxSeconds: Number(parsed.maxSeconds) };
        }
      } else {
        learnerId = ctx.job.metadata || 'unknown-learner';
      }
    } catch {
      learnerId = ctx.job.metadata || 'unknown-learner';
    }

    const isGroupClass = Boolean(classSessionId);
    // A scheduled class taught by the programme's own certified AI tutor (programme-tutor.ts), when it has one.
    let classTutor: ClassTutor | null = null;
    let classInfo: { course_id: string; week_id: string | null; session_kind?: string } | null = null;
    if (isGroupClass) {
      try {
        // select('*'): session_kind exists only after migration 0042.
        classInfo = (await supabase.from('class_sessions').select('*').eq('id', classSessionId!).maybeSingle()).data as { course_id: string; week_id: string | null; session_kind?: string } | null;
        const { data: enrolled } = await supabase.from('class_session_enrollments').select('user_id').eq('class_session_id', classSessionId!);
        classTutor = await loadClassTutor(classInfo?.course_id, classInfo?.week_id, (enrolled ?? []).map((e) => e.user_id as string), classInfo?.session_kind === 'office_hours' ? 'office_hours' : 'class');
        if (classTutor) console.log(`[tutor] ${classTutor.name} teaches this class (week ${classTutor.week})`);
      } catch (err) {
        console.error('[tutor] could not load the programme tutor; the general tutor teaches', err);
      }
    }
    // A class that was interrupted (the agent restarted) carries on from where it was.
    let resumeFrom: { recent: string; minutes: number } | null = null;
    if (classTutor && classSessionId) {
      const { data: st } = await supabase.from('app_integrations').select('value').eq('key', `class_state:${classSessionId}`).maybeSingle();
      const v = st?.value as { recent?: string; saved_at?: string; minutes?: number } | null;
      if (v?.recent && v.saved_at && Date.now() - Date.parse(v.saved_at) < 50 * 60_000) resumeFrom = { recent: v.recent, minutes: v.minutes ?? 0 };
    }
    const opening = isGroupClass
      ? await buildGroupOpeningContext(classSessionId!)
      : await buildOpeningContext(learnerId, courseId, weekly ? { weeklyMinutes: Math.max(1, Math.round(weekly.maxSeconds / 60)) } : {}); // Section 4.4
    // A weekly session ends when the learner's minutes for the week run out, and never after 45 minutes.
    const classMs = weekly ? Math.min(CLASS_DURATION_MS, weekly.maxSeconds * 1000) : CLASS_DURATION_MS;
    const windDownMs = Math.max(0, classMs - 3 * 60 * 1000); // 3 min before the end

    // Hoisted so the same LLM instance can also drive context compaction
    // (Section 4.3) below, instead of spinning up a second one.
    const groqLlm = openai.LLM.withGroq({ model: 'openai/gpt-oss-20b' });
    const sessionStartedAt = Date.now(); // Section 5/6 — cost monitoring; also gates endClassTool below

    // Ends the class for BOTH sides. ctx.room.disconnect() only removes the
    // agent's own participant — confirmed live 2026-08-18/19 that the
    // learner's connection is untouched by it, so their client just sits in
    // a now-empty room with no agent and no signal to leave, showing
    // "waiting to connect" forever (exactly the bug reported). The learner
    // has to be explicitly removed server-side so their client gets a real
    // Disconnected event and actually returns to the lobby.
    async function endSession() {
      const apiKey = process.env.LIVEKIT_API_KEY;
      const apiSecret = process.env.LIVEKIT_API_SECRET;
      const serverUrl = process.env.LIVEKIT_URL;
      if (apiKey && apiSecret && serverUrl && ctx.room.name) {
        const rsc = new RoomServiceClient(serverUrl, apiKey, apiSecret);
        if (isGroupClass) {
          // A cohort class can have several learners in the room — remove
          // everyone except the agent's own participant, not just one identity.
          const ownIdentity = ctx.room.localParticipant?.identity;
          const participants = await rsc.listParticipants(ctx.room.name).catch(() => []);
          await Promise.all(
            participants
              .filter((p) => p.identity !== ownIdentity)
              .map((p) =>
                rsc.removeParticipant(ctx.room.name!, p.identity).catch((err) => {
                  console.error('[endSession] failed to remove participant', p.identity, err);
                }),
              ),
          );
        } else {
          await rsc.removeParticipant(ctx.room.name, learnerId).catch((err) => {
            console.error('[endSession] failed to remove learner participant:', err);
          });
        }
      }
      await ctx.room.disconnect();
    }

    // The tutor's own way to end a class early — the spec calls for this
    // explicitly ("if it sees the learner is not focused, they just end the
    // class"). True visual disengagement detection needs the vision work
    // that hasn't landed yet; until then this gives the tutor a real,
    // usable exit when the learner is clearly checked out. Confirmed live
    // 2026-08-18/19 that the model called this after only a few minutes on
    // ordinary conversation (a learner explaining the new camera feature to
    // someone nearby) — the description below is deliberately stricter, and
    // MIN_MINUTES_BEFORE_END_CLASS blocks it structurally regardless of
    // what the model decides.
    const endClassTool = llm.tool({
      description:
        "End the live class now. This is a LAST RESORT, not a normal way to wrap up — only use it if the learner has been unresponsive or clearly checked out for several minutes DESPITE you actively checking in more than once, or they explicitly ask to end the session. Talking about the platform, the camera, being tested, or anything off-topic is NOT disengagement — that's still an active, present learner. When in doubt, do not call this tool; keep teaching instead.",
      execute: async () => {
        const minutesElapsed = (Date.now() - sessionStartedAt) / 60000;
        if (minutesElapsed < MIN_MINUTES_BEFORE_END_CLASS) {
          return `Too early to end the class (only ${minutesElapsed.toFixed(1)} minutes in) — keep teaching instead.`;
        }
        setTimeout(() => void endSession(), 1500); // let the closing line finish playing
        return 'Ending the class now.';
      },
    });

    // Voice settings (Admin → Voice). Defaults reproduce the old behaviour exactly; see providers.ts.
    const voiceSettings = await loadVoiceSettings();
    console.log('[voice] settings', settingsLabel(voiceSettings));
    const vad = await silero.VAD.load();
    const tts = makeTts(voiceSettings, classTutor?.voice);
    const phrases = new PhraseCache(tts);

    const session = new voice.AgentSession({
      // Direct Deepgram STT. Previously routed through LiveKit's inference gateway
      // because this network (a dev machine on a "small"/mobile connection) had
      // flaky routing specifically to Deepgram's WebSocket endpoint — confirmed via
      // repeated raw WebSocket tests at the time. The agent worker now runs on
      // Railway (2026-08-17), which has clean connectivity, so that workaround's
      // reason no longer applies here; TTS already reuses this same Deepgram
      // account/key successfully in production. If STT errors start showing up in
      // `railway logs`, that's the signal to revert to
      // `new inference.STT({ model: 'deepgram/nova-2', language: 'en' })`.
      // Default (stt_mode 'cloud', stt_cloud 'deepgram'): new deepgram.STT({ model: 'nova-2', language: 'en' }).
      stt: makeStt(voiceSettings, vad),
      // Groq, through the OpenAI plugin's built-in Groq adapter (same plugin, a
      // different backend; no separate @livekit/agents-plugin-groq needed). Reads
      // GROQ_API_KEY from env.
      //
      // gpt-oss-20b is a reasoning model — it spends tokens on hidden chain-of-thought
      // before the visible reply, so give it enough headroom or short answers get cut
      // off empty (confirmed: 10 tokens produced pure reasoning and no reply; 100 was
      // enough). Groq's available model lineup changes often — recheck against
      // https://api.groq.com/openai/v1/models if this 404s again later.
      llm: groqLlm,
      // Deepgram (Aura) speaks the replies, on the same account and key as STT.
      // Male voice (Deepgram's real, current Aura-2 catalog, verified 2026-08-18)
      // to match the male avatar face — "asteria" was a female voice, a
      // mismatch confirmed live once the avatar's face became visible.
      // Default (tts_mode 'cloud'): new deepgram.TTS({ model: 'aura-2-orpheus-en' }).
      tts,
      vad,
      turnHandling: {
        interruption: { mode: 'vad', enabled: true }, // Section 4.2 — VAD interruption throttle
      },
    });

    // Shared-focus code-state injection assumes one learner's editor state
    // maps onto the session — that doesn't hold for a group class with
    // several learners each possibly looking at different things, so it's
    // simply not wired up for classSessionId-based dispatch.
    const stateInjector = isGroupClass ? null : new StateInjector(session, learnerId); // Section 4.1 — shared focus
    const compaction = new CompactionManager(session, ctx.room.name ?? 'unknown-room', groqLlm); // Section 4.3
    // With a programme tutor, raised hands go to the floor-control queue in the classroom instead.
    const handRaise = classTutor ? null : new HandRaiseListener(ctx.room, session); // live-class raise-hand
    const chatListener = new ChatListener(ctx.room, session); // live-class typed chat
    // Who is really in the room, quizzes, call-outs and the course's pictures (classroom.ts).
    // Never let a lookup problem stop the class: without pictures it still runs.
    let pictures: Awaited<ReturnType<typeof loadCoursePictures>> = [];
    try {
      const classCourse = classSessionId
        ? (await supabase.from('class_sessions').select('course_id, week_id').eq('id', classSessionId).maybeSingle()).data
        : courseId
          ? { course_id: courseId, week_id: null }
          : (await supabase.from('enrollments').select('course_id').eq('user_id', learnerId).order('last_viewed_at', { ascending: false, nullsFirst: false }).limit(1).maybeSingle()).data;
      pictures = await loadCoursePictures(classCourse?.course_id, (classCourse as { week_id?: string | null } | null)?.week_id ?? null);
    } catch (err) {
      console.error('[classroom] could not load course pictures', err);
    }
    const classroom = new Classroom(ctx.room, session, pictures, Boolean(classTutor));
    let classTimers: ReturnType<typeof setTimeout>[] = [];

    // Section 4.2 — interruption must be a server-side event, not client-triggered, so it
    // survives mobile network jitter. AgentSession's own VAD-mode interruption (configured
    // above) already cancels in-flight LLM/TTS generation server-side; this handler is the
    // hook point for additional server-side cleanup if that turns out to be insufficient
    // once real mobile testing starts, and also drives the shared-focus flush (Section 4.1).
    session.on(AgentSessionEventTypes.UserStateChanged, (ev) => {
      if (ev.newState === 'speaking') stateInjector?.flushOnSpeechStart();
    });
    // Every tutor reply is also sent as a caption: if the audio fails, the class can still read the lesson.
    // In a programme tutor's class the recent conversation is saved every 2 minutes, so a restarted
    // agent resumes the class instead of starting the welcome again.
    session.on(AgentSessionEventTypes.ConversationItemAdded, (ev) => {
      const item = ev.item as llm.ChatMessage;
      if (item.type === 'message' && item.role === 'assistant' && item.textContent?.trim()) publishJson(ctx.room, 'tutor-text', { text: item.textContent.trim(), at: Date.now() });
    });
    const saveState = async () => {
      if (!classTutor || !classSessionId) return;
      const recent = session.history.items
        .filter((i): i is llm.ChatMessage => i.type === 'message' && (i.role === 'user' || i.role === 'assistant'))
        .slice(-14)
        .map((m) => `${m.role === 'assistant' ? classTutor!.name : 'Learner'}: ${m.textContent ?? ''}`)
        .join('\n');
      await supabase.from('app_integrations').upsert({ key: `class_state:${classSessionId}`, value: { recent, saved_at: new Date().toISOString(), minutes: Math.round((Date.now() - sessionStartedAt) / 60000) }, updated_at: new Date().toISOString() });
    };
    const stateTimer = classTutor ? setInterval(() => void saveState().catch(() => undefined), 120_000) : null;
    session.on(AgentSessionEventTypes.Close, () => {
      if (stateTimer) clearInterval(stateTimer);
      stateInjector?.dispose();
      compaction.dispose();
      handRaise?.dispose();
      chatListener.dispose();
      classroom.dispose();
      classTimers.forEach(clearTimeout);
      void logSessionUsage(session, ctx.room.name ?? 'unknown-room', sessionStartedAt, {
        settings: changedFromDefaults(voiceSettings) ? settingsLabel(voiceSettings) : null,
        cachedChars: phrases.savedChars,
      });
      if (classTutor) void rememberClass(classTutor, classSessionId ?? null, session, classroom).catch((err) => console.error('[tutor] class memory failed', err));
      if (weekly) {
        const seconds = Math.min((Date.now() - sessionStartedAt) / 1000, weekly.maxSeconds + 60);
        const turns = session.history.items
          .filter((i): i is llm.ChatMessage => i.type === 'message' && (i.role === 'user' || i.role === 'assistant'))
          .map((m) => ({ role: m.role, text: m.textContent ?? '' }))
          .filter((t) => t.text.trim());
        void (async () => {
          await recordWeeklyUse(learnerId, weekly!.weekStart, seconds);
          await writeTutorNote({ learnerId, learnerName: '', courseId, room: ctx.room.name ?? '', seconds, turns });
        })()
          .catch((err) => console.error('[learning-loop] end of session failed', err))
          // A private session has nobody left to teach: free the place for the next learner.
          .finally(() => ctx.shutdown('weekly session closed'));
      }
    });

    // Real avatar (Simli) — see simli-avatar.ts for why this is a hand-port
    // of Simli's Python plugin rather than an official Node package (none
    // exists). SIMLI_FACE_ID picks which face renders; capped at
    // CLASS_DURATION_MINUTES so Simli's own session timer matches the
    // room-level one below rather than cutting the avatar off mid-class at
    // its 10-minute default.
    //
    // avatar.start() itself only confirms Simli's API *accepted* the join
    // request (confirmed live: it returns 200 "Agent Successfully Joined"
    // immediately) — it does NOT confirm Simli's avatar actually finished
    // connecting and publishing video. Confirmed live 2026-08-18: a real
    // class hung indefinitely on "Thinking…" with no avatar and no audio,
    // because output.audio was already pointed at the avatar's
    // DataStreamAudioOutput (see simli-avatar.ts) and nothing was ever on
    // the other end to receive and relay it back into the room — every
    // spoken reply vanished into a dead end instead of falling back to
    // normal voice. waitForJoin() is the only way to actually confirm the
    // avatar is live; on timeout, output.audio is rebuilt as a normal
    // direct-publish output (the exact defaults RoomIO itself uses — see
    // node_modules/@livekit/agents/dist/voice/room_io/room_io.js) so the
    // class degrades to voice-only instead of going silent.
    const simliFaceId = process.env.SIMLI_FACE_ID;
    if (simliFaceId) {
      const avatar = new SimliAvatarSession({
        faceId: simliFaceId,
        maxSessionLengthSeconds: CLASS_DURATION_MINUTES * 60,
      });
      try {
        await avatar.start(session, ctx.room);
        await avatar.waitForJoin({ timeout: 15000 });
        console.log('[simli] avatar joined and publishing');
      } catch (err) {
        console.error('[simli] avatar failed to join in time, falling back to voice-only:', err);
        session.output.audio = new voice.ParticipantAudioOutput(ctx.room, {
          sampleRate: 24000,
          numChannels: 1,
          trackPublishOptions: new TrackPublishOptions({ source: TrackSource.SOURCE_MICROPHONE }),
        });
      }
    }

    const { showCode, showSlide } = createTeachingScreenTools(ctx.room);
    // Confirmed live 2026-08-19: with showCode available in every course,
    // the tutor wrote a Python pandas demo mid-Entrepreneurship-class as an
    // "illustration" of a data concept — the tool being merely described as
    // Python-only wasn't enough to stop it reaching for it. There's no
    // course category column in the schema (courses only has title/
    // description/difficulty_level), so this is a title heuristic; revisit
    // if a real "track" column gets added later.
    const isProgrammingCourse = /python|program|coding|software|developer/i.test(opening.courseTitle ?? '');

    await session.start({
      agent: voice.Agent.create({
        instructions: `${classTutor ? classTutor.systemPrompt : opening.systemPrompt}

${classroom.briefing()}${voiceSettings.short_replies ? `

${SHORT_REPLIES_RULE}` : ''}`,
        tools: isProgrammingCourse
          ? { endClass: endClassTool, showCode, showSlide, ...classroom.tools() }
          : { endClass: endClassTool, showSlide, ...classroom.tools() },
      }),
      room: ctx.room,
      // RoomIO's default (closeOnDisconnect: true) tears down the whole
      // agent session the moment the ONE participant it's linked to
      // disconnects — built for 1-on-1. Confirmed live 2026-08-19 via a
      // real two-learner Entrepreneurship class: a learner joining ~7
      // minutes after the first (a genuinely ordinary "joined late", not a
      // disconnect) landed on a freshly restarted session that re-ran the
      // opening welcome from scratch instead of continuing — the first
      // learner's brief connection hiccup around then closed the session,
      // and the next join re-triggered a whole new job. For a scheduled
      // class with several learners coming and going, the class itself
      // should keep running until the hard time cap (or endClassTool),
      // never collapse just because whichever participant it happened to
      // link to first drops out.
      inputOptions: isGroupClass ? { closeOnDisconnect: false } : undefined,
    });

    await ctx.connect();
    await logConnectionEvent(ctx.room.name ?? 'unknown-room', 'connected'); // Section 4.5

    // Hard cap independent of Simli's own timer (see CLASS_DURATION_MS
    // comment above) — ends the whole class, not just the avatar's video,
    // so a drift between the two never leaves a voice-only tutor talking
    // into a frozen frame.
    classTimers = [
      setTimeout(() => {
        // A weekly session shorter than 5 minutes has no time for a "3 minutes left" warning.
        if (classMs < 5 * 60 * 1000) return;
        void (async () => {
          if (voiceSettings.cached_phrases) {
            // The fixed line is replayed from saved audio, then the tutor carries on in its own words.
            await session.say(FIXED.windDown, { audio: await phrases.stream(FIXED.windDown) }).waitForPlayout();
            session.generateReply({ instructions: "Without repeating the time warning, work toward a natural stopping point and sum up today's main idea in one or two sentences." });
          } else {
            session.generateReply({
              instructions:
                "Let the learner know, briefly, that this session is wrapping up in about 3 minutes — don't cut off what you're doing abruptly, just work toward a natural stopping point.",
            });
          }
        })().catch((err) => console.error('[voice] wind-down line failed', err));
      }, windDownMs),
      setTimeout(() => {
        void (async () => {
          if (voiceSettings.cached_phrases) {
            await Promise.resolve(session.interrupt().await).catch(() => undefined);
            await session.say(FIXED.goodbye, { audio: await phrases.stream(FIXED.goodbye), allowInterruptions: false }).waitForPlayout();
          }
        })()
          .catch((err) => console.error('[voice] goodbye line failed', err))
          .finally(() => void endSession());
      }, classMs),
    ];

    if (opening.preparedVideo) publishPreparedVideo(ctx.room, opening.preparedVideo);

    // The real class list, now that the tutor is in the room, then an opening that greets
    // every learner by name.
    const present = classroom.names();
    await classroom.announceRoster();
    classroom.markStarted();
    await session.generateReply({
      instructions: present.length
        ? `${
            resumeFrom
              ? `The class was interrupted by a technical problem about ${resumeFrom.minutes} minutes in, and you are back. Briefly apologise, then carry on from where you were. The last part of the class was:
${resumeFrom.recent}
`
              : classTutor
                ? classTutor.kind === 'office_hours'
                  ? `Open the office hour: greet everyone, say you are ${classTutor.name}, and that this is 30 minutes for their questions. Invite them to raise a hand or type a question.`
                  : `Open the class with your greeting: "${classTutor.greeting}" Then follow step 1 of the class structure.`
                : opening.openingLine
          } Greet each learner in the room by name (${present.join(', ')}), and within the first minute ask one of them by name a simple, friendly question to get them talking.`
        : opening.openingLine,
    });
  },
});

/**
 * After a programme tutor's class: a short summary (topics, what was hard, questions, homework) for the
 * next class, the transcript (text only, kept 6 months), and each learner's memory from the recall quiz.
 */
async function rememberClass(t: ClassTutor, classSessionId: string | null, session: voice.AgentSession, classroom: Classroom) {
  const turns = session.history.items
    .filter((i): i is llm.ChatMessage => i.type === 'message' && (i.role === 'user' || i.role === 'assistant'))
    .map((m) => `${m.role === 'assistant' ? t.name : 'Learner'}: ${m.textContent ?? ''}`)
    .filter((l) => l.trim().length > 8);
  const transcript = turns.join('\n');
  const attendees = [...classroom.attended];
  let notes = { summary: '', topics: [] as string[], confusing: [] as string[], questions: [] as string[], homework: '' };
  if (process.env.GROQ_API_KEY && transcript.length > 200) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        response_format: { type: 'json_object' },
        max_tokens: 1200,
        messages: [
          { role: 'system', content: 'From a class transcript, write JSON: summary (2-3 sentences: what was taught and how it went), topics (short topic names taught), confusing (topics learners found hard or got wrong), questions (questions learners asked), homework (what learners were asked to do before next class, or ""). Factual and minimal: no personal details.' },
          { role: 'user', content: transcript.slice(-24000) },
        ],
      }),
    }).catch(() => null);
    const j = res?.ok ? ((await res.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null) : null;
    try {
      notes = { ...notes, ...JSON.parse(j?.choices?.[0]?.message?.content ?? '{}') };
    } catch {
      /* keep the empty notes */
    }
  }
  const wrong = new Map<string, string[]>();
  const right = new Map<string, string[]>();
  for (const q of classroom.quizzes) {
    for (const id of q.wrong) wrong.set(id, [...(wrong.get(id) ?? []), q.question]);
    for (const id of q.right) right.set(id, [...(right.get(id) ?? []), q.question]);
  }
  await saveClassMemory({
    slug: t.slug,
    week: t.week,
    classSessionId,
    groupRef: classSessionId,
    attendees,
    summary: String(notes.summary || 'Class held.').slice(0, 2000),
    topics: (notes.topics ?? []).map(String).slice(0, 12),
    confusing: [...new Set([...(notes.confusing ?? []).map(String), ...classroom.quizzes.filter((q) => q.wrong.length > q.right.length).map((q) => q.question)])].slice(0, 12),
    questions: (notes.questions ?? []).map(String).slice(0, 20),
    recall: Object.fromEntries(classroom.quizzes.map((q) => [q.question, { right: q.right.length, wrong: q.wrong.length }])),
    transcript,
    homework: String(notes.homework || ''),
  });
  await updateLearnerMemory(t.slug, attendees, wrong, right);
}

cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: 'ai-tutor',
    // Each class runs in its own child process, which loads the VAD model and
    // compiles TypeScript on start. 10s (the default) is too short on slower
    // machines and on cold-started hosts, so the job was dropped silently.
    initializeProcessTimeout: 60 * 1000,
  }),
);
