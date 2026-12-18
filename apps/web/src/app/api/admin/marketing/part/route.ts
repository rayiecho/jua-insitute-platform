import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { mediaBucket } from '@/lib/media';

/** One part (up to 8 MB) of a team kit upload: the raw bytes, with ?key=&uploadId=&part= in the address. */
export async function PUT(request: Request) {
  const { denied } = await requireAdmin(['communications', 'admissions']);
  if (denied) return denied;
  const q = new URL(request.url).searchParams;
  const key = q.get('key') ?? '';
  const uploadId = q.get('uploadId') ?? '';
  const n = Number(q.get('part'));
  if (!key.startsWith('lesson-videos/team-kit/') || !uploadId || !(n >= 1 && n <= 10_000)) return NextResponse.json({ error: 'Bad part.' }, { status: 400 });
  const bucket = await mediaBucket();
  if (!bucket) return NextResponse.json({ error: 'File storage is not connected here.' }, { status: 503 });
  const body = await request.arrayBuffer();
  if (body.byteLength > 10 * 1024 * 1024) return NextResponse.json({ error: 'Part too large.' }, { status: 413 });
  const part = await bucket.resumeMultipartUpload(key, uploadId).uploadPart(n, body);
  return NextResponse.json({ ok: true, part: { partNumber: part.partNumber, etag: part.etag } });
}
