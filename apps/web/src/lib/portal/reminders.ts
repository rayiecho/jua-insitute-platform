import type { SupabaseClient } from '@supabase/supabase-js';
import { tell } from '@/lib/access/money';
import { sendEmail } from '@/lib/email/send';

const H = 3_600_000;
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });

/**
 * Booking reminders, run every hour: a day before and about an hour before each approved booking
 * (AI tutor sessions and office hours with a facilitator). The learner gets a notice, a phone
 * pop-up and an email; for office hours the facilitator gets an email too. Each reminder is sent
 * once: its notice link carries the booking id, and a sent one is never sent again.
 */
export async function bookingReminders(admin: SupabaseClient, now = Date.now()) {
  const sent = { day: 0, hour: 0 };
  const windows: [keyof typeof sent, number, number][] = [
    ['day', 23 * H, 25 * H],
    ['hour', 0.5 * H, 1.5 * H],
  ];
  for (const [which, from, to] of windows) {
    const { data: rows } = await admin
      .from('bookings')
      .select('id, user_id, kind, topic, starts_at, duration_minutes, meeting_link, facilitator:facilitators(name, email, meeting_link)')
      .eq('status', 'approved')
      .gt('starts_at', new Date(now + from).toISOString())
      .lte('starts_at', new Date(now + to).toISOString())
      .limit(500);
    for (const b of rows ?? []) {
      const ai = b.kind === 'ai';
      const href = `${ai ? '/dashboard/tutor' : '/dashboard/bookings'}?booking=${b.id}&r=${which}`;
      const { count } = await admin.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', b.user_id).eq('href', href);
      if (count) continue;
      const f = (Array.isArray(b.facilitator) ? b.facilitator[0] : b.facilitator) as { name: string; email: string; meeting_link: string | null } | null;
      const link = b.meeting_link || f?.meeting_link || '';
      const title = ai
        ? which === 'day' ? 'Your AI tutor session is tomorrow' : `Your AI tutor session starts at ${time(b.starts_at)}`
        : which === 'day' ? `Office hour with ${f?.name ?? 'your facilitator'} tomorrow` : `Office hour with ${f?.name ?? 'your facilitator'} at ${time(b.starts_at)}`;
      const body = ai
        ? `${when(b.starts_at)} (Kenya time), ${b.duration_minutes} minutes on "${b.topic}". Start it from your AI tutor page: it opens 10 minutes before. Use headphones in a quiet place if you can.`
        : `${when(b.starts_at)} (Kenya time), ${b.duration_minutes} minutes on "${b.topic}".${link ? ` Join with this link: ${link}` : ''} Write down your questions before you start. If you can't come, cancel it from your bookings page so someone else can use the time.`;
      await tell(admin, b.user_id, title, body, href);
      sent[which]++;
      if (!ai && f?.email) {
        const { data: u } = await admin.from('platform_users').select('first_name, last_name').eq('id', b.user_id).maybeSingle();
        await sendEmail({
          to: f.email,
          subject: `${which === 'day' ? 'Tomorrow' : 'In about an hour'}: office hour with ${[u?.first_name, u?.last_name].filter(Boolean).join(' ') || 'a learner'}`,
          text: `${when(b.starts_at)} (Kenya time), ${b.duration_minutes} minutes.\nTopic: ${b.topic}\n${link ? `Meeting link: ${link}\n` : ''}\nAfter the session, add a short note for the learner from the staff area.`,
        }).catch(() => undefined);
      }
    }
  }
  return sent;
}
