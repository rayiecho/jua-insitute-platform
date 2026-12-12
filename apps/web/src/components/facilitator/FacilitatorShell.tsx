'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { SignOutButton } from '@/components/dashboard/SignOutButton';

const NAV = [
  { href: '/facilitator', label: 'Today', icon: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h3v3H8z' },
  { href: '/facilitator/learners', label: 'My learners', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 12a2.5 2.5 0 1 0 0-5M2 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 6 2 6 6', also: ['/facilitator/learner'] },
  { href: '/facilitator/office-hours', label: 'Office hours', icon: 'M7 3v4M17 3v4M4 8h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1zM12 12v3l2 1', also: ['/facilitator/meet'] },
  { href: '/facilitator/classes', label: 'Classes & notes', icon: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4', also: ['/facilitator/class-notes'] },
  { href: '/facilitator/essays', label: 'Marking', icon: 'M9 12l2 2 4-4M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' },
  { href: '/facilitator/messages', label: 'Messages', icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  { href: '/facilitator/profile', label: 'My profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6' },
];
const on = (path: string, n: (typeof NAV)[number]) => (n.href === '/facilitator' ? path === n.href : [n.href, ...(n.also ?? [])].some((h) => path === h || path.startsWith(`${h}/`)));

/** The facilitator dashboard frame: a sidebar on large screens, a scrolling tab row on phones. */
export function FacilitatorShell({ name, role, programmes, counts, children }: { name: string; role: string; programmes: string[]; counts: Record<string, number>; children: React.ReactNode }) {
  const path = usePathname();
  const badge = (href: string) => (counts[href] ? <span className="ml-auto min-w-6 rounded-full bg-gold px-1.5 py-0.5 text-center text-[0.7rem] font-bold text-ink">{counts[href]}</span> : null);
  return (
    <div className="min-h-screen bg-[#f6f2ea] lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-ink px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/facilitator" className="px-2">
          <Logo light />
        </Link>
        <p className="mt-3 px-2">
          <span className="rounded-full border border-gold/40 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold">{role}</span>
        </p>
        <nav className="mt-8 flex flex-1 flex-col gap-0.5">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${on(path, n) ? 'bg-gold text-ink' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={n.icon} />
              </svg>
              {n.label}
              {badge(n.href)}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 px-2 pt-4">
          <p className="truncate text-sm font-semibold text-white">{name}</p>
          <p className="mb-3 text-xs text-white/50">{programmes.length ? programmes.join(' · ') : 'No programmes assigned yet'}</p>
          <SignOutButton />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 bg-ink lg:hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <Logo light />
            <span className="ml-auto truncate text-sm text-white/70">{name}</span>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ${on(path, n) ? 'bg-gold text-ink' : 'bg-white/10 text-white/80'}`}>
                {n.label}
                {counts[n.href] ? <span className="rounded-full bg-ink/80 px-1.5 text-[0.7rem] text-gold">{counts[n.href]}</span> : null}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
