import { LegalPage, LegalTable, Ul, type LegalSection } from '@/components/site/Legal';
import { CONFIRM } from '@/content/site';

export const metadata = {
  title: 'Privacy Policy',
  description: 'How Jua Institute collects, uses and protects your information when you learn at a Jua hub or online, in line with the Kenya Data Protection Act, 2019.',
  alternates: { canonical: '/privacy' },
};

const EMAIL = CONFIRM.email.value;
const mail = (
  <a href={`mailto:${EMAIL}`} className="font-semibold text-tan underline underline-offset-2 hover:text-ink">
    {EMAIL}
  </a>
);

const SECTIONS: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    body: (
      <>
        <p>
          Jua Institute (&quot;Jua&quot;, &quot;we&quot;, &quot;us&quot;) brings AI-tutored learning to rural villages in Kenya, through learning hubs (our first is in Ogwedhi village, Muhoroni,
          Kisumu County) and through our learning app at juainstitute.tech.
        </p>
        <p>
          We decide how your information is used, so we are responsible for it under the Kenya Data Protection Act, 2019. This policy covers our website, our learning app, our live classes and our
          hubs.
        </p>
      </>
    ),
  },
  {
    id: 'what-we-collect',
    title: 'What we collect',
    body: (
      <>
        <p>We only collect what we need to teach you and to run Jua.</p>
        <LegalTable
          head={['Information', 'Examples', 'Why']}
          rows={[
            ['Your account', 'Name, email address, and your Google account name if you sign in with Google', 'To give you your own account and keep your progress'],
            ['Joining a course', 'Education level, time you can give each week, interests, starting-test answers', 'To start you at the right level'],
            ['Your learning', 'Lessons finished, quiz and test answers, practice results (such as typing speed), project steps, work you submit, certificates', 'To show your progress, give feedback and issue certificates'],
            ['Live classes and the AI tutor', 'Your voice during a live class (processed live), questions you type to the tutor, short summaries of what a class covered', 'So the tutor can hear you, answer you and remember where you left off'],
            ['Your portal profile', 'Student number, phone, village or town, photo and CV, only if you add them', 'For your student ID, letters and CV'],
            ['Booking a facilitator', 'Your name, course, the topic and the time', 'So the facilitator can prepare and answer you'],
            ['Facilitator sessions', 'Your words as text, if you keep “Make written notes” ticked, and a report made from them by AI', 'So you can read the lesson again. Only you, your facilitator and Jua staff can open it. Your voice is not kept'],
            ['The learners’ community', 'Posts and answers you write', 'So learners can help each other. Others see your first name and one initial'],
            ['Support and fees', 'Complaints, our answers, and records of fees paid', 'To solve problems and give receipts'],
            ['Applying to join the team', 'Name, contacts, experience, reasons and any link you share', 'To review your application and reply'],
            ['Messages to us', 'Forms on our website, emails to our inbox, waitlist sign-ups', 'To reply to you'],
            ['Website visits', 'Pages visited, the site that sent you, and a random visitor number (not your name)', 'To see which pages help people, and improve them'],
          ]}
        />
        <p>We do not collect payment card details on our website, and we do not use advertising or tracking cookies.</p>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: 'How we use it',
    body: (
      <Ul
        items={[
          'To teach you: lessons, practice, the AI tutor, live classes and feedback on your work.',
          'To show your progress, from your starting test to your check-up and final test, and to issue your certificate.',
          'To send you messages about your learning, such as class times and course news. You can ask us to stop at any time.',
          'To reply when you write to us.',
          'To make our lessons better, by looking at which lessons and questions people find hard.',
          'To report our impact to partners and funders, using totals only (for example "40 learners finished week 4"), never your name without your permission.',
          'To keep Jua safe and working, and to stop misuse.',
        ]}
      />
    ),
  },
  {
    id: 'ai-and-live-classes',
    title: 'The AI tutor and live classes',
    body: (
      <>
        <p>
          During a live class, your microphone is streamed live to our voice service so the AI tutor can hear you and reply. Your voice is turned into text and answered in the moment. We do not keep
          recordings of your voice.
        </p>
        <p>
          Other learners in the same class can hear you, and the tutor may call on you by the name on your account. A short summary of what the class covered may be saved to your learner record,
          so the tutor can pick up where you left off next time.
        </p>
        <p>
          The AI tutor is a computer program. It can make mistakes, so check important facts with a facilitator. We do not allow the AI companies we use to train their own models on your lessons,
          answers or conversations, beyond what is needed to answer you at that moment.
        </p>
        <p>
          In a session with a facilitator, the facilitator may record the room to their own computer. They must ask first, and everyone in the room sees a red notice while it is on. Recordings may be
          used only for learning, and must not be published without your permission.
        </p>
      </>
    ),
  },
  {
    id: 'who-processes',
    title: 'Services that help us run Jua',
    body: (
      <>
        <p>We use a small number of trusted service providers. Each one handles only what it needs, on our instructions, and may not use your information for its own purposes.</p>
        <LegalTable
          head={['What they do', 'Provider']}
          rows={[
            ['Database and sign-in', 'Supabase'],
            ['Website hosting, security and email routing', 'Cloudflare'],
            ['Sign in with Google (if you choose it)', 'Google'],
            ['Live classes and facilitator sessions (voice and video)', 'LiveKit'],
            ['Speech to text and the tutor’s voice', 'Deepgram, Groq'],
            ['AI models for the tutor and feedback', 'Groq, OpenAI, Anthropic'],
            ['The tutor’s video face, when switched on', 'Simli'],
            ['Sending emails', 'Amazon Web Services'],
            ['Publishing our lesson videos', 'YouTube'],
          ]}
        />
      </>
    ),
  },
  {
    id: 'where-stored',
    title: 'Where your information is kept',
    body: (
      <p>
        Some of our providers store or process information outside Kenya, for example in Europe or the United States. When this happens we use providers that protect information to a standard
        required by the Kenya Data Protection Act, 2019, and we share only what is needed.
      </p>
    ),
  },
  {
    id: 'how-long',
    title: 'How long we keep it',
    body: (
      <Ul
        items={[
          'Your account and learning record: for as long as your account is open. If you ask us to delete it, we do so within 30 days.',
          'Certificates: kept so that anyone you share it with can check it is real, unless you ask us to remove it.',
          'Messages you send us, complaints and team applications: up to 2 years, then deleted.',
          'Fee records: for as long as the law requires.',
          'Session notes and reports: for as long as your account is open, or until you ask us to delete them.',
          'Website visit records: up to 12 months.',
          'We may keep a small amount for longer only where the law requires it.',
        ]}
      />
    ),
  },
  {
    id: 'certificates',
    title: 'Your certificate and documents',
    body: (
      <>
      <p>
        When you earn a certificate, it gets its own web page so you can print it and share it, and so an employer can check it is real. That page shows your name, the course, the date and a
        certificate code, and nothing else about you. It is not listed in search engines. Ask us if you want it taken down.
      </p>
      <p>
        Receipts, admission letters, transcripts and student IDs can be opened only by you. Each has a code. Anyone you give the code to can check it, and sees only your
        name, the kind of document and the date.
      </p>
      </>
    ),
  },
  {
    id: 'young-learners',
    title: 'Young learners',
    body: (
      <p>
        Many of our learners are young. Learners under 18 should have permission from a parent or guardian to use Jua, and at our hubs facilitators help them. A parent or guardian can ask to see,
        correct or delete a young learner&apos;s information at any time.
      </p>
    ),
  },
  {
    id: 'your-rights',
    title: 'Your rights',
    body: (
      <>
        <p>Under the Kenya Data Protection Act, 2019, you have the right to:</p>
        <Ul
          items={[
            'know what information we hold about you and how we use it;',
            'get a copy of it;',
            'have wrong information corrected;',
            'have your information deleted;',
            'object to how we use it, or ask us to stop sending you messages;',
            'receive your information in a form you can take elsewhere.',
          ]}
        />
        <p>
          To use any of these rights, email {mail}, or speak to a facilitator at your hub. We reply as soon as we can, and within 30 days. If you are not happy with our answer, you can complain
          to the{' '}
          <a href="https://www.odpc.go.ke" target="_blank" rel="noopener noreferrer" className="font-semibold text-tan underline underline-offset-2 hover:text-ink">
            Office of the Data Protection Commissioner
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Keeping it safe',
    body: (
      <p>
        Your information is stored with access limited to the Jua staff who need it, sent over encrypted connections, and protected by sign-in. Hub computers are shared, so always sign out when you
        finish. If something ever goes wrong with your information, we will tell you and the Data Protection Commissioner as the law requires.
      </p>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies',
    body: (
      <p>
        We use only the cookies needed to keep you signed in, and a random visitor number to count visits to our pages. We do not use advertising cookies, and we do not sell or share your
        information with advertisers.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: <p>If we change this policy, we will update the date at the top of this page, and for important changes we will tell learners in the app or by email.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy Policy"
      title="Your information, handled with care."
      intro="How Jua Institute collects, uses and protects your information, whether you learn at a Jua hub or online."
      updated="3 December 2026"
      summary={[
        'We collect only what we need to teach you and track your progress.',
        'We never sell your information or share it with advertisers.',
        'Your voice in live classes is answered in the moment, not recorded.',
        'You can see, correct or delete your information at any time.',
      ]}
      sections={SECTIONS}
      other={{ href: '/terms', label: 'Read our Terms of Use' }}
    />
  );
}

