import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { SignOutButton } from '@/components/dashboard/SignOutButton';
import { COHORT } from '@/content/programme';
import { offerUrl } from '@/lib/programme';
import type { GateApp } from '@/lib/learnerGate';

/** What a signed-in person who is not (yet) admitted sees instead of the learning app. */
const STATUS: Record<string, { title: string; text: string; offer?: boolean }> = {
  received: { title: 'We have your application.', text: 'We are reviewing it now. Your decision reaches you by email within 24–72 hours.' },
  reviewing: { title: 'Your application is being reviewed.', text: 'Your decision reaches you by email within 24–72 hours.' },
  shortlisted: { title: 'You are shortlisted.', text: 'We may call you for a short conversation. Your decision reaches you by email.' },
  offered: { title: 'You have an offer!', text: 'Accept your place to continue. Your learning space opens as soon as you are admitted.', offer: true },
  awaiting_payment: { title: 'One step left: your payment.', text: 'Pay to confirm your place. Your learning space opens as soon as your payment is confirmed.', offer: true },
  waitlisted: { title: 'You are on the waiting list.', text: 'We will email you if a place opens.' },
};

export function LearnGate({ app }: { app: GateApp }) {
  const s = app ? STATUS[app.status] : null;
  return (
    <div className="flex min-h-screen flex-col bg-[#f6f2ea]">
      <header className="flex items-center gap-4 bg-ink px-5 py-4 sm:px-10">
        <Link href="https://juainstitute.tech">
          <Logo light />
        </Link>
        <div className="ml-auto w-28">
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-tan">The Jua learning space</p>
        {s ? (
          <>
            <h1 className="mt-3 font-serif text-4xl font-semibold text-ink">{s.title}</h1>
            <p className="mt-3 text-lg text-ink/70">{s.text}</p>
            {s.offer && app && (
              <a href={offerUrl(app.token)} className="mx-auto mt-8 rounded-full bg-gold px-8 py-3.5 font-semibold text-ink">
                Open my offer →
              </a>
            )}
          </>
        ) : (
          <>
            <h1 className="mt-3 font-serif text-4xl font-semibold text-ink">Your learning space opens when you are admitted.</h1>
            <p className="mt-3 text-lg text-ink/70">
              Learning at Jua is for admitted learners of the Jua Programme. Apply for {COHORT.name} 2027: it starts on {COHORT.startsLabel}.
            </p>
            <Link href="https://juainstitute.tech/apply" className="mx-auto mt-8 rounded-full bg-gold px-8 py-3.5 font-semibold text-ink">
              Apply for {COHORT.name} 2027 →
            </Link>
          </>
        )}
        <p className="mt-10 text-sm text-ink/50">
          Questions? Write to{' '}
          <a href="mailto:info@juainstitute.tech" className="font-semibold text-tan">
            info@juainstitute.tech
          </a>
        </p>
      </main>
    </div>
  );
}
