import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { DAILY_NEURON_CAP } from '@/lib/aiFallback';

/**
 * For the monitor (apps/cron-worker): is Claude's credit used up, and how much of today's Cloudflare AI
 * safety net is used? 200 when all is well, 503 with the reason when staff should act.
 */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const admin = createAdminClient();
  const [{ data: c }, { data: f }] = await Promise.all([
    admin.from('app_integrations').select('value').eq('key', 'claude_credit').maybeSingle(),
    admin.from('app_integrations').select('value').eq('key', 'ai_text_fallback').maybeSingle(),
  ]);
  const empty = ((c?.value ?? {}) as { empty_since?: string | null }).empty_since ?? null;
  const fb = (f?.value ?? {}) as { day?: string; neurons?: number; answers?: number };
  const today = fb.day === new Date().toISOString().slice(0, 10);
  const fallback = { answers: today ? Number(fb.answers) || 0 : 0, neurons: today ? Number(fb.neurons) || 0 : 0, cap: DAILY_NEURON_CAP };
  if (empty)
    return NextResponse.json(
      { ok: false, problem: `Claude's credit is used up (since ${empty}). AI help is answering from the backups (Groq, then Cloudflare) until it is topped up at console.anthropic.com. Backup answers today: ${fallback.answers}.`, fallback },
      { status: 503 },
    );
  return NextResponse.json({ ok: true, fallback });
}
