import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { COHORT } from '@/content/programme';
import { CLASS_MIN, CLASS_WEEKS, DAYS, buildPlan, classStart, hm } from '@/lib/timetable';
import { cohortGroups, toPlan } from '@/lib/groups';
import { notify } from '@/lib/portal/core';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Timetable & groups (Learning & support):
 * - build: groups admitted learners per programme and gives each group two class times without clashes.
 *   Published groups keep their times and members; new learners are added around them.
 * - facilitator: changes a group's facilitator (refused if it would clash with their other classes).
 * - publish: makes the timetable visible, creates the weekly AI tutor classes (weeks 1-8) and tells learners.
 */
export async function POST(request: Request) {
  const { denied } = await requireAdmin('learning');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const cohort = COHORT.key;
  const { groups: current, error } = await cohortGroups(admin, cohort);
  if (error) return bad('Run migration 0034_cohort_groups.sql in Supabase first.', 500);

  if (b.action === 'build') {
    const [{ data: apps }, { data: courses }, { data: teach }, { data: facs }] = await Promise.all([
      admin.from('programme_applications').select('user_id, programmes').eq('cohort', cohort).eq('status', 'admitted').not('user_id', 'is', null),
      admin.from('courses').select('id, slug').neq('status', 'hidden'),
      admin.from('facilitator_courses').select('facilitator_id, course_id'),
      admin.from('facilitators').select('id').eq('active', true),
    ]);
    const bySlug = new Map((courses ?? []).map((c) => [c.slug as string, c.id as string]));
    const learners = (apps ?? []).map((a) => ({ userId: a.user_id as string, courseIds: ((a.programmes ?? []) as string[]).map((s) => bySlug.get(s)).filter(Boolean) as string[] }));
    const active = new Set((facs ?? []).map((f) => f.id));
    const teachers = new Map<string, string[]>();
    for (const t of teach ?? []) if (active.has(t.facilitator_id)) teachers.set(t.course_id, [...(teachers.get(t.course_id) ?? []), t.facilitator_id]);
    const keep = current.filter((g) => g.published);
    const { groups, warnings } = buildPlan({ learners, courseIds: [...new Set(learners.flatMap((l) => l.courseIds))], teachers, keep: keep.map(toPlan) });

    // Drafts are rebuilt from scratch; published groups are updated in place (new members only).
    const drafts = current.filter((g) => !g.published).map((g) => g.id);
    if (drafts.length) await admin.from('cohort_groups').delete().in('id', drafts);
    for (const g of groups) {
      const kept = keep.find((k) => k.course_id === g.courseId && k.letter === g.letter);
      let id = kept?.id;
      if (!id) {
        const { data, error: e } = await admin
          .from('cohort_groups')
          .insert({ cohort, course_id: g.courseId, letter: g.letter, facilitator_id: g.facilitatorId, human_day: g.human?.day ?? null, human_min: g.human?.min ?? null, ai_day: g.ai?.day ?? null, ai_min: g.ai?.min ?? null })
          .select('id')
          .single();
        if (e || !data) return bad(`Could not save the groups: ${e?.message}`, 500);
        id = data.id;
      }
      const fresh = g.members.filter((m) => !kept?.members.includes(m));
      if (fresh.length) await admin.from('cohort_group_members').upsert(fresh.map((user_id) => ({ group_id: id, user_id })));
    }
    const note = learners.length ? `${groups.length} group${groups.length === 1 ? '' : 's'} for ${learners.length} admitted learner${learners.length === 1 ? '' : 's'}.` : 'No admitted learners yet.';
    return NextResponse.json({ ok: true, message: `${note}${warnings.length ? ` ${warnings.join(' ')}` : ' No clashes.'} Check it, then publish.` });
  }

  if (b.action === 'facilitator') {
    const g = current.find((x) => x.id === text(b.group_id, 40));
    if (!g) return bad('Group not found.', 404);
    const fac = text(b.facilitator_id, 40) || null;
    if (fac && g.human_day != null) {
      const clash = current.find((x) => x.id !== g.id && x.facilitator_id === fac && x.human_day === g.human_day && x.human_min === g.human_min);
      if (clash) return bad(`That facilitator already teaches at ${DAYS[g.human_day]} ${hm(g.human_min!)}.`);
    }
    const { error: e } = await admin.from('cohort_groups').update({ facilitator_id: fac }).eq('id', g.id);
    return e ? bad(e.message, 500) : NextResponse.json({ ok: true, message: 'Saved.' });
  }

  if (b.action === 'publish') {
    if (!current.length) return bad('Build the groups first.');
    const now = Date.now();
    const { data: courses } = await admin.from('courses').select('id, title');
    const title = new Map((courses ?? []).map((c) => [c.id, c.title as string]));
    let told = 0;
    for (const g of current) {
      if (g.ai_day == null || g.ai_min == null) continue;
      // The weekly AI tutor classes: remake the ones still to come, so a changed time or new members apply.
      await admin.from('class_sessions').delete().eq('group_id', g.id).gt('scheduled_start', new Date(now).toISOString());
      const sessions = Array.from({ length: CLASS_WEEKS }, (_, i) => classStart(i + 1, { day: g.ai_day!, min: g.ai_min! }))
        .filter((d) => d.getTime() > now)
        .map((d) => ({ course_id: g.course_id, group_id: g.id, scheduled_start: d.toISOString(), duration_minutes: CLASS_MIN, capacity: Math.max(g.members.length, 1), booking_mode: 'assigned', status: 'scheduled' }));
      if (sessions.length) {
        const { data: made, error: e } = await admin.from('class_sessions').insert(sessions).select('id');
        if (e) return bad(`Could not create the AI tutor classes: ${e.message}`, 500);
        const rows = (made ?? []).flatMap((s) => g.members.map((user_id) => ({ class_session_id: s.id, user_id, status: 'approved' })));
        for (let i = 0; i < rows.length; i += 500) await admin.from('class_session_enrollments').insert(rows.slice(i, i + 500));
      }
      if (!g.published) {
        const when = `${g.human_day != null ? `with your facilitator on ${DAYS[g.human_day]}s at ${hm(g.human_min!)}` : ''}${g.human_day != null ? ' and ' : ''}with the AI tutor on ${DAYS[g.ai_day]}s at ${hm(g.ai_min)}`;
        for (const m of g.members) await notify(admin, m, `Your class times: ${title.get(g.course_id) ?? 'your programme'}`, `You are in group ${g.letter}. Your weekly classes (45 minutes, Kenya time) are ${when}, weeks 1 to 8.`, '/dashboard/calendar').catch(() => undefined);
        told += g.members.length;
      }
    }
    await admin.from('cohort_groups').update({ published: true }).eq('cohort', cohort);
    return NextResponse.json({ ok: true, message: `Published.${told ? ` ${told} learner notification${told === 1 ? '' : 's'} sent.` : ''}` });
  }
  return bad('Unknown action.');
}
