import { portalLearner } from '@/lib/portal/core';
import { cohortOf } from '@/lib/cohort';
import { MissionBuilder } from '@/components/dashboard/MissionBuilder';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mission builder · Jua' };

/** Mission builder: weeks 9–12, from the problem to a pitch, with mentors and coaches. */
export default async function MissionPage() {
  const { admin, learner } = await portalLearner('/dashboard/mission');
  const [place, { data: me }] = await Promise.all([cohortOf(admin, learner.id), admin.from('programme_applications').select('country').eq('user_id', learner.id).limit(1).maybeSingle()]);
  const rw = /rwanda/i.test(me?.country ?? '');
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Mission builder</h1>
      <p className="mt-1 max-w-3xl text-ink/65">
        {place?.phase === 'mission'
          ? `Week ${place.week} of 12: you are in the mission phase. Turn your idea into something real: a clear plan with real numbers, ready for a prototype.`
          : 'Weeks 9–12 are the mission phase. You can start now: write down the problem you care about, and come back to it as you learn.'}
      </p>
      <div className="mt-6">
        <MissionBuilder currency={rw ? 'RWF' : 'KSh'} />
      </div>
    </div>
  );
}
