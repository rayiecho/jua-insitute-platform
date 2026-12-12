import { LogoMark } from '@/components/brand/Logo';
import { Stamp, stampDate, type Office } from '@/components/portal/Stamp';
import { Qr } from '@/components/portal/Qr';
import { SITE } from '@/content/site';
import type { Signatory } from '@/lib/portal/signatory';

/** An A4 Jua document: letterhead, signatures, stamp and a verification code. */
export function Paper({ office, stamp, word, code, at, signers = [], children }: { office: string; stamp: Office; word: string; code: string; at: string; signers?: Signatory[]; children: React.ReactNode }) {
  return (
    <article data-sheet className="mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col bg-white p-[14mm] text-[15px] leading-relaxed text-ink shadow-xl print:min-h-[296mm] print:shadow-none">
      <header className="flex items-center gap-4 border-b-4 border-gold pb-5">
        <LogoMark className="h-16 w-16" />
        <div className="flex-1">
          <p className="font-serif text-2xl font-bold tracking-wide">JUA INSTITUTE</p>
          <p className="text-sm text-ink/65">{SITE.tagline}</p>
        </div>
        <div className="text-right text-xs leading-relaxed text-ink/65">
          <p className="font-semibold text-ink">{office}</p>
          <p>{SITE.hub.shortLocation}</p>
          <p>info@juainstitute.tech · juainstitute.tech</p>
        </div>
      </header>
      <div className="flex-1 py-5">{children}</div>
      <div className="flex break-inside-avoid items-end justify-between gap-6">
        {/* The people set to sign this document at /admin/certificates; a plain line when nobody is set. */}
        <div>
          {signers.length ? (
            <div className="flex gap-8">
              {signers.map((s) => (
                <div key={s.id} className="w-52">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.signature} alt={`Signature of ${s.name}`} className="mb-[-6px] h-16 max-w-full object-contain object-left" />
                  <div className="border-t border-ink pt-1 text-sm font-semibold">{s.name}</div>
                  <p className="text-xs text-ink/65">{s.title}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="w-56 border-t border-ink pt-1 text-sm font-semibold">{office}</div>
          )}
          <p className="mt-1 text-sm text-ink/65">For and on behalf of Jua Institute</p>
        </div>
        <Stamp office={stamp} word={word} date={stampDate(at)} code={code} className="h-40 w-40" />
      </div>
      <footer className="mt-4 flex items-center justify-center gap-4 border-t border-border pt-3 text-xs text-ink/55">
        <Qr text={`https://juainstitute.tech/verify/${code}`} className="h-16 w-16" />
        <span>
          Document code <b className="font-mono text-ink">{code}</b>
          <br />
          Scan, or check it at juainstitute.tech/verify/{code}
        </span>
      </footer>
    </article>
  );
}
