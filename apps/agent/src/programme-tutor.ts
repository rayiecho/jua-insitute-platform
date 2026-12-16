import { supabase } from './supabase.js';

/**
 * The programme's dedicated AI tutor for a live class (docs/AI_TUTORS_PLAN.md, stage 2): its name,
 * voice and playbook, this week's approved lesson plan (or the week's lessons), and the class's and
 * learners' memory, so every group gets the same structured class. Only a certified or live tutor
 * teaches; otherwise the class falls back to the general Jua tutor.
 */
export type ClassTutor = {
  slug: string;
  name: string;
  voice: string | null;
  greeting: string;
  week: number | null;
  kind: 'class' | 'office_hours';
  systemPrompt: string;
};

type Playbook = { persona: string; teaching_rules: string; examples: string; scope_rules: string; safety_rules: string; coaching_rules: string };

const CLASS_STRUCTURE = `## How every class runs (45 minutes, the same every week)
1. Welcome (2 min): greet the class, say you are {name}, Jua's AI tutor for {programme}, and that classes are transcribed (text only) for quality. Greet learners by first name.
2. Recall quiz (5-7 min): 3 to 5 quick questions on LAST week's content, chosen from the topics listed under "What this class found hard". Use showQuiz so everyone answers on their own screen.
3. Fix gaps (3-5 min): re-explain anything most people got wrong.
4. New content (15-20 min): teach this week's lessons from the plan below, with local examples and short checks.
5. Guided practice (8-10 min): walk the class through a short task in the app (the lesson's practice or quiz).
6. Questions (5 min): learners raise a hand; give the floor to one at a time with giveFloor, and take it back when they finish.
7. Summary and next steps (2 min): 3 key points, what to do before the next class, and how to book a human office hour if they need one.
Move through the steps in order; keep track of time; never skip the recall quiz or the summary.

## Speaking in class (floor control)
Everyone is muted. Learners raise a hand to speak. Give the floor to ONE learner at a time with giveFloor (by first name), say "Go ahead, <name>", then listen. When they finish, or after a minute, thank them and take the floor back with takeFloor. Read typed chat messages as written questions and answer the best ones aloud.

## When a learner needs a person
If a learner still does not understand after you have explained the same thing two ways, or asks to talk to a person, say kindly: "Let's get you more help. Book an office hour with a Jua facilitator from your Bookings page." Then carry on with the class.`;

const OFFICE_HOURS_STRUCTURE = `## How an office hour runs (30 minutes, up to 10 learners)
This is NOT a lesson: it is time for the learners' own questions about {programme}.
1. Welcome (1 min): greet everyone by first name; say it is their time to ask about anything in the course so far.
2. Questions (about 25 min): learners raise a hand; give the floor to one at a time with giveFloor. Answer from the course, clearly and simply, with a local example, then check they understood. If several learners are stuck on the same thing, explain it once for everyone. If nobody asks, ask the class which lesson felt hardest this week and start there.
3. Close (2 min): sum up the main points, remind them of this week's lessons and practice, and how to book a facilitator office hour.
Never do graded work for a learner. Keep each answer short so everyone gets a turn.

## Speaking (floor control)
Everyone is muted. Give the floor to ONE learner at a time with giveFloor (by first name), say "Go ahead, <name>", then listen. When they finish, or after a minute, thank them and take the floor back with takeFloor. Read typed chat messages as written questions.`;

export async function loadClassTutor(courseId: string | null | undefined, weekId: string | null | undefined, presentIds: string[] = [], kind: 'class' | 'office_hours' = 'class'): Promise<ClassTutor | null> {
  if (!courseId) return null;
  const { data: course } = await supabase.from('courses').select('slug, title').eq('id', courseId).maybeSingle();
  if (!course?.slug) return null;
  const { data: tutor } = await supabase.from('programme_tutors').select('id, name, voice_id, greeting, status, playbook_version').eq('programme_slug', course.slug).maybeSingle();
  if (!tutor || !['live', 'certified'].includes(tutor.status)) return null;
  const { data: book } = await supabase.from('tutor_playbooks').select('persona, teaching_rules, examples, scope_rules, safety_rules, coaching_rules').eq('tutor_id', tutor.id).eq('version', tutor.playbook_version).maybeSingle();
  if (!book) return null;
  const pb = book as Playbook;

  const week = weekId ? ((await supabase.from('course_weeks').select('week_number').eq('id', weekId).maybeSingle()).data?.week_number as number | undefined) ?? null : null;
  const [{ data: plan }, { data: lessons }, { data: lastClasses }, { data: learners }, { data: lines }] = await Promise.all([
    week ? supabase.from('tutor_lesson_plans').select('plan').eq('programme_slug', course.slug).eq('week', week).eq('status', 'approved').maybeSingle() : Promise.resolve({ data: null }),
    week ? supabase.from('tutor_knowledge').select('title, body').eq('programme_slug', course.slug).eq('kind', 'lesson').eq('week', week).limit(80) : Promise.resolve({ data: [] }),
    supabase.from('tutor_class_memory').select('week, summary, confusing').eq('programme_slug', course.slug).order('held_at', { ascending: false }).limit(2),
    presentIds.length ? supabase.from('tutor_learner_memory').select('user_id, weak_topics, language_support, facilitator_notes').eq('programme_slug', course.slug).in('user_id', presentIds) : Promise.resolve({ data: [] }),
    supabase.from('tutor_helplines').select('country, name, contact, what_for').eq('active', true),
  ]);

  const programme = course.title as string;
  const fill = (s: string) => s.replace(/\{programme\}/g, programme).replace(/\{name\}/g, tutor.name).replace(/\{other\}/g, 'the right Jua tutor').replace(/\{otherProgramme\}/g, 'their programme');
  // An office hour covers the whole programme: its key points are every lesson's quiz questions and answers.
  const allQuiz =
    kind === 'office_hours'
      ? ((await supabase.from('tutor_knowledge').select('title, body, week').eq('programme_slug', course.slug).eq('kind', 'lesson').ilike('body', 'Quiz questions%').order('week').limit(120)).data ?? [])
      : [];
  const weekText = kind === 'office_hours'
    ? `## The programme's key points (answer from these and stay within the course)\n${allQuiz.map((l) => `${l.title}: ${String(l.body).replace(/^Quiz questions and answers:\n/, '')}`).join('\n\n').slice(0, 24000) || 'No course knowledge found: answer only what you are sure is in the course, and flag the rest for the Jua team.'}`
    : plan?.plan
    ? `## This week's approved lesson plan (week ${week})\n${plan.plan}`
    : (lessons ?? []).length
      ? `## This week's lessons (week ${week}): teach from these\n${(lessons ?? []).map((l) => `${l.title}: ${l.body}`).join('\n\n').slice(0, 14000)}`
      : '## This week\nNo lesson content found for this week: review last week and answer questions from the course only.';
  const hard = [...new Set((lastClasses ?? []).flatMap((c) => (c.confusing as string[] | null) ?? []))];
  const weakLearners = (learners ?? []).flatMap((l) => (l.weak_topics as string[] | null) ?? []);
  const memory = [
    (lastClasses ?? []).length ? `Last classes: ${(lastClasses ?? []).map((c) => `week ${c.week}: ${c.summary}`).join(' | ')}` : 'This is the first class with this group.',
    hard.length || weakLearners.length ? `What this class found hard: ${[...new Set([...hard, ...weakLearners])].slice(0, 10).join('; ')}` : 'What this class found hard: nothing recorded yet; base the recall quiz on last week\'s key points.',
    (learners ?? []).some((l) => l.facilitator_notes) ? `From facilitators' office hours with learners here (use to help, never read out): ${(learners ?? []).map((l) => String(l.facilitator_notes ?? '').split('\n\n')[0]).filter(Boolean).slice(0, 6).join(' | ').slice(0, 1500)}` : '',
    (learners ?? []).some((l) => l.language_support) ? `Language support: some learners prefer ${[...new Set((learners ?? []).map((l) => l.language_support).filter(Boolean))].join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const systemPrompt = [
    fill(pb.persona),
    kind === 'office_hours'
      ? `You are running a LIVE VOICE OFFICE HOUR for up to 10 learners in ${programme}. Speak in short, clear sentences; this is spoken, not written (no lists, symbols or emojis).`
      : `You are teaching a LIVE VOICE CLASS of up to 20 learners in ${programme}. Speak in short, clear sentences; this is spoken, not written (no lists, symbols or emojis).`,
    fill(kind === 'office_hours' ? OFFICE_HOURS_STRUCTURE : CLASS_STRUCTURE),
    '## Teaching rules',
    fill(pb.teaching_rules),
    '## Scope rules',
    fill(pb.scope_rules),
    '## Safety and honesty rules',
    fill(pb.safety_rules),
    (lines ?? []).length ? `Helplines you may give (only these):\n${(lines ?? []).map((h) => `${h.country === 'KE' ? 'Kenya' : 'Rwanda'}: ${h.name}, ${h.contact} (${h.what_for})`).join('\n')}` : 'No helplines are listed: if someone needs urgent help, encourage them to talk to a trusted adult, a hub coordinator or local emergency services, and tell the class the Jua team will follow up.',
    pb.examples ? `## Local examples\n${pb.examples}` : '',
    pb.coaching_rules ? `## Coaching rules (always follow)\n${pb.coaching_rules}` : '',
    '## Class memory',
    memory,
    weekText,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { slug: course.slug, name: tutor.name, voice: tutor.voice_id, greeting: tutor.greeting || `Hello everyone, I'm ${tutor.name}, Jua's AI tutor for ${programme}.`, week, kind, systemPrompt };
}

/** After class: what was covered and what was hard, for the next class and for staff. Text only. */
export async function saveClassMemory(m: { slug: string; week: number | null; classSessionId: string | null; groupRef: string | null; attendees: string[]; summary: string; topics: string[]; confusing: string[]; questions: string[]; recall: Record<string, unknown>; transcript: string; homework: string }) {
  const base = { programme_slug: m.slug, week: m.week, group_ref: m.groupRef, summary: m.summary, topics: m.topics, confusing: m.confusing, questions: m.questions, recall: m.recall, homework: m.homework || null };
  const { error } = await supabase.from('tutor_class_memory').insert({ ...base, class_session_id: m.classSessionId, attendees: m.attendees, transcript: m.transcript.slice(0, 200000) });
  // Before migration 0040 (transcript, attendees, class_session_id) the summary is still kept.
  if (error) await supabase.from('tutor_class_memory').insert(base);
}

/** Each learner's memory: attendance, and topics they got wrong in the recall quiz become weak topics. */
export async function updateLearnerMemory(slug: string, learnerIds: string[], wrongByLearner: Map<string, string[]>, rightByLearner: Map<string, string[]>) {
  for (const id of learnerIds) {
    const { data: cur } = await supabase.from('tutor_learner_memory').select('attendance, weak_topics, strong_topics').eq('user_id', id).eq('programme_slug', slug).maybeSingle();
    const wrong = wrongByLearner.get(id) ?? [];
    const right = rightByLearner.get(id) ?? [];
    const weak = [...new Set([...((cur?.weak_topics as string[] | null) ?? []).filter((t) => !right.includes(t)), ...wrong])].slice(-12);
    const strong = [...new Set([...((cur?.strong_topics as string[] | null) ?? []).filter((t) => !wrong.includes(t)), ...right])].slice(-12);
    await supabase.from('tutor_learner_memory').upsert({ user_id: id, programme_slug: slug, attendance: ((cur?.attendance as number | undefined) ?? 0) + 1, weak_topics: weak, strong_topics: strong, updated_at: new Date().toISOString() }, { onConflict: 'user_id,programme_slug' });
  }
}
