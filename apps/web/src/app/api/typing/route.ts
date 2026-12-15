import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { rateLimited, requireUser } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { ACCURACY_TO_PASS, FINAL_WPM, TYPING_STAGES } from '@/content/typing';

/** Save one typing stage or test result (the typing course, required for every learner). */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'typing', 60, 10 * 60_000)) return NextResponse.json({ error: 'Too many results at once.' }, { status: 429 });
  const { user, denied } = await requireUser();
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { stage?: number; wpm?: number; accuracy?: number; device?: string };
  const stage = Math.round(Number(b.stage));
  const wpm = Math.max(0, Math.min(200, Math.round(Number(b.wpm) || 0)));
  const accuracy = Math.max(0, Math.min(100, Math.round(Number(b.accuracy) || 0)));
  if (!(stage >= 1 && stage <= TYPING_STAGES.length + 1)) return NextResponse.json({ error: 'Unknown stage.' }, { status: 400 });
  // Passing is decided here, from the numbers, never taken from the browser.
  const need = stage > TYPING_STAGES.length ? FINAL_WPM : TYPING_STAGES[stage - 1].wpm;
  const passed = wpm >= need && accuracy >= ACCURACY_TO_PASS;
  const { data, error } = await createAdminClient().from('typing_results').insert({ user_id: user.id, stage, wpm, accuracy, passed, device: b.device === 'phone' ? 'phone' : 'keyboard' }).select('id').single();
  if (error) return NextResponse.json({ ok: false, saved: false }, { status: 503 }); // kept on the device until the table exists
  return NextResponse.json({ ok: true, passed, id: data.id });
}
