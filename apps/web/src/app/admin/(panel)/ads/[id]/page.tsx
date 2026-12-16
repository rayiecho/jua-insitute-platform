import { notFound } from 'next/navigation';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdEditor, type Ad } from '@/components/admin/AdEditor';

export const dynamic = 'force-dynamic';

export default async function AdPage({ params }: { params: Promise<{ id: string }> }) {
  await assertAdminPage('content');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const admin = createAdminClient();
  const { data } = await admin.from('ads').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const base = admin.storage.from('lesson-videos').getPublicUrl('').data.publicUrl.replace(/\/*$/, '/');
  return <AdEditor ad={data as Ad} publicBase={base} />;
}
