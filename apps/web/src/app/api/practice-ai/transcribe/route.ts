import { NextResponse } from 'next/server';
import { rateLimited, requireUser } from '@/lib/auth/guards';

/** Speech to text for the practice AI's microphone (and English speaking practice). The audio is not stored. */
export async function POST(request: Request) {
  const { denied } = await requireUser();
  // Signed-in learners only (paid AI); the local lesson preview may use it without signing in.
  if (denied && process.env.NODE_ENV !== 'development') return denied;
  if (rateLimited(request, 'transcribe', 40, 10 * 60_000)) return NextResponse.json({ error: 'Too many recordings at once. Take a short break.' }, { status: 429 });
  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: 'Speech is not set up.' }, { status: 503 });
  const form = await request.formData().catch(() => null);
  const audio = form?.get('audio');
  if (!(audio instanceof Blob) || audio.size < 500) return NextResponse.json({ error: 'No sound was recorded. Try again, a bit closer to the microphone.' }, { status: 400 });
  if (audio.size > 8_000_000) return NextResponse.json({ error: 'That recording is too long.' }, { status: 413 });
  const out = new FormData();
  out.append('file', audio, 'speech.webm');
  out.append('model', 'whisper-large-v3-turbo');
  const lang = String(form?.get('language') ?? '');
  if (/^(en|sw)$/.test(lang)) out.append('language', lang);
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: out });
  if (!res.ok) return NextResponse.json({ error: 'We could not hear that. Try again, or type instead.' }, { status: 502 });
  const j = (await res.json()) as { text?: string };
  return NextResponse.json({ text: (j.text ?? '').trim() });
}
