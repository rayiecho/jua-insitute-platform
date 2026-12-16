import type { SupabaseClient } from '@supabase/supabase-js';
import { ADMIN_EMAIL } from '@/lib/auth/admin-email';
import { sendEmail } from '@/lib/email/send';

const DAY = 86_400_000;

/**
 * The daily check on the programme AI tutors (docs/AI_TUTORS_PLAN.md, stage 2), run by the daily job:
 *  - a class that a certified or live tutor should have taught, with no class record, is flagged
 *    (the tutor probably did not join, or the class broke);
 *  - safety and under-18 flags still open after a day are listed;
 *  - class transcripts older than 6 months are deleted (text only; the summary stays).
 * Staff get one email, only when something needs attention.
 */
export async function tutorsDaily(admin: SupabaseClient) {
  const now = Date.now();
  const problems: string[] = [];

  // 1. Classes in the last day with a tutor that should have taught them, but no class record.
  const { data: tutors } = await admin.from('programme_tutors').select('programme_slug, name, status').in('status', ['live', 'certified']);
  const tutorBySlug = new Map((tutors ?? []).map((t) => [t.programme_slug as string, t.name as string]));
  let missed = 0;
  if (tutorBySlug.size) {
    const { data: classes } = await admin
      .from('class_sessions')
      .select('id, scheduled_start, status, course:courses(slug, title)')
      .neq('status', 'cancelled')
      .gte('scheduled_start', new Date(now - 26 * 3600_000).toISOString())
      .lte('scheduled_start', new Date(now - 2 * 3600_000).toISOString());
    const withTutor = (classes ?? []).filter((c) => tutorBySlug.has((c.course as unknown as { slug: string } | null)?.slug ?? ''));
    // Only sessions a learner actually joined: an office hour nobody booked has nothing to teach.
    const { data: joined } = withTutor.length ? await admin.from('class_session_enrollments').select('class_session_id').in('class_session_id', withTutor.map((c) => c.id)).not('joined_at', 'is', null) : { data: [] };
    const joinedIds = new Set((joined ?? []).map((j) => j.class_session_id));
    const taught = withTutor.filter((c) => joinedIds.has(c.id));
    if (taught.length) {
      const { data: memories, error } = await admin.from('tutor_class_memory').select('class_session_id').in('class_session_id', taught.map((c) => c.id));
      if (!error) {
        const held = new Set((memories ?? []).map((m) => m.class_session_id));
        for (const c of taught.filter((x) => !held.has(x.id))) {
          const course = c.course as unknown as { slug: string; title: string };
          const { count } = await admin.from('tutor_flags').select('id', { count: 'exact', head: true }).eq('kind', 'technical').eq('session_ref', `class:${c.id}`);
          if (count) continue;
          await admin.from('tutor_flags').insert({ programme_slug: course.slug, kind: 'technical', priority: 'high', session_ref: `class:${c.id}`, detail: `No class record for the ${course.title} class at ${new Date(c.scheduled_start).toISOString()}: ${tutorBySlug.get(course.slug)} may not have taught it.` });
          problems.push(`${course.title} class (${new Date(c.scheduled_start).toUTCString()}): no class record, so ${tutorBySlug.get(course.slug)} may not have taught it.`);
          missed++;
        }
      }
    }
  }

  // 2. Safety and under-18 flags still open after a day.
  const { data: urgent } = await admin.from('tutor_flags').select('programme_slug, kind, question').eq('status', 'open').eq('priority', 'high').in('kind', ['safety', 'minor']).lt('created_at', new Date(now - DAY).toISOString()).limit(20);
  for (const f of urgent ?? []) problems.push(`Open ${f.kind === 'minor' ? 'under-18' : 'safety'} flag (${f.programme_slug}) for over a day: "${String(f.question ?? '').slice(0, 120)}"`);

  // 3. Low ratings in the last day.
  const { count: low } = await admin.from('tutor_ratings').select('id', { count: 'exact', head: true }).lte('stars', 2).gte('created_at', new Date(now - DAY).toISOString());
  if (low) problems.push(`${low} session${low === 1 ? '' : 's'} rated 1 or 2 stars in the last day.`);

  // 4. Transcripts are kept 6 months (text only), then deleted; the class summary stays.
  const { count: cleared, error: clearErr } = await admin
    .from('tutor_class_memory')
    .update({ transcript: null }, { count: 'exact' })
    .lt('held_at', new Date(now - 183 * DAY).toISOString())
    .not('transcript', 'is', null);

  // 5. Mondays (Kenya time): the weekly summary for staff, and about 1 in 10 of last week's classes
  //    put in the review queue as samples for a human to read.
  const weekly = new Date(now + 3 * 3600_000).getUTCDay() === 1 ? await weeklySummary(admin, now).catch(() => null) : null;

  let emailed = false;
  if (problems.length) {
    try {
      await sendEmail({
        to: ADMIN_EMAIL,
        subject: `AI tutors: ${problems.length} thing${problems.length === 1 ? '' : 's'} to check`,
        text: `The daily check on the AI tutors found:\n\n${problems.map((p) => `- ${p}`).join('\n')}\n\nOpen the flags queue: https://juainstitute.tech/admin/tutors`,
      });
      emailed = true;
    } catch {
      // email not set up: the flags queue still shows everything
    }
  }
  if (weekly) {
    try {
      await sendEmail({ to: ADMIN_EMAIL, subject: 'AI tutors: last week', text: weekly });
    } catch {
      // email not set up
    }
  }
  return { weekly: Boolean(weekly), missed_classes: missed, urgent_open: (urgent ?? []).length, low_ratings: low ?? 0, transcripts_cleared: clearErr ? 0 : (cleared ?? 0), emailed };
}

/** Last week, per programme: classes, ratings, flags; plus review samples. Returns the email text. */
async function weeklySummary(admin: SupabaseClient, now: number) {
  const since = new Date(now - 7 * DAY).toISOString();
  const [{ data: tutors }, { data: classes }, { data: ratings }, { data: flags }, { count: openAll }] = await Promise.all([
    admin.from('programme_tutors').select('programme_slug, name, status, playbook_version'),
    admin.from('tutor_class_memory').select('id, programme_slug, week, summary').gte('held_at', since),
    admin.from('tutor_ratings').select('programme_slug, stars').gte('created_at', since),
    admin.from('tutor_flags').select('programme_slug, kind').gte('created_at', since),
    admin.from('tutor_flags').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);
  // Review samples: about 10% of last week's classes, at least one if any were held.
  const held = classes ?? [];
  const sample = held.filter(() => Math.random() < 0.1);
  if (held.length && !sample.length) sample.push(held[Math.floor(Math.random() * held.length)]);
  for (const c of sample) {
    const ref = `class_memory:${c.id}`;
    const { count } = await admin.from('tutor_flags').select('id', { count: 'exact', head: true }).eq('kind', 'review_sample').eq('session_ref', ref);
    if (!count) await admin.from('tutor_flags').insert({ programme_slug: c.programme_slug, kind: 'review_sample', session_ref: ref, detail: `Random review sample: week ${c.week ?? '?'} class. ${String(c.summary ?? '').slice(0, 300)}` });
  }
  const lines = (tutors ?? []).map((t) => {
    const slug = t.programme_slug as string;
    const cls = held.filter((c) => c.programme_slug === slug).length;
    const rs = (ratings ?? []).filter((r) => r.programme_slug === slug).map((r) => r.stars as number);
    const fl = (flags ?? []).filter((f) => f.programme_slug === slug);
    const avg = rs.length ? (rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1) : '-';
    return `- ${t.name} (${slug}, ${t.status}, playbook v${t.playbook_version}): ${cls} class${cls === 1 ? '' : 'es'}, rating ${avg} from ${rs.length}, ${fl.length} flag${fl.length === 1 ? '' : 's'}${fl.some((f) => f.kind === 'safety' || f.kind === 'minor') ? ' (includes safety)' : ''}`;
  });
  return [
    'The AI tutors over the last 7 days:',
    '',
    ...lines,
    '',
    `${sample.length} class${sample.length === 1 ? '' : 'es'} added to the review queue as samples. Open flags in total: ${openAll ?? 0}.`,
    '',
    'Review them: https://juainstitute.tech/admin/tutors',
  ].join('\n');
}
