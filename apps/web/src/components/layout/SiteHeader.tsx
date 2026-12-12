'use client';

import { useEffect, useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { ModeToggle } from './ModeToggle';
import { NAV } from '@/content/site';
import { isAdminEmail } from '@/lib/auth/admin-email';
import { ScholarshipBar } from '@/components/access/ScholarshipBar';

// One header for the whole site: the public pages from the content brief,
// plus the way to apply for the Jua Programme.
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  // Signed-in learners see the scholarship bar link to their own access page.
  const [signedIn, setSignedIn] = useState(false);
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    const apply = (session: { user?: { email?: string } } | null) => {
      setSignedIn(Boolean(session));
      setStaff(isAdminEmail(session?.user?.email));
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => apply(session));
    return () => sub.subscription.unsubscribe();
  }, []);
  // The learner login button is hidden for now; its place goes to the Jua Programme application.
  // Staff keep the My learning / Staff area switch.
  const applyHref = '/apply#apply';
  const applyLabel = 'Apply for Cohort 1 2027';
  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <>
    {!path.startsWith('/financial-aid') && <ScholarshipBar href={signedIn ? '/dashboard/access' : '/financial-aid'} />}
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" onClick={() => setOpen(false)} aria-label="Jua Institute home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-medium xl:flex">
          {NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3 py-2 ${active(l.href) ? 'bg-gold/15 text-ink' : 'text-ink/70 hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/support" className={`ml-2 rounded-full px-4 py-2 font-semibold ${active('/support') ? 'bg-amber text-white' : 'bg-gold text-ink hover:bg-amber hover:text-white'}`}>
            <span className="2xl:hidden">Build Jua&apos;s HQ</span>
            <span className="hidden 2xl:inline">Build Jua&apos;s Headquarters</span>
          </Link>
          {staff ? (
            <ModeToggle className="ml-2" />
          ) : (
            <Link href={applyHref} className="ml-2 whitespace-nowrap rounded-full bg-ink px-4 py-2 font-semibold text-white hover:bg-ink/90">
              {applyLabel}
            </Link>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-ink xl:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /> : <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-border bg-white px-4 py-3 text-base font-medium xl:hidden">
          <Link href="/support" onClick={() => setOpen(false)} className="mb-1 rounded-xl bg-gold px-4 py-3 font-semibold text-ink">
            Build Jua&apos;s Headquarters →
          </Link>
          {NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`rounded-xl px-3 py-3 ${active(l.href) ? 'bg-gold/15 text-ink' : 'text-ink/75 hover:bg-card'}`}
            >
              {l.label}
            </Link>
          ))}
          {staff ? (
            <ModeToggle className="mt-2" />
          ) : (
            <Link href={applyHref} onClick={() => setOpen(false)} className="mt-2 rounded-xl bg-ink px-4 py-3 text-center font-semibold text-white">
              {applyLabel}
            </Link>
          )}
        </nav>
      )}
    </header>
    </>
  );
}
