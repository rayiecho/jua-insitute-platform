'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogoMark } from '@/components/brand/Logo';
import { useLearnerSession } from '@/lib/learner';
import { ModeToggle } from '@/components/layout/ModeToggle';
import { SignOutButton } from './SignOutButton';
import { AccessBar } from '@/components/access/ScholarshipBar';

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { href: '/dashboard/courses', label: 'Course library', icon: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20' },
  { href: '/dashboard/progress', label: 'My progress', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { href: '/dashboard/assignments', label: 'Assignments & feedback', icon: 'M9 12l2 2 4-4M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' },
  { href: '/dashboard/code', label: 'Code studio', icon: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16' },
  { href: '/dashboard/bookings', label: 'Live sessions', icon: 'M7 3v4M17 3v4M4 8h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1zM9 14l2 2 4-4' },
  { href: '/dashboard/community', label: 'Community', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 12a2.5 2.5 0 1 0 0-5M2 20c0-4 3-6 6-6s6 2 6 6M16 15c3 0 5 2 5 5' },
  { href: '/dashboard/voice', label: 'Give Your Voice', icon: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6' },
  { href: '/dashboard/access', label: 'Access & scholarships', icon: 'M3 7h18v10H3zM7 12h.01M17 12h.01M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
  { href: '/dashboard/documents', label: 'Documents & certificates', icon: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6' },
  { href: '/dashboard/cv', label: 'My CV', icon: 'M4 5h16v14H4zM8 10.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0M7 16c.5-2 4.500-2 5 0M15 10h3M15 14h3' },
  { href: '/dashboard/support', label: 'Support', icon: 'M21 12a8 8 0 0 1-11.500 7.200L4 21l1.800-5.500A8 8 0 1 1 21 12z' },
];

type Note = { id: string; title: string; body: string | null; href: string | null; read_at: string | null; created_at: string };
type Me = { name: string; email: string; notifications: Note[]; facilitator: boolean; staff: boolean };

function Svg({ d, className = 'h-[18px] w-[18px]' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** The learner's home: dark sidebar, and a top bar with notifications and the profile menu. */
import { AppRuntime } from '@/components/app/AppRuntime';
import { InstallButton } from '@/components/app/InstallApp';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<'bell' | 'me' | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const path = usePathname();
  const router = useRouter();
  const { signOut } = useLearnerSession();
  const bar = useRef<HTMLDivElement>(null);
  // Lessons get a slim menu on smaller screens, so there is room to read.
  const lesson = path.startsWith('/learn/');
  const isActive = (href: string) => (href === '/dashboard' ? path === '/dashboard' : path.startsWith(href) || (lesson && href === '/dashboard/courses') || (href === '/dashboard/bookings' && /^\/dashboard\/(live|meet)/.test(path)));
  const slim = lesson ? 'md:hidden 2xl:inline-block' : '';
  const current = NAV.find((n) => isActive(n.href));

  useEffect(() => {
    let live = true;
    fetch('/api/portal')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && d && setMe(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [path]);

  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !bar.current?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  const unread = (me?.notifications ?? []).filter((n) => !n.read_at).length;
  const initials = (me?.name || me?.email || 'J')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  async function openBell() {
    setMenu(menu === 'bell' ? null : 'bell');
    if (menu !== 'bell' && unread) {
      await fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'read_notifications' }) }).catch(() => {});
      setMe((m) => m && { ...m, notifications: m.notifications.map((n) => ({ ...n, read_at: n.read_at ?? 'now' })) });
    }
  }
  const item = 'block w-full px-5 py-2.5 text-left text-sm font-medium hover:bg-card';

  return (
    <div className="flex min-h-screen">
      <AppRuntime />
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col overflow-y-auto bg-ink px-4 py-6 transition-transform duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 print:hidden ${lesson ? 'md:w-[4.75rem] 2xl:w-64' : ''} ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-2">
          <Link href="/" className="flex items-center gap-2">
            <LogoMark className="h-7 w-7" />
            <span className={`font-serif text-base font-semibold text-white ${slim}`}>Jua Institute</span>
          </Link>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 text-white/70 md:hidden">
            <Svg d="M6 6l12 12M18 6L6 18" />
          </button>
        </div>
        <span className={`ml-2 mt-2 w-fit rounded-full bg-white/10 px-2.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-gold ${slim}`}>Student Portal</span>
        <nav className="mt-7 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} title={n.label} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${isActive(n.href) ? 'bg-gold text-ink' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
              <Svg d={n.icon} />
              <span className={slim}>{n.label}</span>
            </Link>
          ))}
          {me?.facilitator && (
            <Link href="/facilitator" className="mt-2 flex items-center gap-3 rounded-xl border border-gold/40 px-3 py-2.5 text-sm font-medium text-gold">
              <Svg d="M7 3v4M17 3v4M4 8h16v12H4z" />
              <span className={slim}>Facilitator area</span>
            </Link>
          )}
        </nav>
        <div className={`mt-auto space-y-2 pt-6 ${slim}`}>
          <Link href="/" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white">
            <Svg d="M19 12H5M11 6l-6 6 6 6" />
            Main website
          </Link>
          <SignOutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-white/95 px-4 py-3 backdrop-blur sm:px-8 print:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl border border-border p-2 text-ink md:hidden">
            <Svg d="M4 7h16M4 12h16M4 17h16" className="h-5 w-5" />
          </button>
          <p className="flex-1 truncate font-serif text-lg font-semibold text-ink">{current?.label ?? 'Student portal'}</p>
          <InstallButton className="hidden sm:inline-flex" />
          {me?.staff && <ModeToggle className="hidden sm:inline-flex" />}
          <div ref={bar} className="relative flex items-center gap-2">
            <button type="button" onClick={openBell} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} aria-expanded={menu === 'bell'} className="relative rounded-full p-2 text-ink hover:bg-card">
              <Svg d="M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20a2 2 0 0 0 4 0" className="h-6 w-6" />
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[0.7rem] font-bold text-white">{unread}</span>}
            </button>
            <button type="button" onClick={() => setMenu(menu === 'me' ? null : 'me')} aria-label="Your account" aria-expanded={menu === 'me'} className="flex h-10 w-10 items-center justify-center rounded-full bg-ink font-semibold text-gold">
              {initials}
            </button>
            {menu === 'bell' && (
              <div className="absolute right-0 top-12 w-80 max-w-[88vw] overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
                <p className="border-b border-border px-5 py-3 font-semibold text-ink">Notifications</p>
                <ul className="max-h-96 divide-y divide-border overflow-y-auto">
                  {(me?.notifications ?? []).map((n) => (
                    <li key={n.id}>
                      <Link href={n.href ?? '/dashboard'} onClick={() => setMenu(null)} className="block px-5 py-3 hover:bg-card">
                        <span className="block text-sm font-semibold text-ink">{n.title}</span>
                        {n.body && <span className="block text-sm text-ink/65">{n.body}</span>}
                        <span className="text-xs text-ink/45">{new Date(n.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </Link>
                    </li>
                  ))}
                  {!me?.notifications.length && <li className="px-5 py-6 text-center text-sm text-ink/55">Nothing new.</li>}
                </ul>
              </div>
            )}
            {menu === 'me' && (
              <div className="absolute right-0 top-12 w-64 overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
                <div className="border-b border-border px-5 py-3">
                  <p className="truncate font-semibold text-ink">{me?.name || 'Add your name'}</p>
                  <p className="truncate text-sm text-ink/55">{me?.email}</p>
                </div>
                {me?.staff && (
                  <div className="border-b border-border p-3 sm:hidden">
                    <ModeToggle className="w-full" />
                  </div>
                )}
                <Link href="/dashboard/profile" onClick={() => setMenu(null)} className={`${item} text-ink`}>
                  My profile
                </Link>
                <Link href="/dashboard/support" onClick={() => setMenu(null)} className={`${item} text-ink`}>
                  Support
                </Link>
                <Link href="/dashboard/profile#withdraw" onClick={() => setMenu(null)} className={`${item} text-amber`}>
                  Withdraw from a course
                </Link>
                <button
                  type="button"
                  className={`${item} text-red-700`}
                  onClick={async () => {
                    await signOut();
                    router.push('/');
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
        {!lesson && !path.startsWith('/dashboard/access') && <AccessBar href="/dashboard/access" />}
        <main className={`flex-1 bg-background print:p-0 ${lesson ? '' : 'px-4 py-8 sm:px-6 md:px-8 md:py-10'}`}>{children}</main>
      </div>
    </div>
  );
}
