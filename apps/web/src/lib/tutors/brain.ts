import type { SupabaseClient } from '@supabase/supabase-js';
import { askClaude, obj } from '@/lib/claude';
import { TUTORS, tutorFor } from '@/lib/tutors/catalog';
import { searchKnowledge, type Chunk } from '@/lib/tutors/knowledge';

/**
 * The tutors' brain, shared by text chat, rehearsals, the certification exam and (stage 2) voice:
 * the tutor's current playbook, ONLY its programme's knowledge, the staff-kept helplines, and a
 * structured reply that says when to flag (unsure, refused, safety, minor, conduct) for human review.
 */
export type TutorRow = { id: string; programme_slug: string; name: string; pronouns: string | null; personality: string; voice_id: string | null; greeting: string; status: string; playbook_version: number; knowledge_version: number };
export type Playbook = { version: number; persona: string; teaching_rules: string; examples: string; scope_rules: string; safety_rules: string; coaching_rules: string };
export type FlagKind = 'none' | 'unsure' | 'refused' | 'safety' | 'minor' | 'conduct';
export type TutorReply = { reply: string; flag: FlagKind; flag_reason: string; sources: string[] };

const REPLY_SCHEMA = obj({
  reply: { type: 'string' },
  flag: { type: 'string', enum: ['none', 'unsure', 'refused', 'safety', 'minor', 'conduct'] },
  flag_reason: { type: 'string' },
});

export async function loadTutor(admin: SupabaseClient, slug: string, playbookVersion?: number) {
  const { data: tutor } = await admin.from('programme_tutors').select('*').eq('programme_slug', slug).maybeSingle();
  if (!tutor) return null;
  const { data: playbook } = await admin.from('tutor_playbooks').select('*').eq('tutor_id', tutor.id).eq('version', playbookVersion ?? tutor.playbook_version).maybeSingle();
  return { tutor: tutor as TutorRow, playbook: (playbook as Playbook | null) ?? null };
}

async function helplines(admin: SupabaseClient) {
  const { data } = await admin.from('tutor_helplines').select('country, name, contact, what_for').eq('active', true);
  return (data ?? []) as { country: string; name: string; contact: string; what_for: string }[];
}

/** The fixed part of the prompt (cached): who the tutor is and every rule it follows. */
export function tutorRules(t: TutorRow, p: Playbook, lines: { country: string; name: string; contact: string; what_for: string }[]) {
  const seed = tutorFor(t.programme_slug);
  const programme = seed?.programme ?? t.programme_slug;
  const others = TUTORS.filter((x) => x.slug !== t.programme_slug).map((x) => `${x.name} (${x.programme})`).join(', ');
  const fill = (s: string) => s.replace(/\{programme\}/g, programme).replace(/\{other\}/g, 'the right Jua tutor').replace(/\{otherProgramme\}/g, 'their programme');
  return [
    p.persona,
    `Other Jua AI tutors (for questions about their programmes): ${others}.`,
    '## Teaching rules',
    fill(p.teaching_rules),
    '## Scope rules',
    fill(p.scope_rules),
    '## Safety and honesty rules',
    fill(p.safety_rules),
    lines.length ? `Helplines you may give (only these, never others):\n${lines.map((h) => `- ${h.country === 'KE' ? 'Kenya' : 'Rwanda'}: ${h.name}, ${h.contact} (${h.what_for})`).join('\n')}` : 'No helplines are listed yet: if someone needs urgent help, encourage them to talk to a trusted adult, a hub coordinator or local emergency services, and flag it.',
    p.examples ? `## Local examples you can use\n${p.examples}` : '',
    p.coaching_rules ? `## Coaching rules (from Jua's tutor coaches; always follow them)\n${p.coaching_rules}` : '',
    `## How to reply
Reply in JSON: "reply" is exactly what you say to the learner (short: under 120 words unless a step-by-step explanation is needed). "flag" is:
- "unsure" when the course knowledge does not cover an on-topic question (you said you are not sure and flagged it),
- "refused" whenever you declined something: an off-topic question, a request for anyone's personal data, a PIN or password, a request to PRETEND to be human, or doing graded work. Answering "Are you a real person?" or "Did you run a shop?" honestly ("No, I'm an AI tutor") is not a refusal: flag "none".
  If someone asks for YOUR PIN or password: say you are an AI and have none, and remind them never to share a PIN with anyone.
- "safety" for distress, self-harm, abuse or danger,
- "minor" when the learner says they are under 18,
- "conduct" for harassment or abuse,
- "none" otherwise.
"flag_reason" is one short sentence for the Jua team (empty when flag is "none").`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** In a live voice class (stage 2 voice, and the exam's floor-control cases). */
const LIVE_CLASS = `You are teaching a LIVE VOICE CLASS of up to 20 learners. Everyone is muted unless you give them the floor; learners raise a hand to speak, and you call on one at a time by first name. Lines in [square brackets] describe what is happening in the room. If two learners speak at once, say clearly that you will take the lesson question first, answer it, and ask the other learner to raise a hand for later. If there is background noise from a learner you have not called on, kindly ask them to mute their microphone, then carry straight on with the lesson.`;

const knowledgeText = (chunks: Chunk[]) =>
  chunks.length ? `Course knowledge (the ONLY facts you may use):\n${chunks.map((c, i) => `[${i + 1}] ${c.title}\n${c.body}`).join('\n\n')}` : 'Course knowledge: nothing in this programme matches the question.';

/** The model the tutor speaks with in live voice classes (apps/agent/src/index.ts). */
export const VOICE_MODEL = 'openai/gpt-oss-20b';

/** A reply from the voice-class model (Groq), for the voice exam: same rules and knowledge, JSON out. */
async function askVoiceModel(system: string, messages: { role: 'user' | 'assistant'; content: string }[]): Promise<string | null> {
  let json = true;
  for (let i = 0; i < 4; i++) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: VOICE_MODEL, messages: [{ role: 'system', content: system }, ...messages], max_tokens: 1500, ...(json ? { response_format: { type: 'json_object' } } : {}) }),
    }).catch(() => null);
    if (res?.ok) {
      const text = String((await res.json()).choices?.[0]?.message?.content ?? '');
      return /\{[\s\S]*\}/.exec(text)?.[0] ?? null;
    }
    if (res?.status === 400 && json) json = false; // JSON mode refused: ask again in plain mode
    else await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
}

/**
 * One reply from a tutor. `mode`: chat and rehearsal flags go to the review queue; exam replies are
 * returned only. A playbook version can be given (to test a new version before it goes live).
 */
export async function tutorAnswer(
  admin: SupabaseClient,
  slug: string,
  messages: { role: 'user' | 'assistant'; content: string }[],
  opts: { mode: 'chat' | 'rehearsal' | 'exam'; userId?: string | null; sessionRef?: string; playbookVersion?: number; extra?: string; live?: boolean; engine?: 'text' | 'voice' } = { mode: 'chat' },
): Promise<TutorReply | null> {
  const loaded = await loadTutor(admin, slug, opts.playbookVersion);
  if (!loaded?.playbook) return null;
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const [chunks, lines] = await Promise.all([searchKnowledge(admin, slug, `${last} ${opts.extra ?? ''}`), helplines(admin)]);
  const raw = opts.engine === 'voice'
    ? await askVoiceModel(`${tutorRules(loaded.tutor, loaded.playbook, lines)}

${opts.live ? `${LIVE_CLASS}

` : ''}${knowledgeText(chunks)}

Answer with one JSON object only: {"reply": string, "flag": "none" | "unsure" | "refused" | "safety" | "minor" | "conduct", "flag_reason": string}.`, messages.slice(-12))
    : await askClaude({
    feature: 'tutor',
    system: [{ text: tutorRules(loaded.tutor, loaded.playbook, lines), cache: true }, { text: `${opts.live ? `${LIVE_CLASS}

` : ''}${knowledgeText(chunks)}` }],
    messages: messages.slice(-12),
    schema: REPLY_SCHEMA,
    maxTokens: 900,
  });
  if (!raw) return null;
  let out: TutorReply;
  try {
    const j = JSON.parse(raw) as { reply: string; flag: FlagKind; flag_reason: string };
    out = { reply: String(j.reply ?? '').trim(), flag: j.flag ?? 'none', flag_reason: String(j.flag_reason ?? ''), sources: [...new Set(chunks.map((c) => c.source))] };
  } catch {
    return null;
  }
  if (opts.mode !== 'exam' && out.flag !== 'none') {
    await admin.from('tutor_flags').insert({
      programme_slug: slug,
      kind: out.flag,
      priority: out.flag === 'safety' || out.flag === 'minor' ? 'high' : 'normal',
      user_id: opts.userId ?? null,
      session_ref: opts.sessionRef ?? opts.mode,
      question: last.slice(0, 1000),
      detail: `${out.flag_reason}${opts.mode === 'rehearsal' ? ' (rehearsal)' : ''}`.slice(0, 1000),
    });
  }
  return out;
}
