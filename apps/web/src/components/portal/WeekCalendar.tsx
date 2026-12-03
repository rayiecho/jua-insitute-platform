import Link from 'next/link';

type Hours = { weekday: number; start_min: number; end_min: number };
type Item = { id: string; starts_at: string; duration_minutes: number; status: string; title: string; sub: string };
const EAT = 3 * 3600_000;
const ROW = 44; // pixels per hour

/** A week at a glance, Kenya time: open hours shaded, sessions as blocks, days off greyed out. */
export function WeekCalendar({ week, hours, daysOff, items }: { week: number; hours: Hours[]; daysOff: string[]; items: Item[] }) {
  const local = new Date(new Date().getTime() + EAT);
  const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + week * 7 * 86400_000;
  const days = Array.from({ length: 7 }, (_, i) => new Date(start + i * 86400_000));
  const mins = [...hours.flatMap((h) => [h.start_min, h.end_min]), ...items.map((b) => ((new Date(b.starts_at).getTime() + EAT) % 86400_000) / 60_000)];
  const from = Math.max(0, Math.floor(Math.min(8 * 60, ...mins) / 60));
  const to = Math.min(24, Math.ceil(Math.max(18 * 60, ...mins.map((m) => m + 30)) / 60));
  const top = (m: number) => ((m - from * 60) / 60) * ROW;
  const nav = 'rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-ink hover:border-gold';
  return (
    <section className="rounded-3xl border border-border bg-white p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 font-serif text-xl font-semibold text-ink">My calendar</h2>
        {week > 0 && (
          <Link href={`/facilitator?week=${week - 1}`} className={nav} scroll={false}>
            ← Earlier
          </Link>
        )}
        {week < 3 && (
          <Link href={`/facilitator?week=${week + 1}`} className={nav} scroll={false}>
            Later →
          </Link>
        )}
      </div>
      <p className="mt-1 text-xs text-ink/55">Shaded: your open hours. Gold: approved. Dashed: waiting for your answer.</p>
      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[760px] grid-cols-[3.5rem_repeat(7,1fr)]">
          <div />
          {days.map((d) => (
            <div key={d.getTime()} className="border-b border-border pb-2 text-center text-xs text-ink/60">
              {d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}
              <b className="block font-serif text-lg text-ink">{d.getUTCDate()}</b>
            </div>
          ))}
          <div className="relative" style={{ height: (to - from) * ROW }}>
            {Array.from({ length: to - from }, (_, i) => (
              <span key={i} className="absolute right-2 -translate-y-1/2 text-[0.7rem] text-ink/45" style={{ top: i * ROW }}>
                {i ? `${String(from + i).padStart(2, '0')}:00` : ''}
              </span>
            ))}
          </div>
          {days.map((d) => {
            const iso = d.toISOString().slice(0, 10);
            const off = daysOff.includes(iso);
            return (
              <div key={iso} className={`relative border-l border-border ${off ? 'bg-ink/[0.06]' : ''}`} style={{ height: (to - from) * ROW, backgroundImage: `repeating-linear-gradient(to bottom, #eadcc3 0 1px, transparent 1px ${ROW}px)` }}>
                {off && <span className="absolute inset-x-0 top-2 text-center text-xs font-semibold text-ink/50">Day off</span>}
                {!off &&
                  hours
                    .filter((h) => h.weekday === d.getUTCDay())
                    .map((h, i) => <div key={i} className="absolute inset-x-0.5 rounded-lg bg-gold/15" style={{ top: top(h.start_min), height: ((h.end_min - h.start_min) / 60) * ROW }} />)}
                {items
                  .filter((b) => new Date(new Date(b.starts_at).getTime() + EAT).toISOString().slice(0, 10) === iso)
                  .map((b) => {
                    const m = ((new Date(b.starts_at).getTime() + EAT) % 86400_000) / 60_000;
                    return (
                      <div key={b.id} title={`${b.title}: ${b.sub}`} className={`absolute inset-x-1 overflow-hidden rounded-lg px-1.5 py-0.5 text-[0.68rem] leading-tight text-ink ${b.status === 'approved' ? 'bg-gold' : 'border border-dashed border-amber bg-white'}`} style={{ top: top(m), height: (b.duration_minutes / 60) * ROW }}>
                        <b className="block truncate">{b.title}</b>
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
