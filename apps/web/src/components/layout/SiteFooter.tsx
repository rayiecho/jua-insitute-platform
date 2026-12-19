import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { CONFIRM, NAV, SITE } from '@/content/site';

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr] lg:px-8">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs font-serif text-xl leading-snug text-white/90">{SITE.tagline}</p>
          <p className="mt-3 text-sm text-white/55">{SITE.hub.shortLocation}</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-white/70 content-start">
          {[...NAV, { href: '/apply#apply', label: 'Apply for Cohort 1' }, { href: '/scholarships', label: 'Scholarships' }, { href: '/careers', label: 'Careers' }, { href: '/volunteer', label: 'Volunteer' }, { href: '/support', label: "Build Jua's Headquarters" }].map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="text-sm text-white/70 space-y-2">
          {/* No public learner login for now: admitted learners get the sign-in link by email. */}
          <p>
            <Link href="/support" className="font-semibold text-gold hover:text-white">
              Help build Jua&apos;s headquarters →
            </Link>
          </p>
          {CONFIRM.email.show && (
            <p>
              <a href={`mailto:${CONFIRM.email.value}`} className="hover:text-white">
                {CONFIRM.email.value}
              </a>
            </p>
          )}
          {CONFIRM.phone.show && <p>{CONFIRM.phone.value}</p>}
          {CONFIRM.socials.show && (
            <div className="flex gap-3">
              {CONFIRM.socials.links.map((s) => (
                <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="hover:text-white">
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-white/45 sm:px-6 lg:px-8">
          <span>
            Jua Institute · Founded by{' '}
            <a href={SITE.founder.url} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-2 hover:text-white">
              {SITE.founder.name}
            </a>{' '}
            (
            <a href={`mailto:${SITE.founder.email}`} className="underline decoration-white/30 underline-offset-2 hover:text-white">
              {SITE.founder.email}
            </a>
            ) · Ogwedhi, Kisumu County, Kenya · © {new Date().getFullYear()} · Powered By Jua Foundation Scholarship
          </span>
          <span className="flex gap-5">
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
