import { SiteHeader } from '@/components/layout/SiteHeader';
import { Rays } from '@/components/site/blocks';
import { QrCode, QrLinks } from '@/components/site/QrCode';
import { CopyButton, PosterWithQr, SaveQr, WhatsAppShare } from '@/components/team/TeamTools';
import { COHORT, juaLinks } from '@/content/programme';
import { downloadUrl } from '@/lib/fileLinks';
import { programmeSettings, SITE_URL } from '@/lib/programme';
import { createAdminClient } from '@/lib/supabase/admin';
import { applicationsByCode, captionWith, leadLink, teamKit, type Lead } from '@/lib/team';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'jua';

const TIPS: [string, string][] = [
  ['Post the tall video on your WhatsApp status', 'Add the message under it. Statuses disappear after a day, so post again every few days with a different video or poster.'],
  ['Put a poster where people wait', 'Print the poster with your QR code for a church, chama, market, salon, school or cyber café notice board. Anyone who scans it is counted for you.'],
  ['Help people apply', 'The form is one page. Sit with someone who has never applied for anything online: they can write the essay or record a voice note instead.'],
  ['Say it straight', 'Scholarships are applied for, never promised: places are limited and every application is reviewed. Do not collect money for Jua. People who pay for themselves pay only through the payment link Jua emails them.'],
];

/**
 * The team room: what Jua's marketing team shares. Open to anyone with the link (no sign-in).
 * With a lead, everything carries their own link, so the applications they bring are counted for them.
 */
export async function TeamRoom({ lead }: { lead: Lead | null }) {
  const admin = createAdminClient();
  const [kit, cfg, counts] = await Promise.all([teamKit(admin), programmeSettings(admin), lead ? applicationsByCode(admin) : null]);
  const link = lead ? leadLink(lead.code) : `${SITE_URL}/apply`;
  const mine = lead ? (counts?.get(lead.code) ?? { sent: 0, aid: 0, self: 0, admitted: 0 }) : null;
  const first = lead?.name.split(/\s+/)[0];
  const invite = captionWith('', link);
  const others = juaLinks(cfg).filter((l) => l.key !== 'apply');

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-ink text-white">
          <Rays className="pointer-events-none absolute -right-28 -top-28 h-[460px] w-[460px] opacity-[0.16]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pt-20 lg:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Jua team room · {COHORT.name}</p>
            <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold leading-tight sm:text-5xl">{first ? `Karibu, ${first}.` : 'Bring people to Jua.'}</h1>
            <p className="mt-4 max-w-2xl text-lg text-white/75">
              {lead
                ? 'Your own link and QR code, and the posters and videos to share. Everyone who applies through your link or your QR code is counted for you.'
                : 'The posters and videos to share, with the link to apply. Leads: open your own page from the link Jua sent you, so the applications you bring are counted for you.'}
            </p>
            {lead && !lead.active && <p className="mt-5 max-w-2xl rounded-2xl bg-amber/20 px-4 py-3 text-sm text-white ring-1 ring-amber/40">Your link is paused for now. It still opens the form, and applications through it are still counted. Talk to the Jua team about it.</p>}
          </div>
        </section>

        <section className="border-b border-border bg-card">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[auto_1fr] lg:px-8">
            <div className="flex flex-col items-center gap-3">
              <QrCode value={link} size={196} title={lead ? `QR code: ${first}'s link to apply` : 'QR code: apply to Jua'} />
              <SaveQr value={link} caption={`Scan to apply · Jua ${COHORT.name}`} file={`jua-apply-qr${lead ? `-${lead.code.toLowerCase()}` : ''}.png`} />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-2xl font-semibold text-ink">{lead ? 'Your link' : 'The link to apply'}</h2>
              <p className="mt-3 break-all rounded-2xl bg-white px-4 py-3 font-mono text-[15px] text-ink ring-1 ring-border">{link}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={link} label="Copy the link" />
                <WhatsAppShare text={invite} />
              </div>
              {lead && (
                <p className="mt-3 text-sm text-ink/65">
                  If someone types the form&apos;s address themselves, ask them to put your code <b className="font-mono text-ink">{lead.code}</b> in the &ldquo;Referral code&rdquo; box at the end.
                </p>
              )}
              {mine && (
                <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                  {[
                    ['Applications through you', mine.sent],
                    ['Applying for a scholarship', mine.aid],
                    ['Paying for themselves', mine.self],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-2xl bg-white px-3 py-3 ring-1 ring-border sm:px-4">
                      <p className="text-3xl font-semibold text-ink">{v}</p>
                      <p className="text-xs leading-snug text-ink/60 sm:text-sm">{l}</p>
                    </div>
                  ))}
                </div>
              )}
              {mine && <p className="mt-2 text-xs text-ink/50">Applications that were sent, counted as they arrive. Names stay private.</p>}
            </div>
          </div>
        </section>

        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl font-semibold text-ink">Posters and videos</h2>
            <p className="mt-2 max-w-2xl text-ink/65">Download them and share them anywhere. Each one comes with a message to post with it{lead ? ', already carrying your link' : ''}.</p>
            {kit.length ? (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {kit.map((k) => {
                  const message = captionWith(k.caption, link);
                  const video = k.files.find((f) => f.kind === 'video');
                  const picture = k.files.find((f) => f.kind === 'image');
                  return (
                    <article key={k.id} className="flex flex-col overflow-hidden rounded-3xl border border-border bg-white">
                      <div className="flex aspect-[4/5] items-center justify-center bg-ink">
                        {video ? (
                          <video src={video.url} poster={k.preview ?? undefined} controls preload="none" playsInline className="h-full w-full object-contain" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={k.preview ?? picture?.url} alt={k.title} loading="lazy" className="h-full w-full object-contain" />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="font-semibold text-ink">{k.title}</h3>
                        <p className="mt-2 line-clamp-6 whitespace-pre-line rounded-2xl bg-card px-3 py-2 text-sm text-ink/80">{message}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <CopyButton text={message} label="Copy the message" />
                          <WhatsAppShare text={message} />
                        </div>
                        <div className="mt-auto flex flex-wrap gap-2 pt-4">
                          {k.files.map((f) => (
                            <a key={f.url} href={downloadUrl(f.url, `${slug(k.title)}-${slug(f.label).slice(0, 20)}.${f.url.split('.').pop()}`)} className="inline-flex rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                              ⬇ {f.label}
                            </a>
                          ))}
                          {picture && <PosterWithQr src={picture.url} link={link} file={`${slug(k.title)}-with-qr${lead ? `-${lead.code.toLowerCase()}` : ''}.jpg`} />}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-8 rounded-2xl bg-card px-5 py-6 text-ink/70">The first posters and videos are on their way. Until then, share your link and QR code above.</p>
            )}
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl font-semibold text-ink">Sharing that works</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {TIPS.map(([t, d]) => (
                <div key={t} className="rounded-3xl bg-white p-5 ring-1 ring-border">
                  <p className="font-semibold text-ink">{t}</p>
                  <p className="mt-1 text-sm text-ink/70">{d}</p>
                </div>
              ))}
            </div>
            {others.length > 0 && (
              <>
                <h3 className="mt-12 font-serif text-2xl font-semibold text-ink">Jua&apos;s groups and channels</h3>
                <p className="mt-2 text-ink/65">Join them yourself, and point applicants to the Application Group after they apply.</p>
                <div className="mt-6">
                  <QrLinks links={others} />
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
