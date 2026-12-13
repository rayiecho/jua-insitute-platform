'use client';

import { usePathname } from 'next/navigation';

/**
 * Renders its children only on the public website. Learning areas (dashboard,
 * lessons, live class) and admin have their own frame, so the public footer
 * would only get in the way there.
 */
const APP_AREAS = ['/admin', '/dashboard', '/learn', '/tutor', '/session', '/facilitator', '/review', '/document', '/session-report'];

export function PublicOnly({ children, alsoHideOn = [] }: { children: React.ReactNode; alsoHideOn?: string[] }) {
  const path = usePathname() ?? '/';
  const hidden = [...APP_AREAS, ...alsoHideOn].some((p) => path === p || path.startsWith(`${p}/`));
  return hidden ? null : <>{children}</>;
}

/** Hidden only in admin (e.g. the support chat, which learners still use). */
export function NotInAdmin({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? '/';
  return /^\/(admin|facilitator|review|document|session-report)|\/meet\//.test(path) ? null : <>{children}</>;
}
