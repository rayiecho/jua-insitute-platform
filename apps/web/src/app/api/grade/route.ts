import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { rateLimited } from '@/lib/auth/guards';
import { isUnlocked } from '@/lib/learn/progress';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { REVIEW_SCHEMA, askClaude } from '@/lib/claude';
import { buildGradingScript, runPython } from '@/lib/sandbox';

// Section 4.6 — Cost-Gated Grading. This is the margin protector: the LLM is
// only ever called after the sandbox has already run the code, and never at
// all if the failure is a syntax/exec-time error the sandbox already explains
// perfectly well on its own. learnerId comes from the real session, not the
// request body — a client-supplied id would let anyone submit and burn LLM
// grading calls against another learner's assignment record.
//
// Two grading paths, branched on whether the assignment has
// unit_test_suite_code: code assignments (Python, sandbox + tests + LLM
// review) go through the original path below; written assignments (every
// Entrepreneurship exercise — there's no code to execute for "submit your
// Business Model Canvas") skip the sandbox entirely and go straight to an
// LLM review of the text against the instructions.
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'grade', 20, 3600000)) return NextResponse.json({ error: 'Too many requests. Please wait a moment and try again.' }, { status: 429 });
  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) return NextResponse.json({ error: 'not signed in' }, { status: 401 });
  const learnerId = user.id;

  const body = await request.json().catch(() => null);
  const assignmentId: string | undefined = body?.assignmentId;
  const code: string | undefined = body?.code;
  const textResponse: string | undefined = body?.textResponse;

  if (!assignmentId || (typeof code !== 'string' && typeof textResponse !== 'string')) {
    return NextResponse.json({ error: 'assignmentId and either code or textResponse are required' }, { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: assignment, error: assignmentError } = await supabase
    .from('course_assignments')
    .select('title, instructions_markdown, unit_test_suite_code, max_score, node_id')
    .eq('id', assignmentId)
    .maybeSingle();

  if (assignmentError || !assignment) {
    return NextResponse.json({ error: 'assignment not found' }, { status: 404 });
  }

  // Same unlock rule as the lesson page: no grading (or completing) a lesson
  // the learner hasn't reached yet.
  const open = await isUnlocked(supabase, learnerId, assignment.node_id);
  if (!open.ok) return NextResponse.json({ error: 'Finish the earlier lessons first.' }, { status: 403 });

  // Written assignment — no test suite configured means there's nothing to
  // execute, this is a text submission graded on content alone.
  if (!assignment.unit_test_suite_code) {
    if (typeof textResponse !== 'string' || !textResponse.trim()) {
      return NextResponse.json({ error: 'textResponse is required for this assignment' }, { status: 400 });
    }

    const review = await requestWrittenReview({
      instructions: assignment.instructions_markdown,
      response: textResponse,
      maxScore: assignment.max_score,
    });

    await saveGrade(supabase, learnerId, assignmentId, {
      grading_status: 'graded',
      score_achieved: review.score,
      ai_feedback_report: review.feedback,
    });

    if (assignment.node_id) {
      await supabase
        .from('lesson_completions')
        .upsert({ user_id: learnerId, node_id: assignment.node_id }, { onConflict: 'user_id,node_id' });
    }

    return NextResponse.json({
      gradingStatus: 'graded',
      score: review.score,
      rawError: null,
      feedback: review.feedback,
    });
  }

  if (typeof code !== 'string') {
    return NextResponse.json({ error: 'code is required for this assignment' }, { status: 400 });
  }

  // Step 1 — always run in the sandbox first (Section 4.6.1).
  const script = buildGradingScript(code, assignment.unit_test_suite_code);
  const result = await runPython(script);

  // Step 2 — syntax/exec-time failure: return the raw error instantly, never
  // call the LLM for this (Section 4.6.2).
  if (result.isSyntaxError) {
    await saveGrade(supabase, learnerId, assignmentId, {
      grading_status: 'needs_revision',
      score_achieved: 0,
      ai_feedback_report: null,
    });
    return NextResponse.json({
      gradingStatus: 'needs_revision',
      score: 0,
      rawError: result.output,
      feedback: null,
    });
  }

  // Step 3 — compiled/ran (whether tests passed or failed): bundle for an LLM
  // audit. This is the only path that costs real AI tokens (Section 4.6.4).
  const testsPassed = result.exitedCleanly && result.output.includes('ALL_TESTS_PASSED');
  const review = await requestCodeReview({
    instructions: assignment.instructions_markdown,
    studentCode: code,
    testsPassed,
    sandboxOutput: result.output,
    maxScore: assignment.max_score,
  });

  await saveGrade(supabase, learnerId, assignmentId, {
    grading_status: 'graded',
    score_achieved: review.score,
    ai_feedback_report: review.feedback,
  });

  // A graded submission (any score — re-attempting for a better one is
  // optional) is enough to unlock the next lesson. "graded" here means "got
  // real feedback," not "passed," matching how the rest of the platform
  // already treats this status.
  if (assignment.node_id) {
    await supabase
      .from('lesson_completions')
      .upsert({ user_id: learnerId, node_id: assignment.node_id }, { onConflict: 'user_id,node_id' });
  }

  return NextResponse.json({
    gradingStatus: 'graded',
    score: review.score,
    rawError: testsPassed ? null : result.output,
    feedback: review.feedback,
  });
}

async function saveGrade(
  supabase: ReturnType<typeof createAdminClient>,
  learnerId: string,
  assignmentId: string,
  fields: { grading_status: string; score_achieved: number; ai_feedback_report: string | null },
) {
  await supabase.from('student_assignments_progress').upsert(
    { user_id: learnerId, assignment_id: assignmentId, updated_at: new Date().toISOString(), ...fields },
    { onConflict: 'user_id,assignment_id' },
  );
}

interface LLMReview {
  score: number;
  feedback: string;
}

// Claude marks first (lib/claude.ts); Groq is the stand-in when it is unavailable.
// The fixed marking instructions go first and are cached; the learner's work follows as the message.
const CODE_GRADER = `You are grading a learner's Python assignment at Jua Institute. Learners are young adults in rural Kenya and Rwanda, often new to programming and not confident in English.
Mark against the assignment instructions and the automated test result. Give brief, specific, encouraging feedback (2-4 sentences) a tutor could say out loud. Never paste corrected code.`;
const WRITTEN_GRADER = `You are a tutor at Jua Institute reviewing a learner's written assignment submission for an entrepreneurship program.
Judge the submission on whether it genuinely follows the instructions and shows real, specific thinking, not on writing quality or length. A short, sharp, specific answer should score higher than a long vague one. If the submission is clearly incomplete or ignores the instructions, say so honestly and score accordingly.
Give brief, specific, encouraging feedback (2-4 sentences) a tutor could say out loud: one concrete strength and one concrete thing to sharpen.`;

async function claudeReview(system: string, work: string, maxScore: number): Promise<LLMReview | null> {
  const out = await askClaude({ feature: 'grading', system: [{ text: system, cache: true }], messages: [{ role: 'user', content: `${work}\n\nScore out of ${maxScore}.` }], schema: REVIEW_SCHEMA });
  if (!out) return null;
  try {
    const r = JSON.parse(out) as { score: number; feedback: string };
    return { score: Math.max(0, Math.min(maxScore, Math.round(Number(r.score) || 0))), feedback: String(r.feedback ?? '') };
  } catch {
    return null;
  }
}

async function requestCodeReview(input: {
  instructions: string;
  studentCode: string;
  testsPassed: boolean;
  sandboxOutput: string;
  maxScore: number;
}): Promise<LLMReview> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey && !process.env.ANTHROPIC_API_KEY) {
    // No LLM available — fall back to a sandbox-only verdict rather than fail closed.
    return {
      score: input.testsPassed ? input.maxScore : 0,
      feedback: input.testsPassed
        ? 'All automated tests passed. (No LLM configured for deeper review.)'
        : `Automated tests failed:\n\n${input.sandboxOutput}`,
    };
  }

  const prompt = `You are grading a learner's Python assignment.

Assignment instructions:
${input.instructions}

Learner's code:
\`\`\`python
${input.studentCode}
\`\`\`

Automated test result: ${input.testsPassed ? 'PASSED' : 'FAILED'}
Sandbox output:
${input.sandboxOutput || '(clean run, no output captured)'}

Score out of ${input.maxScore} and give brief, specific, encouraging feedback (2-4 sentences) a tutor could say
out loud. Respond with ONLY a JSON object: {"score": <integer 0-${input.maxScore}>, "feedback": "<string>"}`;

  const claude = await claudeReview(CODE_GRADER, `Assignment instructions:
${input.instructions}

Learner's code:
${input.studentCode}

Automated test result: ${input.testsPassed ? 'PASSED' : 'FAILED'}
Sandbox output:
${input.sandboxOutput || '(clean run, no output captured)'}`, input.maxScore);
  if (claude) return claude;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    return {
      score: input.testsPassed ? input.maxScore : 0,
      feedback: input.testsPassed
        ? 'All automated tests passed. (LLM review unavailable.)'
        : `Automated tests failed:\n\n${input.sandboxOutput}`,
    };
  }

  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content ?? '{}';
  try {
    const parsed = JSON.parse(content);
    const score = Math.max(0, Math.min(input.maxScore, Number(parsed.score) || 0));
    return { score, feedback: String(parsed.feedback ?? '') };
  } catch {
    return {
      score: input.testsPassed ? input.maxScore : 0,
      feedback: content || 'Could not parse review response.',
    };
  }
}

// Written-assignment counterpart to requestCodeReview — no sandbox, no test
// suite, just an honest review of the submitted text against the
// instructions. This is what every Entrepreneurship exercise uses (there's
// no code to run for "submit your validated problem statement").
async function requestWrittenReview(input: {
  instructions: string;
  response: string;
  maxScore: number;
}): Promise<LLMReview> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey && !process.env.ANTHROPIC_API_KEY) {
    return {
      score: Math.round(input.maxScore * 0.7),
      feedback: 'Submitted. (No LLM configured for review yet — this is a placeholder score.)',
    };
  }

  const prompt = `You are a tutor reviewing a learner's written assignment submission for an entrepreneurship program.

Assignment instructions:
${input.instructions}

Learner's submission:
${input.response}

Judge the submission on whether it genuinely follows the instructions and shows real, specific thinking — not on
writing quality or length. A short, sharp, specific answer should score higher than a long vague one. If the
submission is clearly incomplete or ignores the instructions, say so honestly and score accordingly.

Score out of ${input.maxScore} and give brief, specific, encouraging feedback (2-4 sentences) a tutor could say
out loud — mention one concrete strength and one concrete thing to sharpen. Respond with ONLY a JSON object:
{"score": <integer 0-${input.maxScore}>, "feedback": "<string>"}`;

  const claude = await claudeReview(WRITTEN_GRADER, `Assignment instructions:
${input.instructions}

Learner's submission:
${input.response}`, input.maxScore);
  if (claude) return claude;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    return { score: Math.round(input.maxScore * 0.7), feedback: 'Submitted. (LLM review unavailable right now.)' };
  }

  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content ?? '{}';
  try {
    const parsed = JSON.parse(content);
    const score = Math.max(0, Math.min(input.maxScore, Number(parsed.score) || 0));
    return { score, feedback: String(parsed.feedback ?? '') };
  } catch {
    return { score: Math.round(input.maxScore * 0.7), feedback: content || 'Could not parse review response.' };
  }
}
