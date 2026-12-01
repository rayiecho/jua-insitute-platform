import { ParticipantKind, RoomEvent, type Participant, type RemoteParticipant, type Room } from '@livekit/rtc-node';
import { llm, type voice } from '@livekit/agents';
import { z } from 'zod';
import { publishJson } from './room-interactions.js';
import { supabase } from './supabase.js';

/**
 * The live classroom: who is really in the room (by name, as they join and leave), quick quizzes
 * everyone answers on their own screen, "your turn" call-outs, and the course's own pictures on
 * the shared screen. Rendered by apps/web/src/components/tutor/TeachingScreen.tsx + CallOn.
 */

const decoder = new TextDecoder();
const QUIZ_SECONDS = 20;

export type Picture = { url: string; caption: string };

/** Lesson illustrations for this course (this week first), so the tutor can show real pictures. */
export async function loadCoursePictures(courseId: string | null | undefined, weekId?: string | null): Promise<Picture[]> {
  if (!courseId) return [];
  const { data } = await supabase.from('curriculum_nodes').select('week_id, blocks, content_status').eq('course_id', courseId).not('external_id', 'is', null);
  const pics: (Picture & { here: boolean })[] = [];
  for (const n of data ?? []) {
    if (n.content_status === 'draft') continue;
    for (const b of (n.blocks ?? []) as { type: string; url?: string; alt?: string }[]) {
      if (b.type === 'illustration' && b.url && b.alt) pics.push({ url: b.url, caption: b.alt, here: n.week_id === weekId });
    }
  }
  return pics.sort((a, b) => Number(b.here) - Number(a.here)).slice(0, 24).map(({ url, caption }) => ({ url, caption }));
}

export class Classroom {
  private quiz: { id: string; question: string; options: string[]; answer: number; answers: Map<string, { name: string; option: number }>; timer: NodeJS.Timeout } | null = null;
  private started = false;

  constructor(
    private readonly room: Room,
    private readonly session: voice.AgentSession,
    private readonly pictures: Picture[],
  ) {
    room.on(RoomEvent.ParticipantConnected, this.onJoin);
    room.on(RoomEvent.ParticipantDisconnected, this.onLeave);
    room.on(RoomEvent.DataReceived, this.onData);
    room.on(RoomEvent.ActiveSpeakersChanged, this.onSpeakers);
  }

  // The voice pipeline hears ONE learner at a time (the "linked" participant). In a group class
  // the tutor follows the conversation: whoever it calls on, raises a hand, or starts speaking.
  private lastSwitch = 0;
  private listenTo(identity: string, why: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const io = (this.session as any)._roomIO as { setParticipant?: (id: string | null) => void; linkedParticipant?: RemoteParticipant } | undefined;
    if (!io?.setParticipant || io.linkedParticipant?.identity === identity) return;
    io.setParticipant(identity);
    this.lastSwitch = Date.now();
    const name = this.learners().find((p) => p.identity === identity)?.name;
    if (name) void this.say(`[You are now hearing ${name}. What you hear next is ${name} speaking: reply to ${name} by name.]`);
    console.log(`[classroom] now listening to ${identity} (${why})`);
  }

  private onSpeakers = (speakers: Participant[]) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const linked = ((this.session as any)._roomIO as { linkedParticipant?: RemoteParticipant } | undefined)?.linkedParticipant?.identity;
    const learnerIds = new Set(this.learners().map((p) => p.identity));
    const talking = speakers.filter((p) => learnerIds.has(p.identity));
    if (!talking.length || talking.some((p) => p.identity === linked)) return;
    // Do not jump between people mid-sentence: at most one switch every 2 seconds.
    if (Date.now() - this.lastSwitch < 2000) return;
    this.listenTo(talking[0].identity, 'speaking');
  };

  /** Learners (not the tutor or its avatar) in the room right now. */
  learners(): RemoteParticipant[] {
    return [...this.room.remoteParticipants.values()].filter((p) => p.kind !== ParticipantKind.AGENT && !/^(agent|simli|avatar)/i.test(p.identity));
  }
  names(): string[] {
    return this.learners().map((p) => (p.name || '').trim()).filter(Boolean);
  }

  /** Call once the class has started; joins/leaves after this are announced to the tutor. */
  markStarted() {
    this.started = true;
  }

  /** The live-class rules, added to the tutor's instructions at the start (the names follow once connected). */
  briefing(): string {
    const pics = this.pictures.length
      ? `\n\nPictures you can put on the screen with showPicture (use the number): ${this.pictures.map((p, i) => `${i + 1}. ${p.caption}`).join('; ')}. Show one when it makes the idea easier to see.`
      : '';
    return (
      'LIVE CLASS. You will be given the list of learners in the room. ' +
      'Only ever call learners by those exact names. You will be told when someone joins or leaves. Never invent names or use placeholder names. ' +
      'Make this class lively and two-way, not a lecture: every 2 to 3 minutes do something that makes learners act. Use callOn to ask a named learner a direct question; use showQuiz for a quick multiple-choice check that everyone answers on their own screen; ask someone to explain an idea back in their own words. ' +
      'After a quiz, you will receive who chose what: praise correct answers by name and gently fix wrong ones by name, explaining why. ' +
      'Illustrate as you talk: show a slide or a picture when you start a new idea, and refer to what is on the screen. Use local, everyday examples (the duka, the chama, the farm, M-Pesa, school).' +
      pics
    );
  }

  /** Tell the tutor exactly who is in the room right now. */
  announceRoster() {
    const names = this.names();
    return this.say(names.length ? `[Learners in the room right now: ${names.join(', ')}.]` : '[No learner has joined yet. Wait for someone to join before teaching.]');
  }

  private say(text: string) {
    const agent = this.session.currentAgent;
    const ctx = agent.chatCtx.copy();
    ctx.addMessage({ role: 'system', content: text });
    return agent.updateChatCtx(ctx);
  }

  private onJoin = (p: RemoteParticipant) => {
    if (!this.started || p.kind === ParticipantKind.AGENT) return;
    const name = p.name || 'A learner';
    void this.say(`[${name} just joined the class. In the room now: ${this.names().join(', ')}.]`).then(() =>
      this.session.generateReply({ instructions: `Warmly welcome ${name} by name in one short sentence, tell them in a few words what the class is on, then carry on.` }),
    );
  };

  private onLeave = (p: RemoteParticipant) => {
    if (!this.started || p.kind === ParticipantKind.AGENT) return;
    const next = this.learners().find((x) => x.identity !== p.identity);
    if (next) this.listenTo(next.identity, `${p.name} left`);
    void this.say(`[${p.name || 'A learner'} left the class. In the room now: ${this.names().join(', ') || 'nobody'}. Do not call on ${p.name || 'them'} any more.]`);
  };

  private onData = (payload: Uint8Array, participant?: RemoteParticipant, _kind?: unknown, topic?: string) => {
    if (topic === 'hand-raise' && participant) {
      try {
        if ((JSON.parse(decoder.decode(payload)) as { raised?: boolean }).raised) this.listenTo(participant.identity, 'raised hand');
      } catch {
        // ignore
      }
      return;
    }
    if (topic !== 'quiz-answer' || !this.quiz) return;
    try {
      const msg = JSON.parse(decoder.decode(payload)) as { id: string; option: number };
      if (msg.id !== this.quiz.id || typeof msg.option !== 'number') return;
      const who = participant?.identity ?? `anon-${this.quiz.answers.size}`;
      this.quiz.answers.set(who, { name: participant?.name || 'A learner', option: msg.option });
      if (this.quiz.answers.size >= Math.max(1, this.learners().length)) this.closeQuiz();
    } catch {
      // ignore malformed answers
    }
  };

  private closeQuiz() {
    const q = this.quiz;
    if (!q) return;
    clearTimeout(q.timer);
    this.quiz = null;
    const tally = q.options.map((_, i) => [...q.answers.values()].filter((a) => a.option === i).length);
    publishJson(this.room, 'teaching-screen', { type: 'quiz', id: q.id, question: q.question, options: q.options, reveal: true, answer: q.answer, tally });
    const answered = [...q.answers.values()];
    const silent = this.names().filter((n) => !answered.some((a) => a.name === n));
    const lines = answered.map((a) => `${a.name} chose "${q.options[a.option]}" (${a.option === q.answer ? 'correct' : 'not correct'})`);
    void this.session.generateReply({
      instructions:
        `The quiz "${q.question}" is closed. The right answer is "${q.options[q.answer]}". ` +
        (lines.length ? `Answers: ${lines.join('; ')}. ` : 'Nobody answered. ') +
        (silent.length ? `Did not answer: ${silent.join(', ')}. ` : '') +
        'React by name: praise who got it right, and for anyone who chose a wrong answer, kindly explain why the right answer is right. If someone did not answer, invite them by name to try the next one. Then move on.',
    });
  }

  tools() {
    const showQuiz = llm.tool({
      description:
        'Put a quick multiple-choice question on everyone\'s screen. Each learner taps an answer on their own screen; when all have answered (or after 20 seconds) the right answer is revealed and you are told who chose what, by name. Use it every few minutes to check understanding. After calling it, ask the question out loud and then stop talking and wait.',
      parameters: z.object({
        question: z.string().describe('Short, clear question'),
        options: z.array(z.string()).min(2).max(4).describe('2 to 4 short answer options'),
        answerIndex: z.number().int().min(0).max(3).describe('Index of the correct option (0 = first)'),
      }),
      execute: async ({ question, options, answerIndex }) => {
        if (this.quiz) this.closeQuiz();
        const id = `q${Date.now().toString(36)}`;
        this.quiz = { id, question, options, answer: Math.min(answerIndex, options.length - 1), answers: new Map(), timer: setTimeout(() => this.closeQuiz(), QUIZ_SECONDS * 1000) };
        publishJson(this.room, 'teaching-screen', { type: 'quiz', id, question, options, seconds: QUIZ_SECONDS });
        return `Quiz is on everyone's screen. Read the question out loud, then wait quietly. Answers will arrive within ${QUIZ_SECONDS} seconds.`;
      },
    });

    const callOn = llm.tool({
      description: 'Ask a specific learner who is in the room to answer: shows "Your turn, <name>" with your question on everyone\'s screen. Use the exact name from the class list.',
      parameters: z.object({
        name: z.string().describe('First name of a learner who is in the room right now'),
        question: z.string().describe('The short question you are asking them'),
      }),
      execute: async ({ name, question }) => {
        const present = this.names();
        const match = present.find((n) => n.toLowerCase() === name.trim().toLowerCase());
        if (!match) return `Nobody called ${name} is in the room. In the room now: ${present.join(', ') || 'nobody'}. Choose one of them.`;
        publishJson(this.room, 'call-on', { name: match, question, at: Date.now() });
        const who = this.learners().find((p) => (p.name || '').trim().toLowerCase() === match.toLowerCase());
        if (who) this.listenTo(who.identity, 'called on');
        return `"Your turn, ${match}" is on the screen. Ask your question out loud by name, then wait for ${match} to answer.`;
      },
    });

    const showPicture = llm.tool({
      description: 'Show one of the course\'s pictures on the shared screen (choose by its number from the list in your instructions) to illustrate what you are explaining.',
      parameters: z.object({ number: z.number().int().min(1).describe('Picture number from the list') }),
      execute: async ({ number }) => {
        const p = this.pictures[number - 1];
        if (!p) return this.pictures.length ? `There is no picture ${number}. Choose from 1 to ${this.pictures.length}.` : 'This course has no pictures yet: use showSlide instead.';
        publishJson(this.room, 'teaching-screen', { type: 'picture', url: p.url, caption: p.caption });
        return `Picture shown: ${p.caption}. Talk about what learners can see in it, and ask someone by name what they notice.`;
      },
    });

    return { showQuiz, callOn, showPicture };
  }

  dispose() {
    this.room.off(RoomEvent.ParticipantConnected, this.onJoin);
    this.room.off(RoomEvent.ParticipantDisconnected, this.onLeave);
    this.room.off(RoomEvent.DataReceived, this.onData);
    this.room.off(RoomEvent.ActiveSpeakersChanged, this.onSpeakers);
    if (this.quiz) clearTimeout(this.quiz.timer);
  }
}
