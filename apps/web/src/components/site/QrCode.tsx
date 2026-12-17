import qrcode from 'qrcode-generator';

/**
 * A QR code for a link, drawn as one crisp SVG path (prints and scans well at any size, no image file).
 * Error correction "M" (about 15% of the code can be covered or smudged and it still scans).
 */
export function QrCode({ value, size = 168, title }: { value: string; size?: number; title?: string }) {
  const q = qrcode(0, 'M');
  q.addData(value);
  q.make();
  const n = q.getModuleCount();
  const quiet = 2;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
  const box = n + quiet * 2;
  return (
    <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} role="img" aria-label={title ?? `QR code for ${value}`} shapeRendering="crispEdges" className="rounded-xl bg-white">
      <rect width={box} height={box} fill="#fff" />
      <path d={d} fill="#17140F" />
    </svg>
  );
}

export type QrLink = { key: string; title: string; note: string; url: string; action: string; tone: 'gold' | 'whatsapp' | 'linkedin' | 'ink' };
const TONE: Record<QrLink['tone'], string> = {
  gold: 'bg-gold text-ink',
  whatsapp: 'bg-[#25D366] text-white',
  linkedin: 'bg-[#0A66C2] text-white',
  ink: 'bg-ink text-white',
};

/** Cards of links, each with a QR code to scan (on a computer or a poster) and a button to tap (on a phone). */
export function QrLinks({ links, compact = false }: { links: QrLink[]; compact?: boolean }) {
  if (!links.length) return null;
  return (
    <div className={`grid gap-4 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'}`}>
      {links.map((l) => (
        <div key={l.key} className="flex flex-col items-center rounded-3xl border border-border bg-white p-5 text-center">
          <QrCode value={l.url} size={compact ? 132 : 148} title={`QR code: ${l.title}`} />
          <p className="mt-3 font-semibold text-ink">{l.title}</p>
          <p className="mt-1 flex-1 text-sm text-ink/60">{l.note}</p>
          <a href={l.url} target={l.key === 'apply' ? undefined : '_blank'} rel="noreferrer" className={`mt-3 inline-flex rounded-full px-4 py-2 text-sm font-semibold ${TONE[l.tone]}`}>
            {l.action}
          </a>
        </div>
      ))}
    </div>
  );
}
