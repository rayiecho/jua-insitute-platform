import { notFound } from 'next/navigation';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdEditor, type Ad } from '@/components/admin/AdEditor';

export const dynamic = 'force-dynamic';

export default async function AdPage({ params }: { params: Promise<{ id: string }> }) {
  await assertAdminPage('content');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await createAdminClient().from('ads').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const base = `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '')}/storage/v1/object/public/lesson-videos/`;
  return <AdEditor ad={data as Ad} publicBase={base} />;
}
