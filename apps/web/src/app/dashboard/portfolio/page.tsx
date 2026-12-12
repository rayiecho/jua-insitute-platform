import { portalLearner } from '@/lib/portal/core';
import { portfolioData } from '@/lib/portfolio';
import { SITE_ORIGIN } from '@/lib/supabase/cookie-domain';
import { PortfolioEditor } from '@/components/dashboard/PortfolioEditor';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Portfolio · Jua' };

/** Portfolio: the working portfolio each learner graduates with. */
export default async function PortfolioPage() {
  const { admin, learner } = await portalLearner('/dashboard/portfolio');
  const d = await portfolioData(admin, learner.id);
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Portfolio</h1>
      <p className="mt-1 max-w-3xl text-ink/65">You graduate with a working portfolio. Build it as you go: add your work, then publish one link to share with employers, customers and partners.</p>
      <div className="mt-6">
        <PortfolioEditor start={d.portfolio} auto={{ programmes: d.programmes, mission: d.mission }} origin={SITE_ORIGIN} />
      </div>
    </div>
  );
}
