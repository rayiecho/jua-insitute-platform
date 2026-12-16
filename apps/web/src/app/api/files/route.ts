import { isPublic, openFile, putFile, readGrant, type FileBucket } from '@/lib/files';

const deny = (msg: string, status: number) => new Response(msg, { status, headers: { 'cache-control': 'no-store' } });
// Kinds a browser may show in the page; anything else (web pages, scripts, unknown) is saved as a file,
// because private files are served from Jua's own address.
const SHOWABLE = /^(image\/(png|jpeg|gif|webp|avif)|application\/pdf|audio\/[\w.+-]+|video\/[\w.+-]+|text\/plain|text\/vtt)$/i;
const attachment = (name: string) => `attachment; filename="${name.replace(/[^\w.\- ]+/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`;

/**
 * Jua's files (lib/files.ts).
 *   GET ?t=<signed>              read one private file (or a public one) while the link is valid
 *   GET ?pub=<path>&name=<name>  download a public file (lesson-videos) instead of opening it
 *   PUT ?t=<signed>              upload one file to the path the link was made for
 */
export async function GET(request: Request) {
  const u = new URL(request.url);
  const pub = u.searchParams.get('pub');
  let bucket: FileBucket;
  let path: string;
  let dl: string | undefined;
  if (pub) {
    if (pub.includes('..')) return deny('Not found', 404);
    bucket = 'lesson-videos';
    path = pub;
    dl = u.searchParams.get('name') || pub.split('/').pop();
  } else {
    const g = await readGrant(u.searchParams.get('t') ?? '');
    if (!g || g.op !== 'get') return deny('This link has expired.', 403);
    bucket = g.b;
    path = g.p;
    dl = g.dl;
  }
  const obj = await openFile(bucket, path);
  if (!obj) return deny('Not found', 404);
  const headers = new Headers({
    'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
    'content-length': String(obj.size),
    'cache-control': isPublic(bucket) ? 'public, max-age=3600' : 'private, no-store',
    'x-content-type-options': 'nosniff',
  });
  headers.set('content-security-policy', "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'");
  const type = headers.get('content-type')!.split(';')[0].trim();
  if (dl || !SHOWABLE.test(type)) headers.set('content-disposition', attachment(dl || path.split('/').pop() || 'file'));
  return new Response(obj.body, { headers });
}

export async function PUT(request: Request) {
  const u = new URL(request.url);
  const g = await readGrant(u.searchParams.get('t') ?? '');
  if (!g || g.op !== 'put') return deny('This upload link has expired.', 403);
  const size = Number(request.headers.get('content-length') ?? 0);
  if (g.max && size > g.max) return deny('The file is too big.', 413);
  if (!request.body) return deny('No file was sent.', 400);
  const bytes = await request.arrayBuffer();
  if (g.max && bytes.byteLength > g.max) return deny('The file is too big.', 413);
  await putFile(g.b, g.p, bytes, request.headers.get('content-type') || 'application/octet-stream');
  return Response.json({ Key: `${g.b}/${g.p}` });
}
