import Link from 'next/link';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { Badge, EmptyState, PageHeader } from '@/components/admin/ui';
import { NewAdButton } from '@/components/admin/AdEditor';

export const dynamic = 'force-dynamic';

const TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral'> = { ready: 'green', queued: 'amber', rendering: 'amber', failed: 'red', draft: 'neutral' };
const LABEL: Record<string, string> = { ready: 'Ready', queued: 'Starting', rendering: 'Being made', failed: 'Failed', draft: 'Draft' };

/** The Ad studio: Jua's own ads made from still pictures, a voice, music and the Jua end card. */
export default async function AdsPage() {
  await assertAdminPage('content');
  const { data: ads, error } = await createAdminClient().from('ads').select('id, title, status, output, scenes, updated_at').order('updated_at', { ascending: false }).limit(60);
  return (
    <div>
      <PageHeader
        title="Ad studio"
        description="Make ads from pictures: each scene's picture moves gently, the voice says your words with captions in time, and the ad ends on the Jua card. Every ad comes out tall (TikTok, Reels, WhatsApp Status) and wide (YouTube)."
        action={<NewAdButton />}
      />
      {error ? (
        <p className="rounded-2xl bg-amber/10 px-4 py-3 text-sm text-ink">Run migration 0043_ad_studio.sql in the Supabase SQL editor to turn on the Ad studio.</p>
      ) : (ads ?? []).length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(ads ?? []).map((a) => {
            const out = (a.output ?? {}) as { poster?: string };
            return (
              <Link key={a.id} href={`/admin/ads/${a.id}`} className="group overflow-hidden rounded-2xl border border-border bg-white hover:border-gold">
                <div className="relative aspect-[9/12] bg-gradient-to-br from-ink to-amber">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {out.poster && <img src={out.poster} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{a.title}</p>
                    <p className="text-xs text-ink/50">{((a.scenes ?? []) as unknown[]).length} scenes</p>
                  </div>
                  <Badge tone={TONE[a.status] ?? 'neutral'}>{LABEL[a.status] ?? a.status}</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No ads yet" text="Press New ad to make the first one." />
      )}
    </div>
  );
}
