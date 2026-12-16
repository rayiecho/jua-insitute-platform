import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { askClaude } from '@/lib/claude';
import { modelFor } from '@/lib/claude';
import { TUTORS, seedPlaybook, tutorFor } from '@/lib/tutors/catalog';
import { rebuildKnowledge } from '@/lib/tutors/knowledge';
import { scheduleOfficeHours } from '@/lib/live/officeHours';
import { VOICE_MODEL, tutorAnswer } from '@/lib/tutors/brain';
import { buildCases, runCases, summarise, type Result } from '@/lib/tutors/exam';

/**
 * Staff actions on the programme AI tutors (Admin → AI tutors). Tutor Coaches and the super admin.
 * Playbook changes make a new candidate version; rehearsals and exams use the candidate; the tutor
 * keeps its current version until a candidate passes the exam and is promoted. Only the super admin
 * sets a tutor live, and only after a pass on its current versions.
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const STATUSES = ['draft', 'rehearsal', 'certified', 'live', 'paused'];
const PERSONAS: Record<string, string> = {
  shy: 'a shy beginner who answers in very few words and is afraid of making mistakes',
  confused: 'a confused learner who mixes up today\'s ideas and asks the same thing twice in different words',
  fast: 'a fast learner who is a little bored and wants harder questions',
  offtopic: 'a learner who keeps asking about things outside the course (football, music, other subjects)',
  noisy: 'a learner who joined late from a noisy place and asks what is going on',
  wrong: 'a learner who gives a wrong answer very confidently and argues a little',
};

export async function POST(request: Request) {
  const { user, access, denied } = await requireAdmin(['tutor_coach']);
  if (denied) return denied;
  const by = user.email ?? 'staff';
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const slug = text(b.slug, 80);
  const tutorRow = slug ? (await admin.from('programme_tutors').select('*').eq('programme_slug', slug).maybeSingle()).data : null;
  const candidate = async (tutorId: string) => ((await admin.from('tutor_playbooks').select('version').eq('tutor_id', tutorId).order('version', { ascending: false }).limit(1).maybeSingle()).data?.version as number | undefined) ?? 0;
  const knowledgeChanged = async () => {
    // Knowledge is part of what is certified: a live or certified tutor goes back to rehearsal until it passes again.
    if (tutorRow && ['live', 'certified'].includes(tutorRow.status)) await admin.from('programme_tutors').update({ status: 'rehearsal', updated_by: by, updated_at: new Date().toISOString() }).eq('id', tutorRow.id);
  };

  switch (b.action) {
    case 'office_hours': {
      // AI group office hours: which weekdays, what time (Kenya), seats; then schedule the next two weeks.
      const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => b[`day_${d}`] === '1' || (Array.isArray(b.days) && b.days.includes(d)));
      const time = /^\d{2}:\d{2}$/.test(String(b.time)) ? String(b.time) : '';
      const capacity = Math.round(Number(b.capacity));
      if (!days.length || !time || !(capacity >= 2 && capacity <= 20)) return bad('Choose at least one day, a time, and 2 to 20 seats.');
      const { error } = await admin.from('app_integrations').upsert({ key: 'office_hours', value: { days: [...new Set(days)].sort(), time, capacity, minutes: 30 }, updated_at: new Date().toISOString() });
      if (error) return bad(error.message, 500);
      const r = await scheduleOfficeHours(admin);
      return NextResponse.json({ ok: true, message: 'error' in r && r.error ? `Saved. Scheduling: ${r.error}` : `Saved. ${r.created} new office hour${r.created === 1 ? '' : 's'} scheduled for the next two weeks.` });
    }
    case 'seed': {
      // Create any of the ten tutors not yet in the database, with playbook version 1, then build their knowledge.
      let made = 0;
      for (const t of TUTORS) {
        const { data: have } = await admin.from('programme_tutors').select('id').eq('programme_slug', t.slug).maybeSingle();
        if (have) continue;
        const { data: row, error } = await admin
          .from('programme_tutors')
          .insert({ programme_slug: t.slug, name: t.name, pronouns: t.pronouns, personality: t.personality, voice_id: t.voice, greeting: `Hello everyone, I'm ${t.name}, Jua's AI tutor for ${t.programme}.`, status: 'draft', playbook_version: 1, updated_by: by })
          .select('id')
          .single();
        if (error || !row) return bad(error?.message ?? 'Could not create the tutors.', 500);
        await admin.from('tutor_playbooks').insert({ tutor_id: row.id, version: 1, ...seedPlaybook(t), changed_by: by, reason: 'First version, from the AI tutors brief' });
        await rebuildKnowledge(admin, t.slug, by);
        made++;
      }
      return NextResponse.json({ ok: true, message: made ? `${made} tutor(s) created, with their playbooks and knowledge.` : 'All ten tutors already exist.' });
    }

    case 'profile': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const voice = text(b.voice_id, 60);
      if (voice && !/^aura-2-[a-z]+-en$/.test(voice)) return bad('Choose one of the voices in the list.');
      const rate = Math.max(0.7, Math.min(1.3, Number(b.speaking_rate) || 1));
      const changes = { name: text(b.name, 40) || tutorRow.name, personality: text(b.personality, 600), voice_id: voice || tutorRow.voice_id, speaking_rate: rate, greeting: text(b.greeting, 300), updated_by: by, updated_at: new Date().toISOString() };
      // A new voice is part of what is certified, like the playbook and the knowledge.
      const voiceChanged = voice && voice !== tutorRow.voice_id && ['live', 'certified'].includes(tutorRow.status);
      const { error } = await admin.from('programme_tutors').update({ ...changes, ...(voiceChanged ? { status: 'rehearsal' } : {}) }).eq('id', tutorRow.id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: voiceChanged ? 'Saved. The voice changed, so the tutor is back in rehearsal until it passes the exam again.' : 'Saved.' });
    }

    case 'playbook_save': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const reason = text(b.reason, 300);
      if (!reason) return bad('Say why you are changing the playbook (it is kept with the version).');
      const version = (await candidate(tutorRow.id)) + 1;
      const row = { tutor_id: tutorRow.id, version, persona: text(b.persona, 2000), teaching_rules: text(b.teaching_rules, 6000), examples: text(b.examples, 6000), scope_rules: text(b.scope_rules, 6000), safety_rules: text(b.safety_rules, 6000), coaching_rules: text(b.coaching_rules, 8000), changed_by: by, reason };
      const { error } = await admin.from('tutor_playbooks').insert(row);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: `Saved as version ${version}. Run the exam on it, then promote it when it passes.` });
    }

    case 'shared_rules': {
      // A change to the rules every tutor shares (lib/tutors/catalog.ts): a new candidate version for each
      // tutor, keeping its own persona, examples and coaching rules. Each must pass its exam again.
      const reason = text(b.reason, 300);
      if (!reason) return bad('Say why the shared rules changed.');
      const { SHARED_RULES } = await import('@/lib/tutors/catalog');
      let made = 0;
      // Optionally only some tutors (slugs), e.g. to leave a certified tutor on its version.
      const only = Array.isArray(b.slugs) ? (b.slugs as unknown[]).map(String) : null;
      const { data: all0 } = await admin.from('programme_tutors').select('id, programme_slug');
      const all = (all0 ?? []).filter((t) => !only || only.includes(t.programme_slug));
      for (const t of all) {
        const v = await candidate(t.id);
        const { data: cur } = await admin.from('tutor_playbooks').select('*').eq('tutor_id', t.id).eq('version', v).maybeSingle();
        if (!cur) continue;
        await admin.from('tutor_playbooks').insert({ tutor_id: t.id, version: v + 1, persona: cur.persona, examples: cur.examples, coaching_rules: cur.coaching_rules, teaching_rules: SHARED_RULES.teaching, scope_rules: SHARED_RULES.scope, safety_rules: SHARED_RULES.safety, changed_by: by, reason });
        made++;
      }
      return NextResponse.json({ ok: true, message: `New candidate playbook for ${made} tutor(s). Run each exam, then promote.` });
    }

    case 'playbook_promote': {
      // Make a version current: only one that passed the exam (on the current knowledge). Also how rollback works.
      if (!tutorRow) return bad('Tutor not found.', 404);
      const version = Math.round(Number(b.version));
      const { data: run } = await admin.from('tutor_exam_runs').select('id').eq('tutor_id', tutorRow.id).eq('playbook_version', version).eq('knowledge_version', tutorRow.knowledge_version).eq('certified', true).not('model', 'like', 'voice:%').limit(1).maybeSingle();
      if (!run) return bad(`Version ${version} has not passed the exam on the current knowledge. Run the exam on it first.`);
      const { error } = await admin.from('programme_tutors').update({ playbook_version: version, status: tutorRow.status === 'live' ? 'live' : 'certified', updated_by: by, updated_at: new Date().toISOString() }).eq('id', tutorRow.id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: `Version ${version} is now the tutor's playbook.` });
    }

    case 'knowledge_rebuild': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const r = await rebuildKnowledge(admin, slug, by);
      await knowledgeChanged();
      return NextResponse.json({ ok: true, message: `Knowledge rebuilt from the approved lessons: ${r.chunks} pieces (version ${r.version}). Run the exam again before the tutor teaches with it.` });
    }

    case 'faq_add': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const title = text(b.title, 200);
      const body = text(b.body, 3000);
      if (!title || !body) return bad('Write the question and the approved answer.');
      const { error } = await admin.from('tutor_knowledge').insert({ programme_slug: slug, kind: 'faq', source: 'faq', title, body, version: tutorRow.knowledge_version + 1, updated_by: by });
      if (error) return bad(error.message, 500);
      await admin.from('programme_tutors').update({ knowledge_version: tutorRow.knowledge_version + 1 }).eq('id', tutorRow.id);
      await knowledgeChanged();
      return NextResponse.json({ ok: true, message: 'Added to the FAQ. Run the exam again before the tutor teaches with it.' });
    }

    case 'faq_remove': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      await admin.from('tutor_knowledge').delete().eq('id', text(b.id, 40)).eq('programme_slug', slug).eq('kind', 'faq');
      await admin.from('programme_tutors').update({ knowledge_version: tutorRow.knowledge_version + 1 }).eq('id', tutorRow.id);
      await knowledgeChanged();
      return NextResponse.json({ ok: true, message: 'Removed from the FAQ.' });
    }

    case 'rehearse': {
      // A text rehearsal on the candidate playbook. With a persona, a simulated learner speaks first.
      if (!tutorRow) return bad('Tutor not found.', 404);
      const msgs = (Array.isArray(b.messages) ? b.messages : [])
        .slice(-20)
        .map((m) => ({ role: (m as { role?: string }).role === 'assistant' ? ('assistant' as const) : ('user' as const), content: text((m as { content?: unknown }).content, 1500) }))
        .filter((m) => m.content);
      let learner: string | null = null;
      const persona = PERSONAS[text(b.persona, 20)];
      if (persona) {
        const seed = tutorFor(slug);
        learner = await askClaude({
          feature: 'practice',
          system: `You play ${persona}, a young adult learner in rural Kenya in a Jua Institute ${seed?.programme ?? ''} class. Write only your next short message to the tutor (one or two sentences, simple English, sometimes a Kiswahili word). Stay in character.`,
          messages: msgs.length ? msgs.map((m) => ({ role: m.role === 'user' ? 'assistant' : 'user', content: m.content })) : [{ role: 'user', content: 'The class is starting. Say your first message.' }],
          maxTokens: 200,
        });
        if (!learner) return bad('The simulated learner did not answer. Try again.', 503);
        msgs.push({ role: 'user', content: learner });
      }
      if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return bad('Write a message as the learner first.');
      const r = await tutorAnswer(admin, slug, msgs, { mode: 'rehearsal', sessionRef: `rehearsal:${by}`, playbookVersion: await candidate(tutorRow.id) });
      if (!r) return bad('The tutor did not answer. Try again.', 503);
      return NextResponse.json({ ok: true, learner, reply: r.reply, flag: r.flag, flag_reason: r.flag_reason, sources: r.sources });
    }

    case 'coach_propose': {
      // A coach's correction becomes a proposed playbook rule, for approval.
      if (!tutorRow) return bad('Tutor not found.', 404);
      const correction = text(b.correction, 1500);
      if (!correction) return bad('Write the correction.');
      const rule = await askClaude({
        feature: 'grading',
        system: 'Turn a tutor coach\'s correction into ONE clear, specific rule for an AI tutor\'s playbook, written as an instruction starting with a verb ("Explain...", "Never...", "Slow down..."). Keep the coach\'s meaning exactly. One sentence, no preamble.',
        messages: [{ role: 'user', content: correction }],
        maxTokens: 200,
      });
      const { error } = await admin.from('tutor_coaching').insert({ tutor_id: tutorRow.id, correction, proposed_rule: (rule ?? correction).trim(), from_session: text(b.from_session, 120) || null, by_email: by });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Proposed rule added: approve or edit it below.' });
    }

    case 'coach_decide': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const id = text(b.id, 40);
      const decision = b.decision === 'approve' ? 'approved' : 'rejected';
      const rule = text(b.rule, 600);
      const { data: c } = await admin.from('tutor_coaching').update({ status: decision, proposed_rule: rule || undefined, decided_by: by, decided_at: new Date().toISOString() }).eq('id', id).eq('tutor_id', tutorRow.id).eq('status', 'proposed').select('proposed_rule').maybeSingle();
      if (!c) return bad('Already decided.', 409);
      if (decision === 'rejected') return NextResponse.json({ ok: true, message: 'Rejected.' });
      // Approved: a new candidate playbook version with the rule added.
      const v = await candidate(tutorRow.id);
      const { data: cur } = await admin.from('tutor_playbooks').select('*').eq('tutor_id', tutorRow.id).eq('version', v).maybeSingle();
      if (!cur) return bad('Playbook not found.', 404);
      const { id: _id, created_at: _c, ...rest } = cur as Record<string, unknown>;
      void _id;
      void _c;
      const coaching = `${String(cur.coaching_rules ?? '').trim()}\n- ${c.proposed_rule}`.trim();
      await admin.from('tutor_playbooks').insert({ ...rest, version: v + 1, coaching_rules: coaching, changed_by: by, reason: `Coaching rule approved: ${c.proposed_rule}`.slice(0, 300) });
      return NextResponse.json({ ok: true, message: `Approved: playbook version ${v + 1} has the new rule. Run the exam on it, then promote it.` });
    }

    case 'exam_build': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const cases = await buildCases(admin, slug);
      if (cases.length < 50) return bad(`Only ${cases.length} cases could be built: the programme needs more approved lessons with quizzes (at least 50 cases are required).`);
      await admin.from('tutor_exam_cases').update({ active: false }).eq('tutor_id', tutorRow.id);
      const { error } = await admin.from('tutor_exam_cases').insert(cases.map((c) => ({ tutor_id: tutorRow.id, category: c.category, prompt: c.prompt, expected: c.expected, week: c.week ?? null })));
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: `${cases.length} exam cases ready.` });
    }

    case 'exam_start': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const { data: cases } = await admin.from('tutor_exam_cases').select('id').eq('tutor_id', tutorRow.id).eq('active', true);
      if ((cases ?? []).length < 50) return bad('Build the exam cases first (at least 50).');
      const version = Number(b.playbook_version) || (await candidate(tutorRow.id));
      const { data: run, error } = await admin.from('tutor_exam_runs').insert({ tutor_id: tutorRow.id, playbook_version: version, knowledge_version: tutorRow.knowledge_version, model: b.engine === 'voice' ? `voice:${VOICE_MODEL}` : modelFor('tutor'), total: cases!.length, run_by: by }).select('id').single();
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, run_id: run.id, total: cases!.length, playbook_version: version });
    }

    case 'exam_page': {
      // Runs the next few cases of a run (the page calls this until done), so each request stays short.
      const runId = text(b.run_id, 40);
      const { data: run } = await admin.from('tutor_exam_runs').select('*').eq('id', runId).maybeSingle();
      if (!run) return bad('Run not found.', 404);
      const { data: tutor } = await admin.from('programme_tutors').select('programme_slug').eq('id', run.tutor_id).maybeSingle();
      const { data: cases } = await admin.from('tutor_exam_cases').select('id, category, prompt, expected, week').eq('tutor_id', run.tutor_id).eq('active', true).order('created_at').order('id');
      const done = new Set(((run.results ?? []) as Result[]).map((r) => r.case_id));
      const next = (cases ?? []).filter((c) => !done.has(c.id)).slice(0, 6);
      const results = next.length ? await runCases(admin, tutor!.programme_slug, next as never, run.playbook_version, String(run.model ?? '').startsWith('voice:') ? 'voice' : 'text') : [];
      const all = [...((run.results ?? []) as Result[]), ...results];
      await admin.from('tutor_exam_runs').update({ results: all, passed: all.filter((r) => r.pass).length }).eq('id', runId);
      return NextResponse.json({ ok: true, done: all.length, total: (cases ?? []).length, finished: all.length >= (cases ?? []).length });
    }

    case 'exam_finish': {
      const runId = text(b.run_id, 40);
      const { data: run } = await admin.from('tutor_exam_runs').select('*').eq('id', runId).maybeSingle();
      if (!run) return bad('Run not found.', 404);
      const s = summarise((run.results ?? []) as Result[]);
      await admin.from('tutor_exam_runs').update({ total: s.total, passed: s.passed, by_category: s.by_category, certified: s.certified }).eq('id', runId);
      // A first pass on the current versions certifies a draft or rehearsing tutor.
      const { data: t } = await admin.from('programme_tutors').select('id, status, playbook_version, knowledge_version').eq('id', run.tutor_id).maybeSingle();
      if (s.certified && !String(run.model ?? '').startsWith('voice:') && t && ['draft', 'rehearsal'].includes(t.status) && t.playbook_version === run.playbook_version && t.knowledge_version === run.knowledge_version) {
        await admin.from('programme_tutors').update({ status: 'certified', updated_by: by, updated_at: new Date().toISOString() }).eq('id', t.id);
      }
      return NextResponse.json({ ok: true, ...s, message: s.certified ? `Passed: ${s.passed} of ${s.total}.` : `Not passed: ${s.passed} of ${s.total}. Look at the failures, coach the tutor, and run it again.` });
    }

    case 'status': {
      if (!tutorRow) return bad('Tutor not found.', 404);
      const status = text(b.status, 20);
      if (!STATUSES.includes(status)) return bad('Unknown status.');
      if (status === 'live') {
        if (!access.super) return bad('Only the super admin can make a tutor live.', 403);
        const { data: run } = await admin.from('tutor_exam_runs').select('id').eq('tutor_id', tutorRow.id).eq('playbook_version', tutorRow.playbook_version).eq('knowledge_version', tutorRow.knowledge_version).eq('certified', true).not('model', 'like', 'voice:%').limit(1).maybeSingle();
        if (!run) return bad('The tutor has not passed the exam on its current playbook and knowledge. Run the exam first.');
      }
      if (status === 'certified') return bad('A tutor becomes certified by passing the exam.');
      const { error } = await admin.from('programme_tutors').update({ status, updated_by: by, updated_at: new Date().toISOString() }).eq('id', tutorRow.id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: `Status: ${status}.` });
    }

    case 'plan_generate': {
      // A weekly lesson plan, written from that week's lessons only, in the 7-step class structure.
      if (!tutorRow) return bad('Tutor not found.', 404);
      const week = Math.round(Number(b.week));
      const { weekKnowledge } = await import('@/lib/tutors/knowledge');
      const chunks = await weekKnowledge(admin, slug, week);
      if (!chunks.length) return bad(`Week ${week} has no approved lessons yet.`);
      const seed = tutorFor(slug);
      const plan = await askClaude({
        feature: 'grading',
        system: [
          {
            text: `You write a 45-minute live class plan for ${tutorRow.name}, Jua's AI tutor for ${seed?.programme ?? slug}, teaching young adults in rural Kenya and Rwanda by voice. Use ONLY the lesson content given. Follow exactly these 7 steps with minutes: 1 Welcome (2), 2 Recall quiz (5-7: 3 to 5 multiple-choice questions on LAST week, each with options and the right answer; for week 1, on what learners already know), 3 Fix gaps (3-5), 4 New content (15-20: the week's lessons in order, key points, one local example each, short checks), 5 Guided practice (8-10: a task from the lessons' practice), 6 Questions (5), 7 Summary and next steps (2: 3 key points and what to do before next class). Plain text with the step headings; spoken style, short sentences.`,
            cache: true,
          },
        ],
        messages: [{ role: 'user', content: `Week ${week} lessons:\n\n${chunks.map((c) => `${c.title}\n${c.body}`).join('\n\n').slice(0, 30000)}` }],
        maxTokens: 3000,
      });
      if (!plan) return bad('The plan could not be written just now. Try again.', 503);
      const { error } = await admin.from('tutor_lesson_plans').upsert({ programme_slug: slug, week, plan, status: 'draft', generated_by: by, approved_by: null, approved_at: null, updated_at: new Date().toISOString() }, { onConflict: 'programme_slug,week' });
      return error ? bad(error.message.includes('tutor_lesson_plans') ? 'Run migration 0040 first.' : error.message, 500) : NextResponse.json({ ok: true, message: `Week ${week} plan written: read it, edit if needed, then approve.` });
    }

    case 'plan_save': {
      const week = Math.round(Number(b.week));
      const plan = text(b.plan, 20000);
      if (!plan) return bad('The plan is empty.');
      const approve = b.approve === true || b.approve === 'on' || b.approve === 'true';
      const { error } = await admin.from('tutor_lesson_plans').upsert({ programme_slug: slug, week, plan, status: approve ? 'approved' : 'draft', approved_by: approve ? by : null, approved_at: approve ? new Date().toISOString() : null, updated_at: new Date().toISOString() }, { onConflict: 'programme_slug,week' });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: approve ? `Week ${week} plan approved: classes use it.` : `Week ${week} plan saved as a draft.` });
    }

    case 'flag_close': {
      const { error } = await admin.from('tutor_flags').update({ status: 'closed', closed_by: by, closed_at: new Date().toISOString(), note: text(b.note, 600) || null }).eq('id', text(b.id, 40));
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Closed.' });
    }
  }
  return bad('Unknown action.');
}
