import { kenyaMonthEnds, kenyaMonthStart, kenyaWeekStart, tutorWeek } from '@/lib/tutor';
import { cleanDate, type CvV2 } from '@/lib/cv';
import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, isAdmin, rateLimited } from '@/lib/auth/guards';
import { ADMIN_EMAIL } from '@/lib/auth/admin-email';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { classEvents, learnerGroups, overlapsClass } from '@/lib/groups';
import { AI_AT_ONCE, OFFICE_MIN, OFFICE_PER_WEEK, SLOT_MIN, aiSlots, facilitatorSlots } from '@/lib/portal/booking';
import { fullName, notify, one, profileOf, tryEmail, type Cv } from '@/lib/portal/core';
import { canJoin } from '@/lib/access';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const ok = (message?: string) => NextResponse.json({ ok: true, message });
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });

async function signedIn() {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  return user ?? (await getSessionUser());
}

/** Top bar: the learner's name and latest notifications. */
export async function GET() {
  const user = await signedIn();
  if (!user) return bad('Please sign in.', 401);
  const admin = createAdminClient();
  const [{ data: me }, { data: list }, { data: fac }] = await Promise.all([
    admin.from('platform_users').select('first_name, last_name, email').eq('id', user.id).maybeSingle(),
    admin.from('notifications').select('id, title, body, href, read_at, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(15),
    admin.from('facilitators').select('id').eq('email', (user.email ?? '').toLowerCase()).eq('active', true).maybeSingle(),
  ]);
  return NextResponse.json({ name: me ? fullName(me) : '', email: user.email, notifications: list ?? [], facilitator: Boolean(fac), staff: isAdmin(user.email) });
}

/** Everything a learner does in the portal. Every action works only on the signed-in learner's own records. */
export async function POST(request: Request) {
  const user = await signedIn();
  if (!user) return bad('Please sign in.', 401);
  if (await rateLimited(request, 'portal', 40, 60_000)) return bad('Too many requests. Wait a minute.', 429);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const { data: me } = await admin.from('platform_users').select('id, first_name, last_name, email').eq('id', user.id).maybeSingle();
  if (!me) return bad('Please enrol in a course first.', 403);
  const uid = me.id as string;

  switch (b.action) {
    case 'read_notifications': {
      await admin.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', uid).is('read_at', null);
      return ok();
    }

    case 'profile': {
      const first = text(b.first_name, 60);
      const last = text(b.last_name, 60);
      if (!first || !last) return bad('Please write your first and last name.');
      if (first !== me.first_name || last !== me.last_name) {
        const { count } = await admin.from('issued_documents').select('code', { count: 'exact', head: true }).eq('user_id', uid).eq('kind', 'certificate');
        if (count) return bad('Your name is on a certificate, so staff must change it. Please ask in Support.', 409);
      }
      await profileOf(admin, uid);
      const [u, p] = await Promise.all([
        admin.from('platform_users').update({ first_name: first, last_name: last }).eq('id', uid),
        admin.from('learner_profiles').update({ phone: text(b.phone, 40) || null, location: text(b.location, 120) || null, bio: text(b.bio, 600) || null, updated_at: new Date().toISOString() }).eq('user_id', uid),
      ]);
      return u.error || p.error ? bad('We could not save your profile. Please try again.', 500) : ok('Profile saved.');
    }

    case 'photo': {
      const photo = typeof b.photo === 'string' ? b.photo : '';
      if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 200_000) return bad('That picture is too big or not a photo.');
      await profileOf(admin, uid);
      const { error } = await admin.from('learner_profiles').update({ photo }).eq('user_id', uid);
      return error ? bad('We could not save your photo.', 500) : ok();
    }

    case 'cv': {
      // Month (optional) and year from the form: "2024-03", "2024", "present" or nothing.
      const when = (key: string, present = false) => {
        if (present && (b[`${key}_present`] === 'on' || b[`${key}_present`] === true)) return 'present';
        const y = text(b[`${key}_y`], 4);
        const m = text(b[`${key}_m`], 2);
        return cleanDate(y && m ? `${y}-${m}` : y, present);
      };
      const experience = Array.from({ length: 6 }, (_, i) => ({
        role: text(b[`exp_${i}_role`], 120),
        organisation: text(b[`exp_${i}_organisation`], 140),
        location: text(b[`exp_${i}_location`], 120),
        start: when(`exp_${i}_start`),
        end: when(`exp_${i}_end`, true),
        description: text(b[`exp_${i}_description`], 2000),
      })).filter((x) => x.role || x.organisation || x.description);
      const education = Array.from({ length: 4 }, (_, i) => ({
        qualification: text(b[`edu_${i}_qualification`], 140),
        institution: text(b[`edu_${i}_institution`], 140),
        start: when(`edu_${i}_start`),
        end: when(`edu_${i}_end`, true),
        details: text(b[`edu_${i}_details`], 800),
      })).filter((x) => x.qualification || x.institution || x.details);
      const otherEmail = text(b.contact_other_email, 200);
      if (otherEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(otherEmail)) return bad('The other email does not look right.');
      const link = text(b.contact_link, 300);
      if (link && !/^https?:\/\/\S+$/.test(link)) return bad('The link must start with https://');
      const courseIds = text(b.course_ids, 4000).split(',').filter(Boolean);
      const cv: CvV2 = {
        v: 2,
        headline: text(b.headline, 140),
        summary: text(b.summary, 1200),
        skills: text(b.skills, 1200),
        languages: text(b.languages, 300),
        experience,
        education,
        referees: text(b.referees, 800),
        contact: { email: b.contact_email === 'other' && otherEmail ? 'other' : 'account', other_email: otherEmail, phone: text(b.contact_phone, 40), town: text(b.contact_town, 120), link },
        hide_courses: courseIds.filter((id) => !(b[`show_${id}`] === 'on' || b[`show_${id}`] === true)),
      };
      await profileOf(admin, uid);
      const { error } = await admin.from('learner_profiles').update({ cv, updated_at: new Date().toISOString() }).eq('user_id', uid);
      return error ? bad('We could not save your CV.', 500) : ok('CV saved. Open it to download.');
    }

    case 'complaint': {
      const row = { user_id: uid, category: text(b.category, 40), subject: text(b.subject, 140), body: text(b.body, 3000) };
      if (!row.category || !row.subject || !row.body) return bad('Please fill in every part.');
      const { error } = await admin.from('complaints').insert(row);
      return error ? bad('We could not send this. Please try again.', 500) : ok('Sent. You will see our answer here.');
    }

    case 'post': {
      const kind = ['challenge', 'question', 'win'].includes(String(b.kind)) ? String(b.kind) : 'challenge';
      const title = text(b.title, 140);
      const body = text(b.body, 2000);
      if (!title || !body) return bad('Please write a title and some details.');
      const { count } = await admin.from('community_posts').select('id', { count: 'exact', head: true }).eq('user_id', uid).gte('created_at', new Date(Date.now() - 86400_000).toISOString());
      if ((count ?? 0) >= 10) return bad('You have posted a lot today. Please come back tomorrow.', 429);
      const { error } = await admin.from('community_posts').insert({ user_id: uid, kind, title, body, course_id: text(b.course_id, 40) || null });
      return error ? bad('We could not post this. Please try again.', 500) : ok('Posted. Other learners can see it now.');
    }

    case 'reply': {
      const postId = text(b.post_id, 40);
      const body = text(b.body, 1500);
      if (!body) return bad('Please write your answer.');
      const { data: post } = await admin.from('community_posts').select('id, user_id, title').eq('id', postId).eq('hidden', false).maybeSingle();
      if (!post) return bad('This post is no longer there.', 404);
      const { error } = await admin.from('community_replies').insert({ post_id: postId, user_id: uid, body });
      if (error) return bad('We could not send your answer.', 500);
      if (post.user_id !== uid) await notify(admin, post.user_id, 'New answer to your post', post.title, '/dashboard/community');
      return ok('Answer sent.');
    }

    case 'solved':
    case 'delete_post': {
      const q = b.action === 'solved' ? admin.from('community_posts').update({ solved: true }) : admin.from('community_posts').delete();
      const { error } = await q.eq('id', text(b.post_id, 40)).eq('user_id', uid);
      return error ? bad('That did not work.', 500) : ok();
    }

    case 'report': {
      const { data: post } = await admin.from('community_posts').select('id, reports').eq('id', text(b.post_id, 40)).maybeSingle();
      if (post) await admin.from('community_posts').update({ reports: post.reports + 1 }).eq('id', post.id);
      return ok('Thank you. Staff will look at it.');
    }

    case 'enrol': {
    if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
      const { data: course } = await admin.from('courses').select('id').eq('id', text(b.course_id, 40)).eq('status', 'live').maybeSingle();
      if (!course) return bad('This course is not open.', 404);
      const may = await canJoin(admin, uid, course.id, { staff: isAdmin(user.email) });
      if (!may.ok) return bad(may.message, 402);
      const { error } = await admin.from('enrollments').upsert({ user_id: uid, course_id: course.id }, { onConflict: 'user_id,course_id', ignoreDuplicates: true });
      return error ? bad('We could not enrol you.', 500) : ok();
    }

    case 'withdraw': {
      const courseId = text(b.course_id, 40);
      const { data: enr } = await admin.from('enrollments').select('id').eq('user_id', uid).eq('course_id', courseId).maybeSingle();
      if (!enr) return bad('You are not enrolled in this course.', 404);
      // Progress is kept: enrolling again carries on from the same place.
      const { error: logError } = await admin.from('withdrawals').insert({ user_id: uid, course_id: courseId, reason: text(b.reason, 600) || null });
      if (logError) return bad('We could not withdraw you. Please try again.', 500);
      const { error } = await admin.from('enrollments').delete().eq('id', enr.id);
      return error ? bad('We could not withdraw you. Please try again.', 500) : ok('You have left this course. You can enrol again at any time.');
    }

    case 'book': {
    if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
      const topic = text(b.topic, 160);
      const starts = text(b.starts_at, 40);
      const courseId = text(b.course_id, 40);
      if (!topic) return bad('Please say what you want help with.');
      if (!starts) return bad('Please choose a day and a time.');
      const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', uid).eq('course_id', courseId).maybeSingle();
      if (!enr) return bad('Please choose one of your courses.');
      if (b.kind === 'ai') {
        // The monthly AI tutor session: one booking per Kenya month, and only while that month's minutes last.
        if (!Number.isFinite(Date.parse(starts))) return bad('Please choose a day and a time.');
        const from = kenyaMonthStart(new Date(starts));
        const fromIso = new Date(Date.parse(`${from}T00:00:00Z`) - 3 * 3600_000).toISOString();
        const toIso = kenyaMonthEnds(new Date(starts));
        const { count } = await admin.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('kind', 'ai').in('status', ['requested', 'approved']).gte('starts_at', fromIso).lt('starts_at', toIso);
        if ((count ?? 0) >= 1) return bad('You already have your AI tutor session that month. Cancel it first to choose another time.', 409);
        if (from === kenyaMonthStart() && (await tutorWeek(admin, uid)).left < 60) return bad("You have used this month's AI tutor time. Book again from the 1st of next month.", 409);
      } else if (Number.isFinite(Date.parse(starts))) {
        // Office hours: one a Kenya week (Monday to Sunday).
        const weekFrom = Date.parse(`${kenyaWeekStart(new Date(starts))}T00:00:00Z`) - 3 * 3600_000;
        const { count } = await admin.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('kind', 'human').in('status', ['requested', 'approved']).gte('starts_at', new Date(weekFrom).toISOString()).lt('starts_at', new Date(weekFrom + 7 * 86_400_000).toISOString());
        if ((count ?? 0) >= OFFICE_PER_WEEK) return bad('You already have your office hour that week. Choose a time in another week, or cancel it first.', 409);
      }

      // Never on top of one of the learner's own weekly classes (cohort timetable).
      if (Number.isFinite(Date.parse(starts))) {
        const t = Date.parse(starts);
        const mine = classEvents(await learnerGroups(admin, uid));
        if (overlapsClass(mine, t, t + (b.kind === 'ai' ? SLOT_MIN : OFFICE_MIN) * 60_000)) return bad('That time is during one of your classes. Please choose another time.', 409);
      }

      if (b.kind === 'ai') {
        if (!(await aiSlots(admin)).includes(starts)) return bad('That time has just been taken. Please choose another.', 409);
        // A private class with the AI tutor, joined from Live classes like any other.
        const { data: cls, error } = await admin.from('class_sessions').insert({ course_id: courseId, scheduled_start: starts, duration_minutes: SLOT_MIN, capacity: 1, booking_mode: 'assigned' }).select('id').single();
        if (error || !cls) return bad('We could not book this. Please try again.', 500);
        const { error: be } = await admin.from('bookings').insert({ user_id: uid, kind: 'ai', class_session_id: cls.id, course_id: courseId, topic, starts_at: starts, duration_minutes: SLOT_MIN, status: 'approved' });
        if (be) {
          await admin.from('class_sessions').delete().eq('id', cls.id);
          return bad(be.code === '23505' ? 'You already have a session at that time.' : 'We could not book this. Please try again.', 409);
        }
        // Two learners may have taken the last place at the same moment: count again, and step back if so.
        const { count: same } = await admin.from('class_sessions').select('id', { count: 'exact', head: true }).eq('status', 'scheduled').eq('scheduled_start', starts);
        if ((same ?? 0) > AI_AT_ONCE) {
          await admin.from('bookings').delete().eq('class_session_id', cls.id);
          await admin.from('class_sessions').delete().eq('id', cls.id);
          return bad('That time has just been taken. Please choose another.', 409);
        }
        await admin.from('class_session_enrollments').insert({ class_session_id: cls.id, user_id: uid, status: 'approved', decided_at: new Date().toISOString() });
        return ok(`Booked: ${when(starts)} with the AI tutor.`);
      }

      const { data: fac } = await admin.from('facilitators').select('id, name, email').eq('id', text(b.facilitator_id, 40)).eq('active', true).maybeSingle();
      if (!fac) return bad('This facilitator is not available.', 404);
      if (!(await facilitatorSlots(admin, fac.id)).includes(starts)) return bad('That time has just been taken. Please choose another.', 409);
      const { error } = await admin.from('bookings').insert({ user_id: uid, kind: 'human', facilitator_id: fac.id, course_id: courseId, topic, starts_at: starts, duration_minutes: OFFICE_MIN });
      if (error) return bad(error.code === '23505' ? 'That time is taken, or you already have a session then.' : 'We could not book this. Please try again.', 409);
      await tryEmail(fac.email, 'A learner asked for a session', `Hello ${fac.name},\n\n${fullName(me) || 'A learner'} asked for a 15-minute office hour on ${when(starts)} (Kenya time).\n\nBefore you meet, read what they covered with the AI tutor and in class: https://admins.juainstitute.tech/facilitator/learner/${uid}\n\nTopic: ${topic}\n\nApprove or decline it here: https://admins.juainstitute.tech/facilitator`);
      return ok(`Request sent to ${fac.name}. You will be told when it is approved.`);
    }

    case 'facilitator_absent': {
      // The learner waited but the facilitator did not come: recorded, and the Jua team is told.
      const { data: bk, error } = await admin
        .from('bookings')
        .update({ attendance: 'facilitator_absent', closed_at: new Date().toISOString() })
        .eq('id', text(b.id, 40))
        .eq('user_id', uid)
        .eq('kind', 'human')
        .eq('status', 'approved')
        .is('attendance', null)
        .lt('starts_at', new Date().toISOString())
        .select('topic, starts_at, facilitator:facilitators(name)')
        .maybeSingle();
      if (error || !bk) return bad('This session was already recorded.', 404);
      const fac = one(bk.facilitator as unknown as { name: string } | { name: string }[]);
      await tryEmail(ADMIN_EMAIL, 'A facilitator missed an office hour', `${fullName(me) || 'A learner'} says ${fac?.name ?? 'the facilitator'} did not come to the office hour on ${when(bk.starts_at)} (${bk.topic}).

https://juainstitute.tech/admin/facilitators`);
      return ok('Thank you for telling us. Sorry about that: please book another time, and the Jua team will follow up.');
    }
    case 'cancel_booking': {
      // Office hours with a facilitator can be cancelled up to 2 hours before (the facilitator has kept the time).
      const { data: cur } = await admin.from('bookings').select('kind, status, starts_at').eq('id', text(b.id, 40)).eq('user_id', uid).maybeSingle();
      if (cur?.kind === 'human' && cur.status === 'approved' && Date.parse(cur.starts_at) - Date.now() < 2 * 3600_000 && Date.parse(cur.starts_at) > Date.now())
        return bad('Office hours can be cancelled up to 2 hours before. Send your facilitator a message from your bookings page instead.', 409);
      const { data: bk } = await admin
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', text(b.id, 40))
        .eq('user_id', uid)
        .in('status', ['requested', 'approved'])
        .select('id, topic, starts_at, class_session_id, facilitator:facilitators(name, email)')
        .maybeSingle();
      if (!bk) return bad('This session was already closed.', 404);
      if (bk.class_session_id) await admin.from('class_sessions').update({ status: 'cancelled' }).eq('id', bk.class_session_id);
      const fac = one(bk.facilitator as unknown as { name: string; email: string } | { name: string; email: string }[]);
      if (fac) await tryEmail(fac.email, 'Session cancelled', `Hello ${fac.name},\n\n${fullName(me) || 'A learner'} cancelled the session on ${when(bk.starts_at)} (${bk.topic}).`);
      return ok();
    }
  }
  return bad('Unknown action.');
}
