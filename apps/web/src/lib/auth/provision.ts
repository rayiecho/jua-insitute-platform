import type { SupabaseClient, User } from '@supabase/supabase-js';
import { oldProgramIds } from '@/lib/courses/old';
import { canJoin } from '@/lib/access';

// Runs once per learner, right after their email is confirmed real — either
// via the magic-link click (AuthHashHandler → /api/auth/complete-verification)
// or, defensively, a PKCE code exchange (auth/callback). Two jobs:
//
// 1. Provision platform_users if this is the first time we've seen this
//    auth user — pulling name/education/commitment/interests from the
//    enrollment_applications row they filled in when they applied (matched
//    by email, since that row was created before any auth user existed).
//    Google sign-in has no matching application, so it falls back to the
//    name Google supplies.
// 2. Mark email_verified, and — if an application was consumed — create the
//    real `enrollments` row for the program they applied to. This is
//    deliberately NOT created at application time: the application is just
//    a staged intent until the email is proven real.
//
// Returns where the browser should land: the first lesson of the
// just-enrolled program if this verification consumed a pending
// application, or null otherwise — null deliberately, not a hardcoded
// '/dashboard' default, so callers with their own destination in mind (e.g.
// admin sign-in returning to /admin, or a live-class join flow) aren't
// silently overridden by a generic fallback that has nothing to do with
// what they actually asked for. Confirmed live 2026-08-19: admin sign-in
// verified successfully but always landed on /dashboard instead of /admin
// because this used to hardcode that default and every caller treated it as
// authoritative over their own `next`.
export async function provisionAndVerify(
  admin: SupabaseClient,
  user: User,
): Promise<{ redirectTo: string | null; error?: string }> {
  const { data: existing } = await admin
    .from('platform_users')
    .select('id, email_verified')
    .eq('id', user.id)
    .maybeSingle();

  // platform_users.id is assumed to equal auth.users.id everywhere in this
  // app (see /api/me and friends). That assumption breaks if the auth user
  // was ever deleted and recreated for the same email (e.g. during manual
  // testing) — the old profile row survives under an id no live session
  // will ever match again, so `existing` above comes back null even though
  // a row for this email exists, and inserting a fresh one below would hit
  // the email unique constraint. Reconcile by dropping the stale row (its
  // children all cascade-delete) before proceeding — self-healing instead
  // of failing silently a second time.
  if (!existing && user.email) {
    const { data: staleByEmail } = await admin
      .from('platform_users')
      .select('id')
      .eq('email', user.email)
      .maybeSingle();
    if (staleByEmail) {
      await admin.from('platform_users').delete().eq('id', staleByEmail.id);
    }
  }

  const { data: pending } = await admin
    .from('enrollment_applications')
    .select('id, first_name, last_name, course_id, education_level, commitment_hours, interests, recommended_week_id')
    .eq('email', user.email)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  // An application to an old program that is switched off is left alone: signing in must not
  // enrol anyone there or send them to its lessons (lib/courses/old.ts).
  const application = pending && !(await oldProgramIds(admin)).has(pending.course_id) ? pending : null;

  if (!existing) {
    const meta = user.user_metadata as { full_name?: string; name?: string; first_name?: string; last_name?: string };
    let firstName = application?.first_name;
    let lastName = application?.last_name;
    // The name typed on a sign-up form (kept with the sign-in code) comes before Google's.
    if (!firstName && meta.first_name) {
      firstName = meta.first_name;
      lastName = meta.last_name ?? '';
    }
    if (!firstName) {
      const googleName = (meta.full_name ?? meta.name ?? '').trim();
      const [first, ...rest] = googleName.split(' ');
      firstName = first || 'there';
      lastName = rest.join(' ');
    }

    const { error: insertError } = await admin.from('platform_users').insert({
      id: user.id,
      email: user.email,
      first_name: firstName || 'there',
      last_name: lastName ?? '',
      email_verified: true,
      education_level: application?.education_level ?? null,
      commitment_hours: application?.commitment_hours ?? null,
      interests: application?.interests ?? null,
    });
    if (insertError) return { redirectTo: null, error: insertError.message };
  } else if (!existing.email_verified) {
    const { error: updateError } = await admin
      .from('platform_users')
      .update({ email_verified: true })
      .eq('id', user.id);
    if (updateError) return { redirectTo: null, error: updateError.message };
  }

  let redirectTo: string | null = null;

  // Before the Jua fee is covered a learner studies one course (lib/access): a second application
  // waits until they pay, and they are sent to Access & scholarships instead.
  const mayJoin = application ? await canJoin(admin, user.id, application.course_id) : { ok: true as const };
  if (application && !mayJoin.ok) redirectTo = '/dashboard/access';

  if (application && mayJoin.ok) {
    await admin.from('enrollment_applications').update({ status: 'verified' }).eq('id', application.id);

    // A placement quiz (see /assess, /api/enroll-application) may have
    // already determined this learner can skip ahead of Week 1. Resolve the
    // recommended week's first node instead of the course's first node when
    // one was recorded; otherwise this is unchanged from the direct-apply
    // flow (no quiz taken -> start at the very beginning).
    let startNode: { id: string; slug: string; sequence_order: number } | null = null;

    if (application.recommended_week_id) {
      const { data: node } = await admin
        .from('curriculum_nodes')
        .select('id, slug, sequence_order')
        .eq('week_id', application.recommended_week_id)
        .order('sequence_order', { ascending: true })
        .limit(1)
        .maybeSingle();
      startNode = node ?? null;
    }

    if (!startNode) {
      const { data: node } = await admin
        .from('curriculum_nodes')
        .select('id, slug, sequence_order')
        .eq('course_id', application.course_id)
        .order('sequence_order', { ascending: true })
        .limit(1)
        .maybeSingle();
      startNode = node ?? null;
    }

    const { data: enrollment } = await admin
      .from('enrollments')
      .upsert(
        { user_id: user.id, course_id: application.course_id, last_viewed_node_id: startNode?.id ?? null },
        { onConflict: 'user_id,course_id' },
      )
      .select('id')
      .single();

    if (enrollment && startNode) {
      redirectTo = `/learn/${startNode.slug}`;

      // Placement into a later week means the earlier lessons were already
      // demonstrated via the diagnostic quiz, not skipped — mark them done
      // the same way completing them normally would, so the dashboard,
      // progress bar, and sequential-unlock check in /learn/[slug] all see a
      // consistent picture.
      if (application.recommended_week_id) {
        const { data: priorNodes } = await admin
          .from('curriculum_nodes')
          .select('id')
          .eq('course_id', application.course_id)
          .lt('sequence_order', startNode.sequence_order);

        if (priorNodes && priorNodes.length > 0) {
          await admin.from('lesson_completions').upsert(
            priorNodes.map((n) => ({ user_id: user.id, node_id: n.id })),
            { onConflict: 'user_id,node_id', ignoreDuplicates: true },
          );
        }
      }
    }
  }

  return { redirectTo };
}
