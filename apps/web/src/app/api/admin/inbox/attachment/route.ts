import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';

/**
 * Admin: open an attachment of an email sent to info@ (saved by apps/email-worker in the private
 * "inbox-attachments" bucket). Staff only; redirects to a link that works for ten minutes.
 * `download=1` saves the file instead of showing it.
 * Admissions staff (without Communications) may open only files of emails with programme applicants
 * (sent from an applicant's page in Admin → Programme applications).
 */
export async function GET(request: Request) {
  const { access, denied } = await requireAdmin(['communications', 'admissions']);
  if (denied) return denied;
  const url = new URL(request.url);
  const path = url.searchParams.get('path') ?? '';
  if (!/^[0-9a-f-]{36}\/\d+-[^/]+$/i.test(path)) return NextResponse.json({ error: 'Unknown attachment' }, { status: 400 });
  if (!has(access, 'communications')) {
    const admin = createAdminClient();
    const { data: mail } = await admin.from('inbox_emails').select('to_address, from_address').eq('id', path.split('/')[0]).maybeSingle();
    const who = [mail?.to_address, mail?.from_address].filter(Boolean).map((x) => String(x).toLowerCase());
    const { data: app } = who.length ? await admin.from('programme_applications').select('id').in('email', who).limit(1).maybeSingle() : { data: null };
    if (!app) return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  }
  const name = path.replace(/^[^/]+\/\d+-/, '');
  const { data, error } = await createAdminClient()
    .storage.from('inbox-attachments')
    .createSignedUrl(path, 600, url.searchParams.get('download') ? { download: name } : undefined);
  if (error || !data?.signedUrl) return NextResponse.json({ error: 'This attachment is not available. Open it in Gmail.' }, { status: 404 });
  return NextResponse.redirect(new URL(data.signedUrl, request.url));
}
