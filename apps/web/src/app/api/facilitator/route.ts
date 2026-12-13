import { NextResponse } from 'next/server';
import { pushInBackground, pushToUsers } from '@/lib/push';
import { moveToBin } from '@/lib/recycle';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser } from '@/lib/auth/guards';
import { notify, one, tryEmail } from '@/lib/portal/core';
import { isPhoto, savePhoto } from '@/lib/portal/photos';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const mins = (v: unknown) => {
  const m = /^(\d{2}):(\d{2})$/.exec(text(v, 5));
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
};

/** A facilitator's own actions: hours, days off, profile, and answering booking requests. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user?.email) return bad('Please sign in.', 401);
  const admin = createAdminClient();
  const { data: me } = await admin.from('facilitators').select('id, name, meeting_link').eq('email', user.email.toLowerCase()).eq('active', true).maybeSingle();
  if (!me) return bad('Not authorized.', 403);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  switch (b.action) {
    case 'meet_link': {
      // The link for the weekly class with this facilitator (Admin -> Timetable & groups).
      const link = text(b.meet_link, 300);
      if (link && !/^https:\/\/\S+$/.test(link)) return bad('Paste the full link, starting with https://');
      const { data: g } = await admin.from('cohort_groups').update({ meet_link: link || null }).eq('id', text(b.group_id, 40)).eq('facilitator_id', me.id).select('id').maybeSingle();
      return g ? NextResponse.json({ ok: true, message: 'Saved. Your learners see it with their class time.' }) : bad('This is not your group.', 403);
    }
    case 'message': {
      // A short update to every learner in one of this facilitator's programmes.
      const courseId = text(b.course_id, 40);
      const title = text(b.title, 100);
      const body = text(b.body, 1200);
      if (!title || !body) return bad('Write a title and a message.');
      const { data: teaches } = await admin.from('facilitator_courses').select('course_id').eq('facilitator_id', me.id).eq('course_id', courseId).maybeSingle();
      if (!teaches) return bad('You can message only the programmes you teach.', 403);
      const { data: enr } = await admin.from('enrollments').select('user_id').eq('course_id', courseId).limit(5000);
      const ids = [...new Set((enr ?? []).map((e) => e.user_id as string))];
      if (!ids.length) return bad('Nobody is in this programme yet.');
      const { data: course } = await admin.from('courses').select('slug').eq('id', courseId).maybeSingle();
      const { error } = await admin.from('notifications').insert(ids.map((user_id) => ({ user_id, title: `${me.name}: ${title}`, body, href: `/dashboard/courses/${course?.slug ?? ''}` })));
      if (error) return bad('Not sent. Please try again.', 500);
      await pushInBackground(pushToUsers(admin, ids, { title: `${me.name}: ${title}`, body, url: `/dashboard/courses/${course?.slug ?? ''}` }));
      await admin.from('facilitator_messages').insert({ facilitator_id: me.id, course_id: courseId, title, body, sent_to: ids.length });
      return NextResponse.json({ ok: true, message: `Sent to ${ids.length} learner${ids.length === 1 ? '' : 's'}.` });
    }

    case 'add_hours': {
      const start = mins(b.start);
      const end = mins(b.end);
      const weekday = Number(b.weekday);
      if (!(weekday >= 0 && weekday <= 6) || start < 0 || end <= start) return bad('Choose a day, and an end time after the start time.');
      if (end - start < 30) return bad('A session is 30 minutes, so leave at least that long.');
      const { data: same } = await admin.from('facilitator_hours').select('start_min, end_min').eq('facilitator_id', me.id).eq('weekday', weekday);
      if ((same ?? []).some((h) => h.start_min < end && h.end_min > start)) return bad('These hours overlap with ones you already have that day.');
      const { error } = await admin.from('facilitator_hours').insert({ facilitator_id: me.id, weekday, start_min: start, end_min: end });
      return error ? bad('Could not save.', 500) : NextResponse.json({ ok: true, message: 'Hours added.' });
    }
    case 'remove_hours':
      await moveToBin(admin, { area: 'Facilitator', label: `Office hours of ${me.name}`, by: user.email ?? '', parts: [{ table: 'facilitator_hours', match: { id: text(b.id, 40), facilitator_id: me.id } }] });
      return NextResponse.json({ ok: true });
    case 'add_day_off': {
      const day = text(b.day, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return bad('Choose a date.');
      await admin.from('facilitator_days_off').upsert({ facilitator_id: me.id, day }, { onConflict: 'facilitator_id,day', ignoreDuplicates: true });
      return NextResponse.json({ ok: true, message: 'Day off added.' });
    }
    case 'remove_day_off':
      await moveToBin(admin, { area: 'Facilitator', label: `Day off of ${me.name}: ${text(b.day, 10)}`, by: user.email ?? '', parts: [{ table: 'facilitator_days_off', match: { facilitator_id: me.id, day: text(b.day, 10) } }] });
      return NextResponse.json({ ok: true });
    case 'photo': {
      if (!isPhoto(b.photo)) return bad('That picture is too big or not a photo.');
      const { error } = await savePhoto(admin, me.id, b.photo);
      return error ? bad('Could not save.', 500) : NextResponse.json({ ok: true });
    }
    case 'profile': {
      const link = text(b.meeting_link, 300);
      if (link && !/^https:\/\//.test(link)) return bad('The Google Meet link must start with https://');
      const { error } = await admin.from('facilitators').update({ bio: text(b.bio, 600) || null, subjects: text(b.subjects, 200) || null, meeting_link: link || null }).eq('id', me.id);
      return error ? bad('Could not save.', 500) : NextResponse.json({ ok: true, message: 'Saved.' });
    }
    case 'approve':
    case 'decline':
    case 'cancel': {
      const approve = b.action === 'approve';
      const link = text(b.meeting_link, 300) || me.meeting_link || '';
      if (approve && link && !/^https:\/\//.test(link)) return bad('The Google Meet link must start with https://');
      const { data: bk } = await admin
        .from('bookings')
        .update({ status: approve ? 'approved' : b.action === 'decline' ? 'declined' : 'cancelled', note: text(b.note, 400) || null, ...(approve ? { meeting_link: link || null } : {}) })
        .eq('id', text(b.id, 40))
        .eq('facilitator_id', me.id)
        .eq('status', b.action === 'cancel' ? 'approved' : 'requested')
        .select('user_id, topic, starts_at, note, learner:platform_users(first_name, email)')
        .maybeSingle();
      if (!bk) return bad('This request was already answered or cancelled.', 404);
      const at = new Date(bk.starts_at).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
      const word = approve ? 'approved' : b.action === 'decline' ? 'declined' : 'cancelled';
      await notify(admin, bk.user_id, `Session ${word}`, `${me.name}: ${bk.topic}, ${at}`, '/dashboard/bookings');
      const l = one(bk.learner as unknown as { first_name: string; email: string } | { first_name: string; email: string }[]);
      if (l) await tryEmail(l.email, `Your Jua session was ${word}`, `Hello,\n\nYour session with ${me.name} on ${at} (Kenya time) was ${word}.\n\nTopic: ${bk.topic}${bk.note ? `\nNote: ${bk.note}` : ''}${approve ? `\nJoin from your Jua dashboard.${link ? ` Or on Google Meet: ${link}` : ''}` : ''}\n\nSee it here: https://juainstitute.tech/dashboard/bookings`);
      return NextResponse.json({ ok: true });
    }
  }
  return bad('Unknown action.');
}
