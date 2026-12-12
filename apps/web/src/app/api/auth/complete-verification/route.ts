import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { provisionAndVerify } from '@/lib/auth/provision';
import { staffAccess } from '@/lib/auth/guards';
import { isStaffAccess } from '@/lib/auth/roles';

// Called by AuthHashHandler right after it establishes the session from the
// magic-link hash (setSession) — this is the one place that actually marks
// the learner verified and (if they were mid-enrollment) creates their
// enrollment. See lib/auth/provision.ts for why this can't happen at
// application time.
export async function POST() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'not signed in' }, { status: 401 });
  }

  // The staff account skips learner set-up and always lands in the staff area.
  if (isStaffAccess(await staffAccess(user.email))) return NextResponse.json({ redirectTo: '/admin' });

  const admin = createAdminClient();

  // A facilitator who is not a learner goes to their own area, with no learner account made.
  const [{ data: fac }, { data: known }, { data: applied }] = await Promise.all([
    admin.from('facilitators').select('id').eq('email', (user.email ?? '').toLowerCase()).eq('active', true).maybeSingle(),
    admin.from('platform_users').select('id').eq('id', user.id).maybeSingle(),
    admin.from('enrollment_applications').select('id').eq('email', user.email).eq('status', 'pending').limit(1),
  ]);
  if (fac && !known && !applied?.length) return NextResponse.json({ redirectTo: '/facilitator' });

  const { redirectTo, error } = await provisionAndVerify(admin, user);

  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  return NextResponse.json({ redirectTo });
}
