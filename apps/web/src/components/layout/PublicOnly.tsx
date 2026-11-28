'use client';

import { usePathname } from 'next/navigation';

/** Renders its children everywhere except the admin area (which has its own frame). */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path?.startsWith('/admin')) return null;
  return <>{children}</>;
}
