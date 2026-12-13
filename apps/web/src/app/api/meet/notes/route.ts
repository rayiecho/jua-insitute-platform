import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { meetAccess } from '@/lib/portal/meet';

type Seg = { start: number; text: string; no_speech_prob?: number; avg_logprob?: number };
// What the speech model writes when it hears only noise.
const NOISE = /^(thank you( (so|very) much)?|thanks for watching|you|bye|okay|subtitles.*|\W*)[.!]?$/i;

/** A few seconds of one person's voice → text, kept with their name. The sound itself is never stored. */
export async function POST(request: Request) {
  if (await rateLimited(request, 'meet-notes', 30, 60_000)) return NextResponse.json({ error: 'Too fast.' }, { status: 429 });
  const form = await request.formData().catch(() => null);
  const a = await meetAccess(String(form?.get('id') ?? ''), String(form?.get('as') ?? ''));
  if ('error' in a) return NextResponse.json({ error: a.error }, { status: a.status });
  if ((!a.isFac && !a.isLearner) || a.booking.status !== 'approved') return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  if (Date.now() > new Date(a.booking.starts_at).getTime() + (a.booking.duration_minutes + 90) * 60_000) return NextResponse.json({ error: 'This session has ended.' }, { status: 403 });
  const audio = form?.get('audio');
  if (!(audio instanceof Blob) || audio.size < 1500 || audio.size > 3_000_000) return NextResponse.json({ error: 'No sound.' }, { status: 400 });
  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: 'Not set up.' }, { status: 503 });
  // The browser's clock for when it was said, kept within reason.
  const asked = Number(form?.get('at'));
  const at = Number.isFinite(asked) && Math.abs(Date.now() - asked) < 5 * 60_000 ? asked : Date.now();

  const out = new FormData();
  out.append('file', audio, audio.type.includes('mp4') ? 'voice.mp4' : 'voice.webm');
  out.append('model', 'whisper-large-v3-turbo');
  out.append('response_format', 'verbose_json');
  out.append('prompt', `A lesson at Jua Institute about ${a.booking.topic}. ${a.course ?? ''}`.slice(0, 200));
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: out });
  if (!res.ok) return NextResponse.json({ error: 'Could not hear.' }, { status: 502 });
  const j = (await res.json()) as { text?: string; segments?: Seg[] };
  const text = (j.segments?.length ? j.segments.filter((s) => (s.no_speech_prob ?? 0) < 0.6 && (s.avg_logprob ?? 0) > -1.2).map((s) => s.text).join(' ') : (j.text ?? '')).replace(/\s+/g, ' ').trim();
  if (!text || NOISE.test(text)) return NextResponse.json({ ok: true, text: '' });
  const { error } = await a.admin.from('meet_lines').insert({ booking_id: a.booking.id, speaker: a.isFac ? a.fac!.name : a.learnerName, said_at: new Date(at).toISOString(), text: text.slice(0, 4000) });
  return error ? NextResponse.json({ error: 'Could not save.' }, { status: 500 }) : NextResponse.json({ ok: true, text });
}
