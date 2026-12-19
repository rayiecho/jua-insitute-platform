'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { Icon } from '@/components/site/blocks';
import { ModeToggle } from '@/components/layout/ModeToggle';
import { AdminSignOutButton } from './AdminSignOutButton';
import { ROLES, canOpen, type Access, type Role } from '@/lib/auth/roles';
import { ViewAsBar, ViewAsPicker } from './ViewAs';

/** teach: the facilitator's own area (Facilitator role). viewer: a look at it for staff who are not facilitators. */
type Item = { href: string; label: string; icon: string; also?: string[]; teach?: boolean; viewer?: boolean };
/** The staff menu, in categories (like WordPress): hover a category for its pages; the current one stays open. */
type Group = { label: string; icon: string; items: Item[] };
const NAV_GROUPS: Group[] = [
  { label: 'Dashboard', icon: 'grid', items: [{ href: '/admin', label: 'Overview', icon: 'grid' }] },
  {
    label: 'My teaching',
    icon: 'tutor',
    items: [
      { href: '/facilitator', label: 'Today', icon: 'clock', teach: true },
      { href: '/facilitator/learners', label: 'My learners', icon: 'users', also: ['/facilitator/learner'], teach: true },
      { href: '/facilitator/office-hours', label: 'Office hours', icon: 'tutor', also: ['/facilitator/meet'], teach: true },
      { href: '/facilitator/classes', label: 'Classes & notes', icon: 'play', also: ['/facilitator/class-notes'], teach: true },
      { href: '/facilitator/essays', label: 'Marking', icon: 'check', also: ['/facilitator/assignments'], teach: true },
      { href: '/facilitator/messages', label: 'Messages', icon: 'send', teach: true },
      { href: '/facilitator/profile', label: 'My profile', icon: 'users', teach: true },
    ],
  },
  {
    label: 'Admissions',
    icon: 'inbox',
    items: [
      { href: '/admin/programme', label: 'Programme applications', icon: 'inbox' },
      { href: '/admin/applications', label: 'Course applications', icon: 'inbox' },
      { href: '/admin/access', label: 'Access & scholarships', icon: 'coins' },
      { href: '/review', label: 'Scholarship review', icon: 'check' },
      { href: '/admin/team', label: 'Team applications', icon: 'inbox' },
      { href: '/admin/waitlist', label: 'Waitlist', icon: 'clock' },
    ],
  },
  {
    label: 'Learners',
    icon: 'users',
    items: [
      { href: '/admin/users', label: 'Learners', icon: 'users' },
      { href: '/admin/enrollments', label: 'Enrolments', icon: 'book' },
      { href: '/admin/timetable', label: 'Timetable & groups', icon: 'clock' },
      { href: '/admin/classes', label: 'Live learning', icon: 'tutor', also: ['/admin/facilitators'] },
      { href: '/admin/tutors', label: 'AI tutors', icon: 'tutor', also: ['/admin/tutors/'] },
      { href: '/admin/submissions', label: 'Submissions', icon: 'check' },
      { href: '/admin/mentors', label: 'Mentors & coaches', icon: 'users' },
      { href: '/admin/complaints', label: 'Complaints & community', icon: 'mail' },
      { href: '/admin/issues', label: 'Learner issues', icon: 'alert' },
      { href: '/facilitator', label: 'Facilitator view', icon: 'users', viewer: true, also: ['/facilitator/'] },
    ],
  },
  {
    label: 'Content',
    icon: 'layers',
    items: [
      { href: '/admin/studio', label: 'Content studio', icon: 'layers' },
      { href: '/admin/courses', label: 'Courses', icon: 'book' },
      { href: '/admin/lessons', label: 'Lessons', icon: 'layers' },
      { href: '/admin/quizzes', label: 'Quizzes', icon: 'compass' },
      { href: '/admin/videos', label: 'Videos', icon: 'play' },
      { href: '/admin/ads', label: 'Ad studio', icon: 'play' },
      { href: '/admin/voice', label: 'Voice', icon: 'tutor' },
      { href: '/admin/certificates', label: 'Signatures', icon: 'check' },
    ],
  },
  {
    label: 'Communications',
    icon: 'mail',
    items: [
      { href: '/admin/inbox', label: 'Inbox (info@)', icon: 'mail' },
      { href: '/admin/messages', label: 'Send to learners', icon: 'send' },
      { href: '/admin/inquiries', label: 'Website messages', icon: 'mail' },
      { href: '/admin/marketing', label: 'Marketing team', icon: 'send' },
      { href: '/admin/site', label: 'Public site', icon: 'grid' },
      { href: '/admin/analytics', label: 'Visitors', icon: 'chart' },
    ],
  },
  {
    label: 'Finance',
    icon: 'coins',
    items: [
      { href: '/admin/costs', label: 'Finance', icon: 'coins' },
      { href: '/admin/fundraising', label: 'Headquarters fund', icon: 'coins' },
    ],
  },
  {
    label: 'Settings',
    icon: 'gear',
    items: [
      { href: '/admin/staff', label: 'Staff & roles', icon: 'users' },
      { href: '/admin/maintenance', label: 'Maintenance windows', icon: 'clock' },
      { href: '/admin/recycle-bin', label: 'Recycle bin', icon: 'trash' },
    ],
  },
];
const ROLE_ICON: Record<Role, string> = { admissions: 'inbox', learning: 'users', content: 'layers', finance: 'coins', communications: 'mail', facilitator: 'tutor', tutor_coach: 'tutor', reviewer: 'check' };
const ALL = NAV_GROUPS.flatMap((g) => g.items);

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
const isActive = (path: string, i: Item) => (i.href === '/admin' || (i.teach && i.href === '/facilitator') ? path === i.href : under(path, i.href) || !!i.also?.some((h) => under(path, h)));

/** Extra icons used only in admin (the rest come from the site's Icon set). */
function NavIcon({ name }: { name: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const extra: Record<string, React.ReactNode> = {
    grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" {...p} />,
    book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h7" {...p} />,
    send: <path d="M21 3 3 10.5l7 2.5 2.5 7zM10 13l11-10" {...p} />,
    layers: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5" {...p} />,
    inbox: <path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z" {...p} />,
    play: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" {...p} />
        <path d="m10 9 5 3-5 3z" {...p} />
      </>
    ),
    alert: <path d="M12 4 2.5 20h19zM12 10v4M12 17.5v.01" {...p} />,
    chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...p} />,
    trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" {...p} />,
    gear: (
      <>
        <circle cx="12" cy="12" r="3" {...p} />
        <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" {...p} />
      </>
    ),
    coins: (
      <>
        <ellipse cx="12" cy="6" rx="7" ry="3" {...p} />
        <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" {...p} />
      </>
    ),
  };
  if (extra[name]) return <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>{extra[name]}</svg>;
  return <Icon name={name} className="h-[18px] w-[18px]" />;
}

export function AdminShell({ email, access, counts = {}, children }: { email: string; access?: Access; counts?: Record<string, number>; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Each person sees only the sections their roles open (the super admin sees everything).
  const teacher = !!access?.roles.includes('facilitator');
  const show = (i: Item) =>
    i.teach ? teacher : i.viewer ? !teacher && !!access && (access.super || access.roles.includes('learning')) : !access || canOpen(access, i.href);
  // Staff who are not the super admin see one section per role, so every role they hold is plain to see.
  const groups: Group[] =
    access && !access.super
      ? [
          { label: 'My home', icon: 'grid', items: [{ href: '/admin', label: 'My home', icon: 'grid' } as Item] },
          ...access.roles.map((r: Role) => ({
            label: ROLES[r].label,
            icon: ROLE_ICON[r],
            items: r === 'facilitator' ? ALL.filter((i) => i.teach) : ALL.filter((i) => !i.teach && !i.viewer && (ROLES[r].pages as readonly string[]).some((p) => i.href === p || i.href.startsWith(`${p}/`))),
          })),
          { label: 'Workspace', icon: 'trash', items: ALL.filter((i) => i.href === '/admin/recycle-bin') },
        ].filter((g) => g.items.length)
      : NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter(show) })).filter((g) => g.items.length);
  const current = [...ALL].sort((a, b) => b.href.length - a.href.length).find((i) => isActive(pathname, i));

  // Hovering a category (on a computer) opens its pages beside the menu; the current category stays open below.
  const [fly, setFly] = useState<{ label: string; top: number } | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keepFly = () => closeTimer.current && clearTimeout(closeTimer.current);
  const dropFly = () => {
    keepFly();
    closeTimer.current = setTimeout(() => setFly(null), 150);
  };
  const sum = (g: Group) => g.items.reduce((n, i) => n + (counts[i.href] ?? 0), 0);
  const link = (item: Item, sub = false) => {
    const active = isActive(pathname, item);
    const n = counts[item.href] ?? 0;
    return (
      <Link
        key={item.href + item.label}
        href={item.href}
        onClick={() => {
          setOpen(false);
          setFly(null);
        }}
        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${sub ? 'pl-10' : ''} ${active ? 'font-semibold text-gold' : 'text-white/70 hover:text-white'}`}
      >
        <span className="flex-1">{item.label}</span>
        {n > 0 && <span className="min-w-6 rounded-full bg-gold px-1.5 py-0.5 text-center text-[0.7rem] font-bold text-ink">{n}</span>}
      </Link>
    );
  };
  const nav = (
    <nav className="mt-8 flex flex-1 flex-col gap-1">
      {groups.map((group) => {
        const here = group.items.some((i) => isActive(pathname, i));
        const single = group.items.length === 1;
        const total = sum(group);
        return (
          <div
            key={group.label}
            onMouseEnter={(e) => {
              if (here || single || window.innerWidth < 1024) return;
              keepFly();
              setFly({ label: group.label, top: e.currentTarget.getBoundingClientRect().top });
            }}
            onMouseLeave={dropFly}
            className={here && !single ? 'rounded-xl bg-white/[0.05] pb-1' : ''}
          >
            <Link
              href={group.items[0].href}
              onClick={() => {
                setOpen(false);
                setFly(null);
              }}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${here ? 'bg-gold text-ink' : fly?.label === group.label ? 'bg-white/[0.08] text-white' : 'text-white/75 hover:bg-white/[0.06] hover:text-white'}`}
            >
              <NavIcon name={group.icon} />
              <span className="flex-1">{single ? group.items[0].label : group.label}</span>
              {total > 0 && <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-[0.7rem] font-bold ${here ? 'bg-ink text-gold' : 'bg-gold text-ink'}`}>{total}</span>}
            </Link>
            {here && !single && <div className="mt-1 flex flex-col">{group.items.map((i) => link(i, true))}</div>}
          </div>
        );
      })}
    </nav>
  );
  const flyGroup = fly ? groups.find((g) => g.label === fly.label) : null;

  return (
    <div className="flex min-h-screen bg-[#f6f2ea]">
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-y-auto bg-ink px-4 py-6 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-2">
          <Link href="/admin" onClick={() => setOpen(false)}>
            <Logo light />
          </Link>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 text-white/70 lg:hidden">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <span className="ml-2 mt-3 w-fit rounded-full border border-gold/40 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold">
          {!access || access.super ? 'Super admin' : access.viewAs ? 'Viewing as' : 'Staff'}
        </span>
        {nav}
        <div className="mt-8 space-y-1 border-t border-white/10 pt-5">
          <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/60 hover:bg-white/[0.06] hover:text-white">
            <Icon name="arrow" className="h-[18px] w-[18px] rotate-180" /> View the website
          </Link>
          <AdminSignOutButton />
        </div>
      </aside>

      {flyGroup && (
        <div
          onMouseEnter={keepFly}
          onMouseLeave={dropFly}
          className="fixed left-72 z-[60] hidden min-w-56 rounded-r-xl bg-[#26211a] py-2 shadow-2xl lg:block"
          style={{ top: fly!.top }}
        >
          <p className="px-4 pb-1 pt-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-gold">{flyGroup.label}</p>
          {flyGroup.items.map((i) => link(i))}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl border border-border p-2 text-ink lg:hidden">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <h1 className="flex-1 truncate font-serif text-lg font-semibold text-ink">{access && !access.super && pathname === '/admin' ? 'My home' : (current?.label ?? (pathname.startsWith('/learn/') ? 'Lesson review' : 'Admin'))}</h1>
          {access?.super && <ViewAsPicker />}
          <ModeToggle />
          <span className="hidden text-sm text-ink/55 xl:block">{email}</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink font-serif text-sm font-semibold text-gold">{(email[0] ?? 'A').toUpperCase()}</span>
        </header>
        {access?.viewAs && <ViewAsBar label={ROLES[access.viewAs].label} />}
        <main className={`flex-1 ${pathname.startsWith('/learn/') ? '' : 'px-4 py-8 sm:px-8 lg:py-10'}`}>{children}</main>
      </div>
    </div>
  );
}
