import { createAdminClient } from '@/lib/supabase/admin';
import { isPhoto, photoKey } from '@/lib/portal/photos';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const { data } = await createAdminClient().from('app_integrations').select('value').eq('key', photoKey(id)).maybeSingle();
  const photo = (data?.value as { photo?: string } | null)?.photo;
  if (!isPhoto(photo)) return new Response(null, { status: 404 });
  const bytes = Uint8Array.from(atob(photo.split(',')[1]), (c) => c.charCodeAt(0));
  return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
