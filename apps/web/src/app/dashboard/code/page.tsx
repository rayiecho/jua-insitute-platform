import { Studio } from '@/components/code/Studio';
import { portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

/** Code studio: the learner's own coding projects in the Jua code editor. */
export default async function CodePage() {
  const { learner } = await portalLearner('/dashboard/code');
  return <Studio userId={learner.id} />;
}
