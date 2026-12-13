import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { notesViewer } from '@/lib/notes';

type Seg = { text: string; no_speech_prob?: number; avg_logprob?: number };
const NOISE = /^(thank you( (so|very) much)?|thanks for watching|you|bye|okay|subtitles.*|\W*)[.!]?$/i;

/**
 * A few seconds of a Google Meet class (the class tab's sound and the facilitator's microphone) → text.
 * The sound is sent to speech-to-text and never stored; only the words are kept.
 */
export async function POST(request: Request) {
  if (await rateLimited(request, 'class-note-lines', 40, 60_000)) return NextResponse.json({ error: 'Too fast.' }, { status: 429 });
  const v = await notesViewer();
  if (!v) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (!v.staff) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const id = String(form?.get('id') ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
  const { data: n } = await v.admin.from('class_notes').select('id, title, created_at, course:courses(title)').eq('id', id).maybeSingle();
  if (!n) return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
  if (Date.now() - new Date(n.created_at).getTime() > 4 * 3600_000) return NextResponse.json({ error: 'This class has ended.' }, { status: 403 });
  const audio = form?.get('audio');
  if (!(audio instanceof Blob) || audio.size < 1500 || audio.size > 4_000_000) return NextResponse.json({ error: 'No sound.' }, { status: 400 });
  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: 'Not set up.' }, { status: 503 });
  const asked = Number(form?.get('at'));
  const at = Number.isFinite(asked) && Math.abs(Date.now() - asked) < 5 * 60_000 ? asked : Date.now();
  const course = (Array.isArray(n.course) ? n.course[0] : n.course) as { title: string } | null;

  const out = new FormData();
  out.append('file', audio, audio.type.includes('mp4') ? 'class.mp4' : 'class.webm');
  out.append('model', 'whisper-large-v3-turbo');
  out.append('response_format', 'verbose_json');
  out.append('prompt', `A class at Jua Institute: ${n.title}. ${course?.title ?? ''}`.slice(0, 200));
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: out });
  if (!res.ok) return NextResponse.json({ error: 'Could not hear.' }, { status: 502 });
  const j = (await res.json()) as { text?: string; segments?: Seg[] };
  const words = (j.segments?.length ? j.segments.filter((s) => (s.no_speech_prob ?? 0) < 0.6 && (s.avg_logprob ?? 0) > -1.2).map((s) => s.text).join(' ') : (j.text ?? '')).replace(/\s+/g, ' ').trim();
  if (!words || NOISE.test(words)) return NextResponse.json({ ok: true, text: '' });
  const { error } = await v.admin.from('class_note_lines').insert({ note_id: id, speaker: 'Class', said_at: new Date(at).toISOString(), text: words.slice(0, 4000) });
  return error ? NextResponse.json({ error: 'Could not save.' }, { status: 500 }) : NextResponse.json({ ok: true, text: words });
}
