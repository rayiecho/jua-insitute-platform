import Link from 'next/link';
import { PageHeader } from '@/components/admin/ui';
import { MediaLibrary } from '@/components/admin/studio/MediaLibrary';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/** Every video, PDF, picture and file uploaded for lessons (Cloudflare R2, media.juainstitute.tech). */
export default async function MediaPage() {
  await assertAdminPage('content');
  const admin = createAdminClient();
  const [{ data: assets, error }, { data: courses }] = await Promise.all([admin.from('media_assets').select('*').order('created_at', { ascending: false }).limit(500), admin.from('courses').select('id, title').order('title')]);
  return (
    <div className="w-full max-w-6xl">
      <Link href="/admin/studio" className="text-sm font-semibold text-tan hover:text-ink">
        ← Content studio
      </Link>
      <PageHeader title="Media library" description="Upload videos, PDFs, pictures, audio and documents once, then use them in any lesson. Files marked “In Resources” also appear in learners' Resources tab." />
      {error ? <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">The media tables are not set up yet. Run 0031_learning_app.sql in the Supabase SQL editor.</p> : <MediaLibrary initial={assets ?? []} courses={courses ?? []} />}
    </div>
  );
}
