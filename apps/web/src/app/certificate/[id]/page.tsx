import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { computeResults, type ResultsConfig } from '@/lib/learn/results';
import { loadAccess } from '@/lib/access';
import { isAdminEmail } from '@/lib/auth/admin-email';
import type { Block } from '@/lib/learn/blocks';
import { LogoMark } from '@/components/brand/Logo';
import { CertificateActions } from './CertificateActions';
import { Stamp, stampDate } from '@/components/portal/Stamp';
import { Qr } from '@/components/portal/Qr';
import { issue, longDate } from '@/lib/portal/core';
import { SITE } from '@/content/site';
import { signersFor, type Signatory } from '@/lib/portal/signatory';
import { TYPING_STAGES } from '@/content/typing';

export const dynamic = 'force-dynamic';

type Found = { academic: Signatory | null; name: string; course: string; title: string; issuedBy: string; weeks: number; completed: string; issued: string; at: string; code: string; verify: string; typing?: { wpm: number; accuracy: number } };

/** The typing certificate: a passed 1-minute typing test (typing_results, the last stage). Its id is the check code. */
async function loadTyping(id: string): Promise<Found | null> {
  const admin = createAdminClient();
  const { data: t } = await admin.from('typing_results').select('id, user_id, stage, wpm, accuracy, passed, created_at').eq('id', id).maybeSingle();
  if (!t?.passed || t.stage !== TYPING_STAGES.length + 1) return null;
  const { data: user } = await admin.from('platform_users').select('first_name, last_name').eq('id', t.user_id).maybeSingle();
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || 'Jua learner';
  const [doc, academic] = await Promise.all([issue(admin, t.user_id, 'certificate', 'typing', 'Certificate: Typing'), signersFor(admin, 'certificate').then((list) => list[0] ?? null)]);
  const code = doc?.code ?? t.id.slice(0, 8).toUpperCase();
  return { academic, name, course: 'Typing', title: 'Typing', issuedBy: 'Jua Institute', weeks: 0, completed: longDate(t.created_at), issued: longDate(doc?.issued_at ?? t.created_at), at: t.created_at, code, verify: doc?.code ? `juainstitute.tech/verify/${doc.code}` : `juainstitute.tech/certificate/${id}`, typing: { wpm: t.wpm, accuracy: t.accuracy } };
}

/** A certificate is an earned final attempt: its id is the certificate's check code. */
async function load(id: string): Promise<Found | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const admin = createAdminClient();
  const { data: attempt } = await admin.from('lesson_quiz_attempts').select('id, user_id, node_id, created_at').eq('id', id).maybeSingle();
  if (!attempt) return loadTyping(id);
  const [{ data: node }, { data: user }] = await Promise.all([
    admin.from('curriculum_nodes').select('id, course_id, blocks, course:courses(title)').eq('id', attempt.node_id).maybeSingle(),
    admin.from('platform_users').select('first_name, last_name, email').eq('id', attempt.user_id).maybeSingle(),
  ]);
  const cfg = ((node?.blocks ?? []) as Block[]).find((b) => b.type === 'results') as (ResultsConfig & { type: 'results' }) | undefined;
  if (!node || !cfg?.certificate) return null;
  const r = await computeResults(node.id, attempt.user_id, cfg, attempt.id);
  if (!r?.certificate?.earned) return null;
  // The Certificate of Completion also needs the course covered: everything paid, a scholarship, hub or staff.
  // A certificate already issued stays valid (progress and awards are never taken back).
  const { data: given } = await admin.from('issued_documents').select('code').eq('user_id', attempt.user_id).eq('kind', 'certificate').eq('ref', node.course_id).maybeSingle();
  if (!given) {
    const access = await loadAccess(admin, attempt.user_id, node.course_id, { staff: isAdminEmail(user?.email) });
    if (access.ready && !access.certificate) return null;
  }
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || 'Jua learner';
  const course = (node.course as unknown as { title?: string } | null)?.title ?? r.certificate.title;
  // Recorded so the code can be checked at /verify (null until migration 0022).
  const [doc, { data: weeks }, academic] = await Promise.all([
    issue(admin, attempt.user_id, 'certificate', node.course_id, `Certificate: ${r.certificate.title}`),
    admin.from('course_weeks').select('week_number').eq('course_id', node.course_id).gte('week_number', 1),
    signersFor(admin, 'certificate').then((list) => list[0] ?? null),
  ]);
  const code = doc?.code ?? attempt.id.slice(0, 8).toUpperCase();
  return {
    academic,
    name,
    course,
    title: r.certificate.title,
    issuedBy: r.certificate.issuedBy,
    weeks: weeks?.length ?? 0,
    completed: longDate(attempt.created_at),
    issued: longDate(doc?.issued_at ?? attempt.created_at),
    at: attempt.created_at,
    code,
    verify: doc?.code ? `juainstitute.tech/verify/${doc.code}` : `juainstitute.tech/certificate/${id}`,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await load((await params).id);
  return c
    ? { title: `${c.name}: ${c.title} certificate · Jua Institute`, description: `${c.name} completed ${c.title} at Jua Institute.`, robots: { index: false } }
    : { title: 'Certificate · Jua Institute', robots: { index: false } };
}

/** One signature: the signed image over a line, then the printed name and title. */
function Signer({ image, name, title, wide = false }: { image: string; name: string; title: string; wide?: boolean }) {
  return (
    <div className={wide ? 'w-[34%]' : 'w-[29%]'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt={`Signature of ${name}`} className="mb-[-1cqw] ml-[0.5cqw] h-[7.5cqw] max-w-full object-contain object-left" />
      <span className="block h-px w-full bg-ink/60" />
      <p className="mt-[1.6cqw] text-[1.2cqw] font-bold uppercase leading-tight tracking-wide">{name}</p>
      <p className="text-[1.05cqw] leading-snug text-ink/65">{title}</p>
    </div>
  );
}

/** The sun on the right: rings and rays from a sun at the right edge, in the brand colours. */
function SunArt() {
  const rays = Array.from({ length: 13 }, (_, i) => -90 + i * 15);
  return (
    <svg viewBox="0 0 400 560" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="cert-sun" cx="1" cy="0.5" r="0.75">
          <stop offset="0" stopColor="#F2C46D" />
          <stop offset="0.55" stopColor="#E8A93C" />
          <stop offset="1" stopColor="#C97A2B" />
        </radialGradient>
      </defs>
      <rect width="400" height="560" fill="#17140F" />
      {rays.map((deg) => {
        const a = (deg * Math.PI) / 180;
        return <line key={deg} x1={400 - 150 * Math.cos(a)} y1={280 + 150 * Math.sin(a)} x2={400 - 560 * Math.cos(a)} y2={280 + 560 * Math.sin(a)} stroke={deg % 30 === 0 ? '#E8A93C' : '#C97A2B'} strokeOpacity={deg % 30 === 0 ? 0.55 : 0.3} strokeWidth={deg % 30 === 0 ? 5 : 2.5} />;
      })}
      {[330, 270, 210].map((r, i) => (
        <circle key={r} cx="400" cy="280" r={r} fill="none" stroke="#E8A93C" strokeOpacity={0.18 + i * 0.12} strokeWidth={i === 2 ? 6 : 3} />
      ))}
      <circle cx="400" cy="280" r="150" fill="url(#cert-sun)" />
      <circle cx="400" cy="280" r="150" fill="none" stroke="#FBF7F0" strokeOpacity="0.35" strokeWidth="2" />
    </svg>
  );
}

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound();
  return (
    <main className="min-h-screen bg-[#efe7da] px-4 py-8 print:bg-white print:p-0">
      <style>{'@page { size: A4 landscape; margin: 0 } @media print { .no-print { display: none !important } }'}</style>
      <div className="mx-auto max-w-5xl">
        {/* Sizes are in cqw (hundredths of the certificate's width), so it looks the same on a phone, on screen and in the download. */}
        <article data-sheet className="relative aspect-[1.414] w-full overflow-hidden rounded-[1.2cqw] bg-[#fbf7f0] shadow-2xl [container-type:inline-size] print:rounded-none print:shadow-none">
          {/* The sun panel, with a gold band along its slanted edge. */}
          <div className="absolute inset-y-0 right-0 w-[38%] bg-gold [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]">
            <div className="absolute inset-0 [clip-path:polygon(25%_0,100%_0,100%_100%,3%_100%)]">
              <SunArt />
            </div>
          </div>

          <div className="relative flex h-full w-[62%] flex-col px-[6.5cqw] pb-[4cqw] pt-[5cqw] text-ink">
            {/* Logo and programme, like a letterhead. */}
            <div className="flex items-center gap-[1.6cqw]">
              <LogoMark className="h-[6cqw] w-auto" />
              <span className="h-[5cqw] w-px bg-ink/25" />
              <span className="leading-tight">
                <span className="block font-serif text-[2.1cqw] font-semibold">Jua Institute</span>
                <span className="block text-[1.45cqw] font-semibold text-tan">{c.course}</span>
              </span>
            </div>

            <p className="mt-[5cqw] text-[1.7cqw] font-bold uppercase tracking-[0.18em]">Certificate of achievement</p>
            <p className="mt-[2.2cqw] text-[1.55cqw] text-ink/70">Proudly presented to</p>
            <h1 className={`mt-[0.6cqw] font-serif font-semibold leading-[1.1] text-amber ${c.name.length > 18 ? 'text-[3.7cqw]' : 'text-[4.6cqw]'}`}>{c.name}</h1>
            <span className="mt-[1cqw] block h-[0.25cqw] w-[78%] bg-gold" />
            <p className="mt-[2.4cqw] max-w-[92%] text-[1.55cqw] leading-relaxed text-ink/80">
              {c.typing ? (
                <>
                  For completing the <b className="text-ink">Jua typing course</b> and passing its 1-minute typing test at <b className="text-ink">{c.typing.wpm} words a minute</b> with {c.typing.accuracy}% accuracy.
                </>
              ) : (
                <>
                  For successfully completing the {c.weeks ? `${c.weeks}-week ` : ''}
                  <b className="text-ink">{c.course}</b> programme at {c.issuedBy}, including the final project and the final test.
                </>
              )}
            </p>

            {/* Signature, seal and dates. */}
            <div className={`mt-auto flex items-end ${c.academic ? 'gap-[2.2cqw]' : 'gap-[3cqw]'}`}>
              <Signer image="/team/signature-regan.png" name={SITE.founder.name} title={`${SITE.founder.role}, Jua Institute`} wide={!c.academic} />
              {c.academic && <Signer image={c.academic.signature} name={c.academic.name} title={c.academic.title} />}
              <Stamp office="academic" word="CERTIFIED" date={stampDate(c.at)} code={c.code} className={`${c.academic ? 'h-[9.5cqw] w-[9.5cqw]' : 'h-[11cqw] w-[11cqw]'} shrink-0 -rotate-6`} />
            </div>
            <div className="mt-[2.4cqw] space-y-[0.3cqw] text-[1.15cqw]">
              <p>
                <b className="text-tan">Date of issue:</b> {c.issued}
              </p>
              <p>
                <b className="text-tan">{c.typing ? 'Test passed on' : 'Programme completion date'}:</b> {c.completed}
              </p>
              <p className="pt-[0.5cqw] text-ink/60">
                Scan the QR code or visit <b className="text-ink">{c.verify}</b> to check this certificate.
              </p>
            </div>
          </div>

          {/* The QR code, set into the sun panel. */}
          <div className="absolute bottom-[5cqw] right-[5cqw] rounded-[1cqw] bg-white p-[1cqw] shadow-lg">
            <Qr text={`https://${c.verify}`} className="h-[12cqw] w-[12cqw]" />
            <p className="mt-[0.5cqw] text-center font-mono text-[0.95cqw] font-semibold text-ink">{c.code}</p>
          </div>
        </article>
        <CertificateActions name={c.name} title={c.title} />
      </div>
    </main>
  );
}
