import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { PHASE1_GOAL } from '@/content/support';

/** Staff: set the headquarters progress bar on /support (raised, contributors, goal). */
export async function PUT(request: Request) {
  const { user, denied } = await requireAdmin('finance');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const raised = Number(b.raised);
  const contributors = Number(b.contributors);
  const goal = Number(b.goal);
  if (!Number.isFinite(raised) || raised < 0 || !Number.isFinite(contributors) || contributors < 0) return NextResponse.json({ error: 'Enter amounts of zero or more.' }, { status: 400 });
  const value = { raised: Math.round(raised), contributors: Math.round(contributors), goal: Number.isFinite(goal) && goal > 0 ? Math.round(goal) : PHASE1_GOAL, updatedBy: user.email };
  const { error } = await createAdminClient().from('app_integrations').upsert({ key: 'fundraising', value, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, value });
}
