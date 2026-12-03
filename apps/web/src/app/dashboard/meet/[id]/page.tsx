import { notFound } from 'next/navigation';
import { MeetRoom } from '@/components/portal/MeetRoom';
import { one, portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

export default async function MeetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { admin, learner } = await portalLearner(`/dashboard/meet/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: b } = await admin.from('bookings').select('topic, starts_at, meeting_link, facilitator:facilitators(name)').eq('id', id).eq('user_id', learner.id).eq('kind', 'human').maybeSingle();
  if (!b) notFound();
  const at = new Date(b.starts_at).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });
  return <MeetRoom id={id} as="learner" meet={b.meeting_link} title={b.topic} sub={`With ${one(b.facilitator as unknown as { name: string } | { name: string }[])?.name ?? 'your facilitator'}, ${at} (Kenya time)`} back="/dashboard/bookings" />;
}
