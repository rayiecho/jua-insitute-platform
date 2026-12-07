import type { SupabaseClient } from '@supabase/supabase-js';
import { hasAccessStatus, learnerAccess } from './index';
import type { Tier } from './rules';

/**
 * The admission letter is issued once the learner has an access status: some of the Jua fee paid,
 * or a Jua Foundation Scholarship awarded (hub learners and staff too). A letter already issued
 * stays valid. Scholars' letters show the award and what they still pay, and by when.
 */
export async function admissionReady(admin: SupabaseClient, userId: string, opts: { staff?: boolean } = {}) {
  const [a, { data: issued }] = await Promise.all([learnerAccess(admin, userId, opts), admin.from('issued_documents').select('code').eq('user_id', userId).eq('kind', 'admission').maybeSingle()]);
  const app = a?.application && ['awarded', 'accepted'].includes(a.application.status) && a.application.tier_awarded ? a.application : null;
  return {
    ready: !!issued || (!!a && (!a.ready || hasAccessStatus(a))),
    access: a,
    award: app ? { id: app.id, tier: app.tier_awarded as Tier, status: app.status } : null,
  };
}
