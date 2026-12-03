import Link from 'next/link';
import { LegalPage, Ul, type LegalSection } from '@/components/site/Legal';
import { CONFIRM } from '@/content/site';

export const metadata = {
  title: 'Terms of Use',
  description: 'The terms for learning with Jua Institute: your account, courses and certificates, live classes with the AI tutor, learning at a Jua hub, and acceptable use.',
  alternates: { canonical: '/terms' },
};

const link = (href: string, text: string) => (
  <Link href={href} className="font-semibold text-tan underline underline-offset-2 hover:text-ink">
    {text}
  </Link>
);

const SECTIONS: LegalSection[] = [
  {
    id: 'about',
    title: 'About these terms',
    body: (
      <>
        <p>
          These terms are the agreement between you and Jua Institute (&quot;Jua&quot;, &quot;we&quot;, &quot;us&quot;) when you use our website, our learning app, our live classes or a Jua
          hub. By creating an account or learning with us, you agree to them.
        </p>
        <p>Our {link('/privacy', 'Privacy Policy')} explains how we handle your information, and is part of these terms.</p>
      </>
    ),
  },
  {
    id: 'who-can-use',
    title: 'Who can learn with Jua',
    body: (
      <p>
        Everyone is welcome: school pupils, school leavers and adults. If you are under 18, you need permission from a parent or guardian. At a hub, our facilitators may set times and simple
        rules so that everyone gets a fair turn on the computers.
      </p>
    ),
  },
  {
    id: 'account',
    title: 'Your account',
    body: (
      <Ul
        items={[
          'Use your real name, so your progress and certificate are truly yours.',
          'Keep your sign-in private. Do not share your account; each learner has their own.',
          'On a shared computer, always sign out when you finish.',
          'Tell us straight away if you think someone else has used your account.',
        ]}
      />
    ),
  },
  {
    id: 'courses',
    title: 'Courses and certificates',
    body: (
      <>
        <p>
          Each course has lessons with short videos, practice, quizzes and an AI tutor, and ends with a final project and test. We keep improving our lessons, so content and order may change over
          time.
        </p>
        <p>
          A certificate is issued when you meet the requirements shown in the final lesson. Each certificate has its own page and code so that anyone can check it is real. We may cancel a
          certificate that was earned dishonestly, for example by someone else doing the work.
        </p>
      </>
    ),
  },
  {
    id: 'ai-tutor',
    title: 'Live classes and the AI tutor',
    body: (
      <>
        <p>
          The AI tutor is a computer program that explains, asks questions and gives feedback. It is a helpful guide, but it can make mistakes. It does not give professional advice (medical,
          legal or financial). Check important facts with a facilitator.
        </p>
        <p>In live classes, other learners can hear you. Be kind and respectful, take turns, and keep your microphone off when you are not speaking.</p>
      </>
    ),
  },
  {
    id: 'hubs',
    title: 'Learning at a Jua hub',
    body: (
      <Ul
        items={[
          'Treat the computers and furniture with care. Keep food and drinks away from them.',
          'Do not install programs, change settings or plug in flash disks without a facilitator’s permission.',
          'Follow the facilitators’ guidance and the hub’s opening times.',
          'Respect other learners and the community that hosts the hub.',
        ]}
      />
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: (
      <>
        <p>When you use Jua, do not:</p>
        <Ul
          items={[
            'change, copy or forge a Jua certificate, letter, receipt, student ID or stamp;',
            'cheat on tests, or submit someone else’s work as your own;',
            'bully, insult or harass anyone, including in live classes, bookings and the community;',
            'share anything illegal, violent, sexual or hateful;',
            'share other people’s private information without their permission;',
            'try to break, overload or get around the security of our app;',
            'use the AI tutor to create harmful content, or to trick or harm others.',
          ]}
        />
        <p>If someone breaks these rules, we may pause or close their account.</p>
      </>
    ),
  },
  {
    id: 'your-work',
    title: 'Your work',
    body: (
      <p>
        What you write and make in your lessons belongs to you. You allow us to store it and show it to you, your facilitators and the AI tutor, so we can give you feedback. We will only use
        examples of learners&apos; work in public with their permission, or with names and personal details removed.
      </p>
    ),
  },
  {
    id: 'our-content',
    title: 'Our content',
    body: (
      <p>
        Our lessons, videos, pictures, practice activities and app belong to Jua Institute. You may use them for your own learning, and share links to our website. Please do not copy, sell or
        republish them without our written permission.
      </p>
    ),
  },
  {
    id: 'fees',
    title: 'Fees and contributions',
    body: (
      <>
        <p>
          If a course or hub charges a fee, we will tell you the amount clearly before you pay, and you can always ask about sponsored seats for learners who cannot pay.
        </p>
        <p>Contributions to our headquarters are explained on our {link('/support', "Build Jua's Headquarters")} page, and are used only for the purpose described there.</p>
      </>
    ),
  },
  {
    id: 'availability',
    title: 'When things do not work',
    body: (
      <p>
        We work hard to keep Jua running, but power cuts, internet problems or maintenance can interrupt lessons and live classes. We cannot promise that the service will always be available or
        free of errors. Your saved progress is kept safe when this happens.
      </p>
    ),
  },
  {
    id: 'ending',
    title: 'Ending your account',
    body: (
      <p>
        You can stop learning at any time, and ask us to delete your account. We may pause or close an account that breaks these terms, and we will tell you why unless the law prevents it.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'Our responsibility',
    body: (
      <p>
        Jua is provided to help you learn. As far as the law allows, we are not responsible for losses that come from using, or not being able to use, the app, the AI tutor or a hub. Nothing in
        these terms removes rights you have under Kenyan law that cannot be removed.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'Law and changes',
    body: (
      <>
        <p>These terms are governed by the laws of Kenya.</p>
        <p>If we change these terms, we will update the date at the top of this page, and tell learners about important changes in the app or by email.</p>
        {CONFIRM.email.show && (
          <p>
            Questions? Email{' '}
            <a href={`mailto:${CONFIRM.email.value}`} className="font-semibold text-tan underline underline-offset-2 hover:text-ink">
              {CONFIRM.email.value}
            </a>
            .
          </p>
        )}
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms of Use"
      title="Learning together, fairly and safely."
      intro="The simple rules for learning with Jua Institute, online and at our hubs."
      updated="3 December 2026"
      summary={[
        'Your account and your work are yours. Keep your sign-in private.',
        'Be kind in live classes, and care for the hub computers.',
        'The AI tutor helps you learn, but can make mistakes.',
        'Certificates are earned honestly, and anyone can check they are real.',
      ]}
      sections={SECTIONS}
      other={{ href: '/privacy', label: 'Read our Privacy Policy' }}
    />
  );
}
