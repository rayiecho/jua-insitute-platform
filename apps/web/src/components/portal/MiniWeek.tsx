import Link from 'next/link';

type Hours = { weekday: number; start_min: number; end_min: number };
type Item = { id: string; starts_at: string; status: string; title: string };
const EAT = 3 * 3600_000;
const hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}`;

/** A small week card, Kenya time: each day shows its open hours and its sessions (gold approved, dashed waiting). */
export function MiniWeek({ week, hours, daysOff, items, base }: { week: number; hours: Hours[]; daysOff: string[]; items: Item[]; base: string }) {
  const local = new Date(new Date().getTime() + EAT);
  const today = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const start = today + week * 7 * 86400_000;
  const days = Array.from({ length: 7 }, (_, i) => new Date(start + i * 86400_000));
  const nav = 'flex h-7 w-7 items-center justify-center rounded-full border border-border text-sm text-ink hover:border-gold';
  return (
    <section className="rounded-3xl border border-border bg-white p-5">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-serif text-lg font-semibold text-ink">
          {days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })} – {days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
        </h2>
        {week > 0 ? (
          <Link href={`${base}?week=${week - 1}`} className={nav} scroll={false} aria-label="Earlier week">
            ‹
          </Link>
        ) : (
          <span className={`${nav} opacity-30`}>‹</span>
        )}
        {week < 3 ? (
          <Link href={`${base}?week=${week + 1}`} className={nav} scroll={false} aria-label="Later week">
            ›
          </Link>
        ) : (
          <span className={`${nav} opacity-30`}>›</span>
        )}
      </div>
      <ul className="mt-3 space-y-0.5">
        {days.map((d) => {
          const iso = d.toISOString().slice(0, 10);
          const off = daysOff.includes(iso);
          const open = off ? [] : hours.filter((h) => h.weekday === d.getUTCDay());
          const mine = items.filter((b) => new Date(new Date(b.starts_at).getTime() + EAT).toISOString().slice(0, 10) === iso);
          const isToday = d.getTime() === today;
          return (
            <li key={iso} className={`flex items-center gap-3 rounded-xl px-2.5 py-1 ${isToday ? 'bg-gold/15' : ''}`}>
              <span className="w-10 shrink-0 text-center leading-tight">
                <span className="block text-[0.65rem] font-semibold uppercase text-ink/50">{d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}</span>
                <b className="font-serif text-base text-ink">{d.getUTCDate()}</b>
              </span>
              <span className="min-w-0 flex-1 text-xs">
                {off ? (
                  <span className="font-semibold text-ink/45">Day off</span>
                ) : open.length ? (
                  <span className="text-ink/60">{open.map((h) => `${hh(h.start_min)}–${hh(h.end_min)}`).join(', ')}</span>
                ) : (
                  <span className="text-ink/30">No hours</span>
                )}
              </span>
              <span className="flex shrink-0 flex-wrap justify-end gap-1">
                {mine.map((b) => (
                  <span
                    key={b.id}
                    title={`${new Date(b.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })} · ${b.title}`}
                    className={`rounded-md px-1.5 py-0.5 text-[0.65rem] font-semibold ${b.status === 'approved' ? 'bg-gold text-ink' : 'border border-dashed border-amber text-amber'}`}
                  >
                    {new Date(b.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[0.7rem] text-ink/50">Kenya time. Gold: approved. Dashed: waiting for your answer.</p>
    </section>
  );
}
