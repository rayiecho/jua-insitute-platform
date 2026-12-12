import { LogoMark } from '@/components/brand/Logo';
import { Qr } from '@/components/portal/Qr';
import { AppRuntime } from '@/components/app/AppRuntime';
import { InstallPanel } from '@/components/app/InstallApp';
import { APP_METADATA, APP_VIEWPORT } from '@/lib/app-meta';
import { APP_ORIGIN } from '@/lib/supabase/cookie-domain';

export const metadata = { ...APP_METADATA, title: 'Get the Jua app', description: 'Install the Jua learning app on your phone or computer: one tap, no app store, works offline.' };
export const viewport = APP_VIEWPORT;

/** Download the Jua learning app: one tap where possible, simple steps elsewhere, and a QR code for phones. */
export default function InstallPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-card">
      <AppRuntime />
      <section className="bg-ink px-4 pb-14 pt-12 text-white sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <span className="flex h-24 w-24 items-center justify-center rounded-[1.6rem] bg-[#17140F] shadow-2xl ring-1 ring-white/10">
            <LogoMark className="h-16 w-16" />
          </span>
          <h1 className="mt-6 font-serif text-4xl font-semibold sm:text-5xl">Get the Jua app</h1>
          <p className="mt-3 max-w-xl text-lg text-white/75">Your lessons, the AI tutor, live classes and your mission, on your phone or computer. Free, small, and it keeps working without internet.</p>
        </div>
      </section>
      <section className="mx-auto grid w-full max-w-4xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <InstallPanel />
        <aside className="rounded-3xl bg-white p-6 text-center ring-1 ring-border">
          <p className="font-semibold text-ink">On a computer? Scan this with your phone</p>
          <Qr text={`${APP_ORIGIN}/install`} className="mx-auto mt-4 h-44 w-44" />
          <p className="mt-3 break-all text-sm text-ink/60">elearn.juainstitute.tech/install</p>
        </aside>
      </section>
    </main>
  );
}
