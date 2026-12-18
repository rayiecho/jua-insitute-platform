import { TeamRoom } from '@/components/team/TeamRoom';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Jua team room: posters, videos and the link to apply',
  description: 'Posters, videos and messages to share, with the link and QR code to apply to the Jua Programme.',
  robots: { index: false, follow: false },
};

/** The team room for everyone on Jua's team (no sign-in). Leads have their own page, /team/CODE. */
export default function TeamPage() {
  return <TeamRoom lead={null} />;
}
