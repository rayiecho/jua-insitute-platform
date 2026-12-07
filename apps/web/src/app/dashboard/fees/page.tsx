import { redirect } from 'next/navigation';

/** Moved: fees and financial aid are now "Access & scholarships". */
export default async function FeesMoved({ searchParams }: { searchParams: Promise<{ course?: string; ref?: string }> }) {
  const sp = await searchParams;
  const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === 'string') as [string, string][]).toString();
  redirect(`/dashboard/access${q ? `?${q}` : ''}`);
}
