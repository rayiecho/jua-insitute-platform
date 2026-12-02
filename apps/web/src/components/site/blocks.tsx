import Link from 'next/link';
import type { ReactNode } from 'react';
import { Reveal } from '@/components/layout/Reveal';

/** Primary / secondary button links used across the public site. */
export function ButtonLink({
  href,
  children,
  tone = 'gold',
  className = '',
}: {
  href: string;
  children: ReactNode;
  tone?: 'gold' | 'outline-light' | 'outline' | 'dark';
  className?: string;
}) {
  const tones = {
    gold: 'bg-gold text-ink hover:bg-amber hover:text-white',
    dark: 'bg-ink text-white hover:bg-ink/90',
    outline: 'border border-ink/20 text-ink hover:border-ink/40 hover:bg-card',
    'outline-light': 'border border-white/35 text-white hover:bg-white/10',
  };
  return (
    <Link href={href} className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold ${tones[tone]} ${className}`}>
      {children}
    </Link>
  );
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${light ? 'text-gold' : 'text-tan'}`}>{children}</p>;
}

/** The dark band at the top of every inner page, with the brand's rays. */
export function PageHero({ eyebrow, title, intro, children }: { eyebrow: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <Rays className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] opacity-[0.16]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20 lg:px-8">
        <Eyebrow light>{eyebrow}</Eyebrow>
        <h1 className="mt-4 max-w-3xl font-serif text-4xl font-semibold leading-[1.08] sm:text-5xl">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/75">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

export function SectionTitle({ eyebrow, title, intro, center = false }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; center?: boolean }) {
  return (
    <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">{title}</h2>
      {intro && <p className="mt-4 text-lg leading-relaxed text-ink/70">{intro}</p>}
    </Reveal>
  );
}

/** Closing call to action used at the bottom of most pages. */
export function CtaBand({ title, text, actions }: { title: ReactNode; text?: ReactNode; actions: ReactNode }) {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gold px-6 py-14 text-center sm:px-12">
          <Rays className="pointer-events-none absolute -left-20 -top-28 h-80 w-80 opacity-25" color="#ffffff" />
          <Rays className="pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 opacity-20" color="#C97A2B" />
          <h2 className="relative mx-auto max-w-3xl font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">{title}</h2>
          {text && <p className="relative mx-auto mt-4 max-w-2xl text-lg text-ink/80">{text}</p>}
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
        </div>
      </Reveal>
    </section>
  );
}

/** Rounded sun rays from the logo, used as a quiet decorative motif. */
export function Rays({ className = '', color = '#E8A93C' }: { className?: string; color?: string }) {
  const r = (n: number) => Math.round(n * 100) / 100;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i * 22.5 * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={r(100 + 46 * Math.cos(a))}
            y1={r(100 + 46 * Math.sin(a))}
            x2={r(100 + 92 * Math.cos(a))}
            y2={r(100 + 92 * Math.sin(a))}
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx="100" cy="100" r="32" fill={color} />
    </svg>
  );
}

/** Simple line icons in the brand style. */
export function Icon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<string, ReactNode> = {
    laptop: (
      <>
        <rect x="4" y="5" width="16" height="11" rx="1.5" {...p} />
        <path d="M2 19h20" {...p} />
      </>
    ),
    signal: <path d="M4 18v-2M9 18v-5M14 18V9M19 18V5M3 4l18 16" {...p} />,
    road: <path d="M8 3 5 21M16 3l3 18M12 4v3M12 11v3M12 18v2" {...p} />,
    walk: (
      <>
        <circle cx="13" cy="4" r="2" {...p} />
        <path d="m9 21 3-7 3 3v4M7 12l3-4 4 1 3 4M12 14l-2-3" {...p} />
      </>
    ),
    login: <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" {...p} />,
    tutor: (
      <>
        <path d="M12 3a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4Z" {...p} />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" {...p} />
      </>
    ),
    grow: <path d="M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7Zm0 0c0-4 3-7 7-7 0 4-3 7-7 7Z" {...p} />,
    phone: (
      <>
        <rect x="7" y="2" width="10" height="20" rx="2" {...p} />
        <path d="M11 18h2" {...p} />
      </>
    ),
    compass: (
      <>
        <circle cx="12" cy="12" r="9" {...p} />
        <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" {...p} />
      </>
    ),
    handshake: <path d="m11 17 2 2a1 1 0 1 0 3-3M14 14l2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4M21 3l1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8" {...p} />,
    heart: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" {...p} />,
    users: (
      <>
        <circle cx="9" cy="8" r="3.5" {...p} />
        <path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a6 6 0 0 0-4-5.6" {...p} />
      </>
    ),
    building: <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 11h.01M15 11h.01" {...p} />,
    pin: (
      <>
        <path d="M12 21s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12Z" {...p} />
        <circle cx="12" cy="9" r="2.5" {...p} />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" {...p} />
        <path d="m3 7 9 6 9-6" {...p} />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" {...p} />
        <path d="M12 7v5l3 2" {...p} />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" {...p} />,
    play: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" {...p} />
        <path d="m10 9 5 3-5 3z" {...p} />
      </>
    ),
    grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" {...p} />,
    globe: (
      <>
        <circle cx="12" cy="12" r="9" {...p} />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" {...p} />
      </>
    ),
    check: <path d="m5 12 5 5L20 7" {...p} />,
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {paths[name]}
    </svg>
  );
}
