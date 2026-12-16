'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Tabs across the top of pages that belong together (for example live classes and facilitators). */
export function SectionTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="mb-6 flex flex-wrap gap-2" aria-label="Sections">
      {tabs.map((t) => {
        const on = path === t.href || path.startsWith(`${t.href}/`);
        return (
          <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export const ADMIN_LIVE_TABS = [
  { href: '/admin/classes', label: 'Classes' },
  { href: '/admin/facilitators', label: 'Facilitators & AI tutor' },
];
export const LEARNER_LIVE_TABS = [
  { href: '/dashboard/tutors', label: 'My tutors' },
  { href: '/dashboard/tutor', label: 'AI tutor' },
  { href: '/dashboard/bookings', label: 'Office hours' },
  { href: '/dashboard/notes', label: 'My notes' },
  { href: '/dashboard/live', label: 'Group classes' },
];
