import { createAdminClient } from '@/lib/supabase/admin';
import { PHASE1_GOAL } from '@/content/support';

/** The headquarters progress bar, set by staff at /admin/fundraising (app_integrations, key "fundraising"). */
export type Fundraising = { raised: number; contributors: number; goal: number; updatedAt: string | null };

export async function getFundraising(): Promise<Fundraising> {
  const { data } = await createAdminClient().from('app_integrations').select('value, updated_at').eq('key', 'fundraising').maybeSingle();
  const v = (data?.value ?? {}) as Partial<Fundraising>;
  return {
    raised: Math.max(0, Number(v.raised) || 0),
    contributors: Math.max(0, Math.round(Number(v.contributors) || 0)),
    goal: Number(v.goal) > 0 ? Number(v.goal) : PHASE1_GOAL,
    updatedAt: data?.updated_at ?? null,
  };
}
