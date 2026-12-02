import { NextResponse } from 'next/server';
import { requireUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

const SIMS = new Set(['typing-trainer', 'project', 'mouse-practice', 'workspace', 'ai-plan', 'placement']);

/** Saves a practice result (e.g. typing speed) for the signed-in learner. Used by the week 4 check-up results. */
export async function POST(request: Request) {
  if (rateLimited(request, 'practice-result', 30, 60_000)) return NextResponse.json({ error: 'Too many results' }, { status: 429 });
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { nodeId?: string; sim?: string; data?: Record<string, unknown>; text?: string };
  if (!b.nodeId || !SIMS.has(b.sim ?? '') || !b.data || typeof b.data !== 'object') return NextResponse.json({ error: 'nodeId, sim and data are required' }, { status: 400 });
  // Only small numbers are kept: a result, not a copy of what was typed.
  const data: Record<string, unknown> = Object.fromEntries(Object.entries(b.data).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)).slice(0, 10));
  // A learning plan the learner chose to save to their profile (AI for everyday life, lesson 18).
  if (b.sim === 'ai-plan' && typeof b.text === 'string') data.text = b.text.slice(0, 4000);
  const { error } = await createAdminClient().from('practice_results').insert({ user_id: user.id, node_id: b.nodeId, sim: b.sim, data });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
