import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { requireUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { recordProject } from '@/lib/learn/project';

const SIMS = new Set(['typing-trainer', 'project', 'mouse-practice', 'workspace', 'ai-plan', 'placement']);
const NAME_OK = /^[\w-][\w.-]*\.(html|css|js)$/i;

/** Saves a practice result (e.g. typing speed) for the signed-in learner. Used by the check-up results and course projects. */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'practice-result', 30, 60_000)) return NextResponse.json({ error: 'Too many results' }, { status: 429 });
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { nodeId?: string; sim?: string; data?: Record<string, unknown>; text?: string; url?: string; simulator?: boolean; needsLink?: boolean; files?: Record<string, unknown> };
  if (!b.nodeId || !SIMS.has(b.sim ?? '') || !b.data || typeof b.data !== 'object') return NextResponse.json({ error: 'nodeId, sim and data are required' }, { status: 400 });
  // Only small numbers are kept: a result, not a copy of what was typed.
  const data: Record<string, unknown> = Object.fromEntries(Object.entries(b.data).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)).slice(0, 10));
  // A learning plan the learner chose to save to their profile (AI for everyday life, lesson 18).
  if (b.sim === 'ai-plan' && typeof b.text === 'string') data.text = b.text.slice(0, 4000);
  const admin = createAdminClient();
  const { error } = await admin.from('practice_results').insert({ user_id: user.id, node_id: b.nodeId, sim: b.sim, data });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // A course project: keep its assignment (steps, published link, the files) up to date.
  if (b.sim === 'project' && typeof data.done === 'number') {
    const url = typeof b.url === 'string' && /^https:\/\/[\w.-]+(\/[\w./%-]*)?$/i.test(b.url.trim()) ? b.url.trim().slice(0, 300) : null;
    let files: Record<string, string> | undefined;
    if (b.files && typeof b.files === 'object') {
      const list = Object.entries(b.files).filter(([n, t]) => NAME_OK.test(n) && typeof t === 'string').slice(0, 20) as [string, string][];
      if (list.reduce((s, [, t]) => s + t.length, 0) <= 200_000) files = Object.fromEntries(list);
    }
    try {
      await recordProject(admin, user.id, b.nodeId, data.done, typeof data.total === 'number' ? data.total : 0, { url, simulator: b.simulator === true, files, needsLink: b.needsLink === true });
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true });
}
