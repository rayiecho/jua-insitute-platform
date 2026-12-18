import Link from 'next/link';
import { MarketingKit } from '@/components/admin/MarketingKit';
import { Badge, PageHeader, Panel } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { CopyButton } from '@/components/team/TeamTools';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { applicationsByCode, leadLink, leadPage, marketingLeads, teamKit } from '@/lib/team';

export const dynamic = 'force-dynamic';

const waNumber = (phone: string | null) => (phone ?? '').replace(/\D/g, '');

/** Marketing leads and their links (who brought which applicants), and the team page's posters and videos. */
export default async function MarketingPage() {
  await assertAdminPage(['communications', 'admissions']);
  const admin = createAdminClient();
  const [leads, counts, kit, { data: ads }] = await Promise.all([
    marketingLeads(admin),
    applicationsByCode(admin),
    teamKit(admin),
    admin.from('ads').select('id, title, output').eq('status', 'ready').order('updated_at', { ascending: false }).limit(60),
  ]);
  const zero = { sent: 0, aid: 0, self: 0, admitted: 0 };
  const known = new Set(leads.map((l) => l.code));
  const other = [...counts.entries()].filter(([code]) => !known.has(code)).sort((a, b) => b[1].sent - a[1].sent);
  const shared = new Set(kit.map((k) => k.ad_id).filter(Boolean));

  return (
    <div className="w-full max-w-6xl space-y-6">
      <PageHeader
        title="Marketing team"
        description={
          <>
            Each lead gets a link and QR code to the application form, and their own team page with the posters and videos. Applications that come through them show their name in{' '}
            <Link href="/admin/programme?show=all" className="text-tan underline">
              Programme applications
            </Link>
            .
          </>
        }
        action={
          <a href="/team" target="_blank" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
            Open the team page ↗
          </a>
        }
      />

      <Panel title={`Leads (${leads.length})`}>
        {leads.length ? (
          <ul className="divide-y divide-border">
            {leads.map((l) => {
              const c = counts.get(l.code) ?? zero;
              const page = leadPage(l.code);
              const hello = `Hello ${l.name.split(/\s+/)[0]}, welcome to the Jua team! This is your team page, with your own link, your QR code, and the posters and videos to share. Everyone who applies through your link is counted for you:\n${page}`;
              return (
                <li key={l.id} className="grid gap-3 py-4 lg:grid-cols-[1fr_auto]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                      {l.name}
                      <span className="rounded-full bg-gold/20 px-2.5 py-0.5 font-mono text-xs">{l.code}</span>
                      {!l.active && <Badge tone="neutral">paused</Badge>}
                    </p>
                    <p className="text-sm text-ink/60">{[l.phone, l.email].filter(Boolean).join(' · ') || 'No contact saved'}</p>
                    <p className="mt-1 break-all text-sm text-ink/70">{leadLink(l.code)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <CopyButton text={page} label="Copy their team page" />
                      {waNumber(l.phone) && (
                        <a href={`https://wa.me/${waNumber(l.phone)}?text=${encodeURIComponent(hello)}`} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white">
                          Send it on WhatsApp
                        </a>
                      )}
                      <a href={page} target="_blank" className="inline-flex items-center rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
                        Open ↗
                      </a>
                      <ActionButton url="/api/admin/marketing" action="lead_active" extra={{ id: l.id, active: !l.active }} label={l.active ? 'Pause' : 'Resume'} />
                    </div>
                  </div>
                  <Link href={`/admin/programme?show=all&lead=${encodeURIComponent(l.code)}`} className="grid grid-cols-3 gap-2 self-start rounded-2xl bg-card p-3 text-center hover:ring-1 hover:ring-gold">
                    {[
                      ['sent', c.sent],
                      ['scholarship', c.aid],
                      ['paying', c.self],
                    ].map(([k, v]) => (
                      <span key={k} className="px-2">
                        <b className="block text-2xl text-ink">{v}</b>
                        <span className="text-xs text-ink/55">{k}</span>
                      </span>
                    ))}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink/60">No leads yet. Add the first one below.</p>
        )}
        <div className="mt-5 rounded-2xl bg-card p-4">
          <p className="mb-3 font-semibold text-ink">Add a lead</p>
          <ActionForm url="/api/admin/marketing" action="lead_add" submit="Add and make their link" className="grid gap-3 sm:grid-cols-3">
            <input name="name" required placeholder="Full name" className={field} />
            <input name="phone" placeholder="WhatsApp number, e.g. +254 712 345 678" className={field} />
            <input name="email" type="email" placeholder="Email (optional)" className={field} />
          </ActionForm>
          <p className="mt-2 text-xs text-ink/55">Their code is made from their first name, e.g. AMINA-7K3Q. Leads are the same list as Access &amp; scholarships → Referrals.</p>
        </div>
        {other.length > 0 && (
          <p className="mt-4 text-sm text-ink/60">
            Other codes typed on applications:{' '}
            {other.map(([code, c], i) => (
              <span key={code}>
                {i > 0 && ' · '}
                <Link href={`/admin/programme?show=all&lead=${encodeURIComponent(code)}`} className="font-mono text-tan">
                  {code}
                </Link>{' '}
                ({c.sent})
              </span>
            ))}
          </p>
        )}
      </Panel>

      <Panel title={`Posters and videos on the team page (${kit.length})`}>
        <p className="mb-4 text-sm text-ink/65">
          Everything here shows on{' '}
          <a href="/team" target="_blank" className="text-tan underline">
            juainstitute.tech/team
          </a>{' '}
          and on every lead&apos;s page, with no sign-in. Leads can download each file, copy the message with their own link, and save a poster with their own QR code printed on it.
        </p>
        <MarketingKit items={kit} ads={(ads ?? []).filter((a) => !shared.has(a.id) && (a.output as { vertical?: string } | null)?.vertical).map((a) => ({ id: a.id, title: a.title }))} />
      </Panel>
    </div>
  );
}
