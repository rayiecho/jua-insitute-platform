import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { rateLimited, requireUser } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { VOICE_LIMIT_MESSAGE, addVoiceSeconds, voiceAllowance, voiceSettings } from '@/lib/voice';

/**
 * Speech to text for the practice AI's microphone (and English speaking practice). The audio is not stored.
 * The daily limit (Admin → Voice, off by default) counts seconds of speech only; the learner can always type.
 */
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const { user, denied } = await requireUser();
  // Signed-in learners only (paid AI); the local lesson preview may use it without signing in.
  if (denied && process.env.NODE_ENV !== 'development') return denied;
  if (await rateLimited(request, 'transcribe', 40, 10 * 60_000)) return NextResponse.json({ error: 'Too many recordings at once. Take a short break.' }, { status: 429 });
  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: 'Speech is not set up.' }, { status: 503 });
  const admin = user ? createAdminClient() : null;
  const settings = admin ? await voiceSettings(admin).catch(() => null) : null;
  if (admin && user && settings) {
    const allowance = await voiceAllowance(admin, user.id, settings);
    if (!allowance.ok) return NextResponse.json({ error: VOICE_LIMIT_MESSAGE, limit: true }, { status: 429 });
  }
  const form = await request.formData().catch(() => null);
  const audio = form?.get('audio');
  if (!(audio instanceof Blob) || audio.size < 500) return NextResponse.json({ error: 'No sound was recorded. Try again, a bit closer to the microphone.' }, { status: 400 });
  if (audio.size > 8_000_000) return NextResponse.json({ error: 'That recording is too long.' }, { status: 413 });
  const out = new FormData();
  out.append('file', audio, 'speech.webm');
  out.append('model', 'whisper-large-v3-turbo');
  out.append('response_format', 'verbose_json'); // gives the length of the speech, for the daily count
  const lang = String(form?.get('language') ?? '');
  if (/^(en|sw)$/.test(lang)) out.append('language', lang);
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: out });
  if (!res.ok) return NextResponse.json({ error: 'We could not hear that. Try again, or type instead.' }, { status: 502 });
  const j = (await res.json()) as { text?: string; duration?: number };
  if (admin && user) await addVoiceSeconds(admin, user.id, Number(j.duration ?? 0));
  return NextResponse.json({ text: (j.text ?? '').trim() });
}
