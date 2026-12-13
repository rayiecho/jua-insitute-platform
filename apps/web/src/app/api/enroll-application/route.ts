import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { computeStartWeek } from '@/lib/placement/mapping';

// The real "I'm enrolling" moment — filled in before any auth exists, so
// this deliberately doesn't touch platform_users or enrollments yet (see
// lib/auth/provision.ts for why). Just stages the application so admin sees
// it immediately, then the caller sends the verification email itself
// (needs the anon client's signInWithOtp, not available server-side without
// re-deriving it — kept in EnrollmentForm right after this call succeeds).
//
// `answers` is optional — only present when the applicant came through the
// /assess placement quiz rather than applying directly from a program page.
// Scores are computed here, from questions re-fetched by id, never trusted
// from the client, since this determines real enrollment placement.
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'enroll-application', 5, 600000)) return NextResponse.json({ error: 'Too many requests. Please wait a moment and try again.' }, { status: 429 });
  const body = await request.json();
  const {
    firstName,
    lastName,
    email,
    courseId,
    educationLevel,
    commitmentHours,
    interests,
    policyAccepted,
    answers,
  } = body as {
    firstName?: string;
    lastName?: string;
    email?: string;
    courseId?: string;
    educationLevel?: string;
    commitmentHours?: string;
    interests?: string;
    policyAccepted?: boolean;
    answers?: Record<string, number>;
  };

  if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !courseId) {
    return NextResponse.json({ error: 'firstName, lastName, email, and courseId are required' }, { status: 400 });
  }
  if (!educationLevel || !commitmentHours) {
    return NextResponse.json({ error: 'educationLevel and commitmentHours are required' }, { status: 400 });
  }
  if (!policyAccepted) {
    return NextResponse.json({ error: 'You must accept the policies to enroll' }, { status: 400 });
  }

  const admin = createAdminClient();

  let recommendedWeekId: string | null = null;
  let topicScores: Record<string, number> | null = null;

  if (answers && Object.keys(answers).length > 0) {
    const questionIds = Object.keys(answers);
    const { data: questions, error: questionsError } = await admin
      .from('placement_questions')
      .select('id, topic, correct_index')
      .in('id', questionIds);

    if (questionsError) {
      return NextResponse.json({ error: questionsError.message }, { status: 500 });
    }

    const { data: course, error: courseError } = await admin
      .from('courses')
      .select('slug')
      .eq('id', courseId)
      .maybeSingle();

    if (courseError) {
      return NextResponse.json({ error: courseError.message }, { status: 500 });
    }

    if (questions && questions.length > 0 && course?.slug) {
      const correctByTopic = new Map<string, number>();
      const totalByTopic = new Map<string, number>();
      for (const q of questions) {
        const isCorrect = answers[q.id] === q.correct_index;
        totalByTopic.set(q.topic, (totalByTopic.get(q.topic) ?? 0) + 1);
        if (isCorrect) correctByTopic.set(q.topic, (correctByTopic.get(q.topic) ?? 0) + 1);
      }

      topicScores = {};
      for (const [topic, total] of totalByTopic) {
        topicScores[topic] = (correctByTopic.get(topic) ?? 0) / total;
      }

      const { data: weeks, error: weeksError } = await admin
        .from('course_weeks')
        .select('id, week_number')
        .eq('course_id', courseId)
        .order('week_number', { ascending: true });

      if (weeksError) {
        return NextResponse.json({ error: weeksError.message }, { status: 500 });
      }

      if (weeks && weeks.length > 0) {
        const finalWeekNumber = weeks[weeks.length - 1].week_number;
        const startWeekNumber = computeStartWeek(course.slug, topicScores, finalWeekNumber);
        const matchedWeek = weeks.find((w) => w.week_number === startWeekNumber);
        recommendedWeekId = matchedWeek?.id ?? null;
      }
    }
  }

  const { error } = await admin.from('enrollment_applications').insert({
    first_name: firstName.trim(),
    last_name: lastName.trim(),
    email: email.trim().toLowerCase(),
    course_id: courseId,
    education_level: educationLevel,
    commitment_hours: commitmentHours,
    interests: interests?.trim() || null,
    recommended_week_id: recommendedWeekId,
    topic_scores: topicScores,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
