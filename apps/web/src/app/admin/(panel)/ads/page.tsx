import Link from 'next/link';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { Badge, EmptyState, PageHeader } from '@/components/admin/ui';
import { downloadUrl } from '@/lib/fileLinks';
import { NewAdButton } from '@/components/admin/AdEditor';

export const dynamic = 'force-dynamic';

const TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral'> = { ready: 'green', queued: 'amber', rendering: 'amber', failed: 'red', draft: 'neutral' };
const GROUPS: [string, string[]][] = [
  ['Ready to post', ['ready']],
  ['Being made', ['queued', 'rendering']],
  ['Drafts', ['draft', 'failed']],
];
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
        <div className="space-y-10">
          {GROUPS.map(([title, statuses]) => {
            const list = (ads ?? []).filter((a) => statuses.includes(a.status));
            if (!list.length) return null;
            return (
              <section key={title}>
                <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-ink/50">
                  {title} ({list.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {list.map((a) => {
                    const out = (a.output ?? {}) as { poster?: string; vertical?: string; wide?: string };
                    const name = String(a.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'jua-ad';
                    const dl = (url: string | undefined, kind: string) => (url ? downloadUrl(url, `${name}-${kind}.mp4`) : null);
                    return (
                      <div key={a.id} className="flex overflow-hidden rounded-2xl border border-border bg-white hover:border-gold">
                        <Link href={`/admin/ads/${a.id}`} className="relative aspect-[9/16] w-28 shrink-0 bg-gradient-to-br from-ink to-amber">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {out.poster && <img src={out.poster} alt="" className="h-full w-full object-cover" />}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col p-3">
                          <Link href={`/admin/ads/${a.id}`} className="line-clamp-2 font-semibold text-ink hover:text-tan">
                            {a.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-ink/50">
                            {((a.scenes ?? []) as unknown[]).length} scenes · {new Date(a.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })}
                          </p>
                          <div className="mt-2">
                            <Badge tone={TONE[a.status] ?? 'neutral'}>{LABEL[a.status] ?? a.status}</Badge>
                          </div>
                          {a.status === 'ready' && (
                            <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                              {dl(out.vertical, 'tall') && (
                                <a href={dl(out.vertical, 'tall')!} className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">
                                  ⬇ Tall
                                </a>
                              )}
                              {dl(out.wide, 'wide') && (
                                <a href={dl(out.wide, 'wide')!} className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-ink hover:border-gold">
                                  ⬇ Wide
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No ads yet" text="Press New ad to make the first one." />
      )}
    </div>
  );
}
