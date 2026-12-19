'use client';

import { PushAlerts } from '@/components/app/PushAlerts';
import { MaintenanceNotice } from '@/components/app/MaintenanceNotice';
import { WelcomeSetup } from '@/components/app/WelcomeSetup';
import { OfflineSaver } from '@/components/app/OfflineSaver';
import { ErrorWatch } from '@/components/app/ErrorWatch';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogoMark } from '@/components/brand/Logo';
import { useLearnerSession } from '@/lib/learner';
import { ModeToggle } from '@/components/layout/ModeToggle';
import { AppRuntime } from '@/components/app/AppRuntime';
import { InstallButton } from '@/components/app/InstallApp';
import { SITE_ORIGIN } from '@/lib/supabase/cookie-domain';
import { BOTTOM, BOTTOM_LABEL, NAV_GROUPS, NAV_ITEMS, activeItem } from './nav';

type Note = { id: string; title: string; body: string | null; href: string | null; read_at: string | null; created_at: string };
type Me = { name: string; email: string; notifications: Note[]; facilitator: boolean; staff: boolean };

function Svg({ d, className = 'h-[18px] w-[18px]' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** Low-data mode: lesson pictures and videos load only when tapped (kept on this device). */
function useLowData() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    void Promise.resolve().then(() => {
      const v = localStorage.getItem('jua-lowdata') === '1';
      setOn(v);
      document.documentElement.classList.toggle('lowdata', v);
    });
  }, []);
  const toggle = () => {
    const v = !on;
    setOn(v);
    localStorage.setItem('jua-lowdata', v ? '1' : '0');
    document.documentElement.classList.toggle('lowdata', v);
  };
  return { on, toggle };
}

/**
 * The Jua learning app (elearn.juainstitute.tech): a grouped sidebar on computers, a bottom tab bar
 * on phones ("More" opens every tab), and a top bar with install, low data, notifications and account.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [more, setMore] = useState(false);
  const [menu, setMenu] = useState<'bell' | 'me' | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const path = usePathname();
  const router = useRouter();
  const { signOut } = useLearnerSession();
  const bar = useRef<HTMLDivElement>(null);
  const low = useLowData();
  // Lessons get a slim sidebar on smaller computers and no bottom bar, so there is room to read.
  const lesson = path.startsWith('/learn/');
  const current = activeItem(path);
  const slim = lesson ? 'md:hidden 2xl:inline' : '';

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
  const logOut = async () => {
    await signOut();
    router.push('/login');
  };
  const item = 'block w-full px-5 py-2.5 text-left text-sm font-medium hover:bg-card';

  const sidebar = (
    <nav className="mt-6 flex flex-col gap-5">
      {NAV_GROUPS.map((g) => (
        <div key={g.label}>
          <p className={`px-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/35 ${slim}`}>{g.label}</p>
          <div className="mt-1.5 flex flex-col gap-0.5">
            {g.items.map((n) => {
              const on = current?.href === n.href;
              return (
                <Link key={n.href} href={n.href} title={n.label} onClick={() => setMore(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${on ? 'bg-gold text-ink' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
                  <Svg d={n.icon} />
                  <span className={slim}>{n.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      {me?.facilitator && (
        <a href={`${SITE_ORIGIN}/facilitator`} className="flex items-center gap-3 rounded-xl border border-gold/40 px-3 py-2.5 text-sm font-medium text-gold">
          <Svg d="M7 3v4M17 3v4M4 8h16v12H4z" />
          <span className={slim}>Facilitator area</span>
        </a>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <AppRuntime />
      {/* Computers: the sidebar */}
      <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto bg-ink px-3 py-5 md:flex print:hidden ${lesson ? 'md:w-[4.5rem] 2xl:w-64' : 'w-64'}`}>
        <Link href="/dashboard" className="flex items-center gap-2 px-2">
          <LogoMark className="h-8 w-8" />
          <span className={`font-serif text-lg font-semibold text-white ${slim}`}>Jua</span>
          <span className={`ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-gold ${slim}`}>Learning</span>
        </Link>
        {sidebar}
        <div className={`mt-auto space-y-1 pt-6 ${slim}`}>
          <a href={SITE_ORIGIN} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white">
            <Svg d="M19 12H5M11 6l-6 6 6 6" />
            juainstitute.tech
          </a>
          <button type="button" onClick={logOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-white/60 hover:bg-white/5 hover:text-white">
            <Svg d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
            Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-white/95 px-4 py-2.5 backdrop-blur sm:px-8 print:hidden" style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}>
          <Link href="/dashboard" className="md:hidden" aria-label="Today">
            <LogoMark className="h-8 w-8" />
          </Link>
          <p className="flex-1 truncate font-serif text-lg font-semibold text-ink">{current?.label ?? 'My learning'}</p>
          <InstallButton className="hidden sm:inline-flex" />
          {me?.staff && <ModeToggle className="hidden lg:inline-flex" />}
          <div ref={bar} className="relative flex items-center gap-1.5">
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
              <div className="absolute right-0 top-12 w-72 overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
                <div className="border-b border-border px-5 py-3">
                  <p className="truncate font-semibold text-ink">{me?.name || 'Add your name'}</p>
                  <p className="truncate text-sm text-ink/55">{me?.email}</p>
                </div>
                {me?.staff && (
                  <div className="border-b border-border p-3 lg:hidden">
                    <ModeToggle className="w-full" />
                  </div>
                )}
                <button type="button" onClick={low.toggle} className={`${item} flex items-center justify-between text-ink`}>
                  <span>
                    Low data mode
                    <span className="block text-xs font-normal text-ink/55">Pictures and videos load only when you tap them</span>
                  </span>
                  <span className={`relative h-6 w-11 shrink-0 rounded-full ${low.on ? 'bg-emerald-600' : 'bg-border'}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${low.on ? 'left-[1.4rem]' : 'left-0.5'}`} />
                  </span>
                </button>
                <Link href="/install" onClick={() => setMenu(null)} className={`${item} text-ink`}>
                  ⬇ Get the app
                </Link>
                <Link href="/dashboard/profile" onClick={() => setMenu(null)} className={`${item} text-ink`}>
                  My profile
                </Link>
                <Link href="/dashboard/welcome" onClick={() => setMenu(null)} className={`${item} text-ink`}>
                  Welcome tour
                </Link>
                <Link href="/dashboard/support" onClick={() => setMenu(null)} className={`${item} text-ink`}>
                  Support
                </Link>
                <button type="button" className={`${item} text-red-700`} onClick={logOut}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className={`flex-1 bg-background print:p-0 ${lesson ? '' : 'px-4 pb-28 pt-6 sm:px-6 md:px-8 md:pb-12 md:pt-10'}`}>
          {!lesson && (
            <div className="mx-auto max-w-6xl">
              <MaintenanceNotice />
              <PushAlerts />
              <WelcomeSetup />
              <OfflineSaver />
            </div>
          )}
          {children}
          <ErrorWatch />
        </main>
      </div>

      {/* Phones: the bottom tab bar */}
      {!lesson && (
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-white/95 backdrop-blur md:hidden print:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} aria-label="Main">
          {BOTTOM.map((href) => {
            const n = NAV_ITEMS.find((x) => x.href === href)!;
            const on = current?.href === href;
            return (
              <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-semibold ${on ? 'text-ink' : 'text-ink/50'}`}>
                <span className={`flex h-8 w-12 items-center justify-center rounded-full ${on ? 'bg-gold' : ''}`}>
                  <Svg d={n.icon} className="h-5 w-5" />
                </span>
                {BOTTOM_LABEL[href]}
              </Link>
            );
          })}
          <button type="button" onClick={() => setMore(true)} className={`flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-semibold ${current && !BOTTOM.includes(current.href) ? 'text-ink' : 'text-ink/50'}`}>
            <span className={`flex h-8 w-12 items-center justify-center rounded-full ${current && !BOTTOM.includes(current.href) ? 'bg-gold' : ''}`}>
              <Svg d="M4 6h16M4 12h16M4 18h16" className="h-5 w-5" />
            </span>
            More
          </button>
        </nav>
      )}
      {more && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal aria-label="All tabs">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMore(false)} aria-hidden />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[2rem] bg-ink px-4 pb-8 pt-4">
            <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-white/20" />
            {sidebar}
            <div className="mt-5 flex gap-2">
              <InstallButton />
              <button type="button" onClick={logOut} className="rounded-full border border-white/20 px-4 py-1.5 text-sm text-white/70">
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
