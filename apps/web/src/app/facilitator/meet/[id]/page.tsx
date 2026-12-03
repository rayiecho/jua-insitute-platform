import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { MeetRoom } from '@/components/portal/MeetRoom';
import { getSessionUser } from '@/lib/auth/guards';
import { fullName, one } from '@/lib/portal/core';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Session · Jua Institute', robots: { index: false } };

export default async function FacilitatorMeet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/facilitator/meet/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = createAdminClient();
  const { data: me } = await admin.from('facilitators').select('id').eq('email', (user.email ?? '').toLowerCase()).eq('active', true).maybeSingle();
  const { data: b } = me ? await admin.from('bookings').select('topic, starts_at, meeting_link, learner:platform_users(first_name, last_name)').eq('id', id).eq('facilitator_id', me.id).maybeSingle() : { data: null };
  if (!b) notFound();
  const at = new Date(b.starts_at).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
  return (
    <div className="min-h-screen bg-[#f6f2ea]">
      <header className="flex items-center gap-4 bg-ink px-5 py-4 sm:px-10">
        <Logo light />
        <Link href="/facilitator" className="ml-auto text-sm font-semibold text-gold">
          ← My page
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <MeetRoom id={id} as="facilitator" meet={b.meeting_link} title={b.topic} sub={`With ${fullName(one(b.learner as unknown as { first_name: string; last_name: string } | { first_name: string; last_name: string }[]) ?? {}) || 'your learner'}, ${at} (Kenya time)`} back="/facilitator" />
      </main>
    </div>
  );
}
