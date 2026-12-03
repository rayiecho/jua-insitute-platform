import { LiveClasses } from '@/components/tutor/LiveClasses';
import { portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

export default async function LivePage() {
  await portalLearner('/dashboard/live');
  return <LiveClasses embedded />;
}
