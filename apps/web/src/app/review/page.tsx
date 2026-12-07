import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/guards';
import { staffRole } from '@/lib/auth/staff';
import { Logo } from '@/components/brand/Logo';
import { AccessAdmin } from '@/components/access/AccessAdmin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Scholarship review · Jua Institute', robots: { index: false } };

/** Staff who review Jua Foundation Scholarships (role "reviewer" or "admin" in staff_roles). */
export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ tab?: string; app?: string; status?: string; course?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/review');
  const role = await staffRole(user.email);
  if (!role) {
    return (
      <main className="mx-auto max-w-lg px-6 py-20 text-center">
        <h1 className="font-serif text-2xl font-semibold text-ink">This page is for Jua staff</h1>
        <p className="mt-2 text-ink/65">You are signed in as {user.email}. Ask the Jua admin to add you as a reviewer.</p>
        <Link href="/dashboard" className="mt-6 inline-block font-semibold text-tan underline">
          Go to my dashboard
        </Link>
      </main>
    );
  }
  const sp = await searchParams;
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Logo />
        <span className="text-sm text-ink/60">
          {user.email} · {role}
        </span>
      </div>
      <h1 className="mb-6 font-serif text-3xl font-semibold text-ink">Jua Foundation Scholarships</h1>
      <AccessAdmin base="/review" role={role} sp={sp} />
    </main>
  );
}
