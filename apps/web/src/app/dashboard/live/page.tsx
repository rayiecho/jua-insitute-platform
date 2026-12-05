import { LiveClasses } from '@/components/tutor/LiveClasses';
import { portalLearner } from '@/lib/portal/core';
import { LEARNER_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';

export const dynamic = 'force-dynamic';

export default async function LivePage() {
  await portalLearner('/dashboard/live');
  return (
    <>
      <SectionTabs tabs={LEARNER_LIVE_TABS} />
      <LiveClasses embedded />
    </>
  );
}
