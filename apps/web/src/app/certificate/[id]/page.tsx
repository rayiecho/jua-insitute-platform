import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { computeResults, type ResultsConfig } from '@/lib/learn/results';
import type { Block } from '@/lib/learn/blocks';
import { LogoMark } from '@/components/brand/Logo';
import { CertificateActions } from './CertificateActions';
import { Stamp, stampDate } from '@/components/portal/Stamp';
import { issue } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

type Found = { name: string; course: string; title: string; issuedBy: string; date: string; code: string; at: string; docCode: string | null };

/** A certificate is an earned final attempt: its id is the certificate's check code. */
async function load(id: string): Promise<Found | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const admin = createAdminClient();
  const { data: attempt } = await admin.from('lesson_quiz_attempts').select('id, user_id, node_id, created_at').eq('id', id).maybeSingle();
  if (!attempt) return null;
  const [{ data: node }, { data: user }] = await Promise.all([
    admin.from('curriculum_nodes').select('id, course_id, blocks, course:courses(title)').eq('id', attempt.node_id).maybeSingle(),
    admin.from('platform_users').select('first_name, last_name').eq('id', attempt.user_id).maybeSingle(),
  ]);
  const cfg = ((node?.blocks ?? []) as Block[]).find((b) => b.type === 'results') as (ResultsConfig & { type: 'results' }) | undefined;
  if (!node || !cfg?.certificate) return null;
  const r = await computeResults(node.id, attempt.user_id, cfg, attempt.id);
  if (!r?.certificate?.earned) return null;
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || 'Jua learner';
  const course = (node.course as unknown as { title?: string } | null)?.title ?? r.certificate.title;
  // Recorded so the stamp's code can be checked at /verify (null until migration 0022).
  const doc = await issue(admin, attempt.user_id, 'certificate', node.course_id, `Certificate: ${r.certificate.title}`);
  return {
    name,
    course,
    title: r.certificate.title,
    issuedBy: r.certificate.issuedBy,
    date: new Date(attempt.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    code: attempt.id.slice(0, 8).toUpperCase(),
    at: attempt.created_at,
    docCode: doc?.code ?? null,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await load((await params).id);
  return c
    ? { title: `${c.name}: ${c.title} certificate · Jua Institute`, description: `${c.name} completed ${c.title} at Jua Institute.`, robots: { index: false } }
    : { title: 'Certificate · Jua Institute', robots: { index: false } };
}

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound();
  return (
    <main className="min-h-screen bg-[#efe7da] px-4 py-8 print:bg-white print:p-0">
      <style>{'@page { size: A4 landscape; margin: 0 } @media print { .no-print { display: none !important } }'}</style>
      <div className="mx-auto max-w-5xl">
        <article data-sheet className="relative aspect-[1.414] w-full overflow-hidden rounded-[1.5rem] bg-[#fbf7f0] shadow-2xl print:rounded-none print:shadow-none">
          <div className="absolute inset-3 rounded-[1.1rem] border-[3px] border-gold sm:inset-5" />
          <div className="absolute inset-5 rounded-[0.9rem] border border-gold/50 sm:inset-8" />
          <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-gold/15 blur-2xl" />
          <div className="relative flex h-full flex-col items-center justify-center px-[8%] text-center">
            <LogoMark className="h-[11%] w-auto" />
            <p className="mt-[1.5%] font-serif text-[clamp(0.9rem,2.2vw,1.5rem)] font-semibold tracking-[0.2em] text-tan">JUA INSTITUTE</p>
            <p className="mt-[3%] text-[clamp(0.6rem,1.3vw,0.95rem)] font-bold uppercase tracking-[0.3em] text-amber">Certificate of completion</p>
            <p className="mt-[3%] text-[clamp(0.7rem,1.5vw,1.1rem)] text-ink/70">This certifies that</p>
            <h1 className="mt-[1%] font-serif text-[clamp(1.6rem,5.2vw,3.8rem)] font-semibold leading-tight text-ink">{c.name}</h1>
            <div className="mt-[1%] h-[2px] w-1/2 bg-gold/60" />
            <p className="mt-[2.5%] max-w-[75%] text-[clamp(0.7rem,1.5vw,1.1rem)] leading-relaxed text-ink/75">
              has completed <b className="text-ink">{c.course}</b>, including the final project and the final test, at {c.issuedBy}.
            </p>
            <div className="mt-[5%] flex w-[80%] items-end justify-between text-[clamp(0.55rem,1.1vw,0.85rem)] text-ink/65">
              <div className="text-left">
                <p className="font-semibold text-ink">{c.date}</p>
                <p>Date</p>
              </div>
              <div className="text-center">
                <p className="font-serif text-[clamp(0.8rem,1.8vw,1.3rem)] font-semibold text-ink">Regan Ayiecho</p>
                <p>Founder, Jua Institute</p>
              </div>
              <div className="text-right">
                <p className="font-mono font-semibold text-ink">{c.code}</p>
                <p>Certificate code</p>
              </div>
            </div>
            <Stamp office="academic" word="CERTIFIED" date={stampDate(c.at)} code={c.docCode ?? c.code} className="absolute right-[7%] top-[9%] h-[27%] w-auto" />
            <p className="absolute bottom-[6%] text-[clamp(0.5rem,0.9vw,0.7rem)] text-ink/45">Check this certificate at juainstitute.tech/certificate/{id}</p>
          </div>
        </article>
        <CertificateActions name={c.name} title={c.title} />
      </div>
    </main>
  );
}
