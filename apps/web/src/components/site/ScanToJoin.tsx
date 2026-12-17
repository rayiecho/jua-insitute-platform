import { SectionTitle } from '@/components/site/blocks';
import { QrLinks } from '@/components/site/QrCode';
import { juaLinks } from '@/content/programme';
import { programmeSettings } from '@/lib/programme';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * "Scan with your phone": QR codes (and buttons) to apply and to join Jua's groups and channels, from the
 * links set in Admin → Programme → Links & settings. For the public pages (home, About…).
 */
export async function ScanToJoin({ tone = 'white' }: { tone?: 'white' | 'card' }) {
  const links = juaLinks(await programmeSettings(createAdminClient()));
  if (!links.length) return null;
  return (
    <section id="scan" className={`scroll-mt-16 border-t border-border ${tone === 'card' ? 'bg-card' : 'bg-white'}`}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionTitle eyebrow="Scan with your phone" title="Apply, share, and stay connected" />
        <p className="mt-3 max-w-3xl text-lg text-ink/70">Point a phone camera at a code to open it, or tap the button. Share the first one with someone who should apply.</p>
        <div className="mt-8">
          <QrLinks links={links} />
        </div>
      </div>
    </section>
  );
}
