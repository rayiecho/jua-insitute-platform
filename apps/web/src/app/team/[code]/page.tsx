import { notFound } from 'next/navigation';
import { TeamRoom } from '@/components/team/TeamRoom';
import { createAdminClient } from '@/lib/supabase/admin';
import { leadByCode } from '@/lib/team';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Your Jua team room',
  description: 'Your own link and QR code to apply to the Jua Programme, with posters and videos to share.',
  robots: { index: false, follow: false },
};

/** A marketing lead's own page: their link, QR code and counts, and the kit with their link in every message. */
export default async function LeadPage({ params }: { params: Promise<{ code: string }> }) {
  const lead = await leadByCode(createAdminClient(), decodeURIComponent((await params).code));
  if (!lead) notFound();
  return <TeamRoom lead={lead} />;
}
