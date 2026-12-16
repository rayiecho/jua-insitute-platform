import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

/**
 * Admin: open an attachment of an email sent to info@ (saved by apps/email-worker in the private
 * "inbox-attachments" bucket). Staff only; redirects to a link that works for ten minutes.
 * `download=1` saves the file instead of showing it.
 */
export async function GET(request: Request) {
  const { denied } = await requireAdmin('communications');
  if (denied) return denied;
  const url = new URL(request.url);
  const path = url.searchParams.get('path') ?? '';
  if (!/^[0-9a-f-]{36}\/\d+-[^/]+$/i.test(path)) return NextResponse.json({ error: 'Unknown attachment' }, { status: 400 });
  const name = path.replace(/^[^/]+\/\d+-/, '');
  const { data, error } = await createAdminClient()
    .storage.from('inbox-attachments')
    .createSignedUrl(path, 600, url.searchParams.get('download') ? { download: name } : undefined);
  if (error || !data?.signedUrl) return NextResponse.json({ error: 'This attachment is not available. Open it in Gmail.' }, { status: 404 });
  return NextResponse.redirect(new URL(data.signedUrl, request.url));
}
