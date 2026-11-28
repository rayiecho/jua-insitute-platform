import Link from 'next/link';

// Shared admin building blocks, in the Jua brand. Purely presentational: each
// page keeps its own data fetching and logic.

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border bg-white p-6 shadow-[0_1px_2px_rgba(23,20,15,0.04)] ${className}`}>{children}</div>;
}

/** A section card with a title row and optional link/action on the right. */
export function Panel({ title, action, children, className = '' }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(23,20,15,0.04)] ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-serif text-base font-semibold text-ink">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  href,
  tone = 'default',
}: {
  label: string;
  value: React.ReactNode;
  sublabel?: React.ReactNode;
  href?: string;
  tone?: 'default' | 'dark';
}) {
  const body = (
    <>
      <p className={`text-xs font-semibold uppercase tracking-[0.12em] ${tone === 'dark' ? 'text-gold' : 'text-ink/50'}`}>{label}</p>
      <p className={`mt-2 font-serif text-[2rem] font-semibold leading-none ${tone === 'dark' ? 'text-white' : 'text-ink'}`}>{value}</p>
      {sublabel && <p className={`mt-2 text-sm ${tone === 'dark' ? 'text-white/60' : 'text-ink/55'}`}>{sublabel}</p>}
    </>
  );
  const cls = `block rounded-2xl border p-5 transition-colors ${tone === 'dark' ? 'border-ink bg-ink' : 'border-border bg-white hover:border-gold'}`;
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

const BADGE_TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-gold/15 text-[#8a4f12] ring-gold/40',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  neutral: 'bg-ink/[0.05] text-ink/70 ring-ink/10',
  dark: 'bg-ink text-gold ring-ink',
} as const;

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof BADGE_TONES; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${BADGE_TONES[tone]}`}>{children}</span>;
}

/** Table wrapper: rounded, scrolls sideways on small screens, readable header and row hover. */
export function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(23,20,15,0.04)]">
      <table className="w-full text-sm [&_tbody_tr:hover]:bg-[#fbf7f0] [&_tbody_tr]:transition-colors [&_td]:align-middle [&_th]:whitespace-nowrap [&_th]:bg-[#faf5eb] [&_th]:py-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ink/55">
        {children}
      </table>
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-ink/60">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center">
      <p className="font-serif text-lg font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 text-sm text-ink/55">{text}</p>}
    </div>
  );
}

/**
 * Small daily bar chart (one series): inline SVG, a value label on the latest
 * bar only, every bar has a hover tooltip. Bars are anchored to the baseline
 * with rounded tops, 2px gaps between them.
 */
export function MiniBars({ data, label, color = '#C97A2B' }: { data: { day: string; value: number }[]; label: string; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / data.length;
  const last = data[data.length - 1];
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <figure>
      <div className="relative h-32">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label={label}>
          <line x1="0" y1="100" x2="100" y2="100" stroke="#eadcc3" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
          {data.map((d, i) => {
            const h = (d.value / max) * 92;
            return (
              <g key={d.day}>
                <rect x={i * w + 0.6} y={100 - Math.max(h, d.value ? 2 : 0)} width={w - 1.2} height={Math.max(h, d.value ? 2 : 0)} rx="1.2" fill={color} opacity={i === data.length - 1 ? 1 : 0.55}>
                  <title>{`${fmt(d.day)}: ${d.value} ${label}`}</title>
                </rect>
                <rect x={i * w} y="0" width={w} height="100" fill="transparent">
                  <title>{`${fmt(d.day)}: ${d.value} ${label}`}</title>
                </rect>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink/45">
        <span>{fmt(data[0]?.day ?? '')}</span>
        <span>
          Today: <b className="text-ink">{last?.value ?? 0}</b>
        </span>
      </figcaption>
    </figure>
  );
}
