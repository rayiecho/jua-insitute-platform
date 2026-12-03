import { createAdminClient } from '@/lib/supabase/admin';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { fullName, longDate, one } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Check a document', robots: { index: false } };

/** Anyone can check that a stamped Jua document is real. Shows only the name, the kind and the date. */
export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  const admin = createAdminClient();
  const { data } = /^[A-Z0-9]{10}$/.test(code)
    ? await admin.from('issued_documents').select('title, kind, ref, issued_at, learner:platform_users(first_name, last_name)').eq('code', code).maybeSingle()
    : { data: null };
  let valid = Boolean(data);
  if (data?.kind === 'receipt') {
    const { data: p } = await admin.from('payments').select('voided').eq('id', data.ref).maybeSingle();
    valid = Boolean(p && !p.voided);
  }
  const who = data ? one(data.learner as unknown as { first_name: string; last_name: string } | { first_name: string; last_name: string }[]) : null;
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center bg-card px-4 py-20">
        <div className="w-full max-w-lg rounded-[2rem] border border-border bg-white p-10 text-center">
          <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl font-bold text-white ${valid ? 'bg-emerald-600' : 'bg-red-700'}`}>{valid ? '✓' : '✕'}</span>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-ink">{valid ? 'This document is real' : 'We cannot confirm this document'}</h1>
          {valid && data ? (
            <div className="mt-5 space-y-1 text-lg text-ink/80">
              <p className="font-semibold text-ink">{who ? fullName(who) : ''}</p>
              <p>{data.title}</p>
              <p className="text-base text-ink/60">Issued by Jua Institute on {longDate(data.issued_at)}</p>
            </div>
          ) : (
            <p className="mt-4 text-ink/65">No valid Jua document has the code {code.slice(0, 20)}. Check the code and try again, or write to info@juainstitute.tech.</p>
          )}
          <p className="mt-6 font-mono text-sm text-ink/50">{code.slice(0, 20)}</p>
        </div>
      </main>
    </>
  );
}
