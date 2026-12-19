/**
 * Public website copy, from the Website Content Brief (2026-11-28).
 *
 * Anything the brief marks [confirm] lives in CONFIRM below and is NOT shown
 * on the site until Regan confirms it: set `show: true` (and fix the value if
 * needed) and it appears everywhere it is used. Nothing unconfirmed goes live.
 */

export const CONFIRM = {
  // Confirmed by Regan on 2026-11-28.
  vision: {
    show: true,
    text: 'A rural Africa where the village you are born in no longer decides what you can learn.',
  },
  // The institute's own inbox (Cloudflare Email Routing forwards it to staff). No personal contacts on the site.
  email: { show: true, value: 'info@juainstitute.tech' },
  phone: { show: false, value: '', whatsapp: '' },
  hubHours: { show: false, value: '' },
  /** Exact map pin for the Ogwedhi hub. Until confirmed, the map shows the Muhoroni area without a pin. */
  hubPin: { show: false, lat: -0.158, lng: 35.198 },
  voiceTutorPrice: { show: true, value: 'about $2 a month' },
  campus: { show: true, text: 'A permanent Jua campus is being explored.' },
  ageRange: { show: false, value: '' },
  sponsorshipAmounts: { show: false, value: '' },
  // Confirmed by Regan on 2026-12-02.
  socials: { show: true, links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com/company/juainstitute' }] as { label: string; href: string }[] },
  team: { show: false, members: [] as { name: string; role: string; photo?: string }[] },
  /** The subjects learners study at the hub: the brief's general wording is shown; the course library below it is the real app. */
  subjects: { show: false, value: '' },
};

export const SITE = {
  name: 'Jua Institute',
  founder: { name: 'Regan Ayiecho', role: 'Founder & CEO', url: 'https://rayiecho.github.io/', photo: '/team/regan-ayiecho.jpg', email: 'regan@juainstitute.tech' },
  cofounder: { name: 'Reagan Ouma', role: 'Co-founder & Head of Admissions', url: 'https://www.linkedin.com/in/reagan-ouma-9a8513433', photo: '/team/reagan-ouma.jpg' },
  tagline: 'Learning that reaches every village.',
  description:
    'Jua Institute brings AI-tutored learning to rural Kenya. No trip to town, no internet bundle, no laptop of your own.',
  hub: {
    name: 'Ogwedhi',
    location: "Ogwedhi village, Nyang'oma location, Muhoroni sub-county, Kisumu County, Kenya",
    shortLocation: 'Ogwedhi village, Muhoroni, Kisumu County, Kenya',
    computers: 4,
    learnersPerDay: '20 to 40',
    sessionMinutes: 15,
    cost: 'Learners at this hub join the Jua Programme: US$50 for 3 months, with scholarships available.',
  },
};

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/programs', label: 'Programs' },
  { href: '/hubs', label: 'Hubs' },
  { href: '/get-involved', label: 'Get involved' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

export const PROBLEMS = [
  { title: 'No device', text: 'Few rural homes own a computer, so most young people have never used one for learning.' },
  { title: 'No data', text: 'Internet bundles cost money that families need for food and school fees.' },
  { title: 'Too far', text: 'Digital hubs sit in towns and expect learners to bring their own laptop.' },
];

export const STEPS = [
  { title: 'Walk in', text: 'Learners come to a Jua hub in their own village.' },
  { title: 'Log in', text: 'They use the Jua learning app on our computers, in short 15-minute sessions.' },
  { title: 'Learn with an AI tutor', text: "The tutor explains, asks questions and adjusts to each learner's pace, including live classes." },
  { title: 'Grow', text: 'Learners build digital and study skills they can use in school, work and business.' },
];

export const NUMBERS = [
  { value: '50+', label: 'learners at the hub' },
  { value: '10+', label: 'learners online' },
  { value: '2+', label: 'communities impacted' },
  { value: '4', label: 'computers at our first hub' },
  { value: '1', label: 'village hub, and growing' },
];

export const BELIEFS = [
  'Talent is everywhere. Opportunity should be too.',
  'Learning should come to people, not the other way round.',
  'Technology should be simple, working on shared computers and basic phones.',
  'Communities lead. Jua hubs belong to the villages they serve.',
];

export const FAQS = [
  {
    q: 'What is Jua Institute?',
    a: 'Jua brings AI-tutored learning to rural villages in Kenya, through hubs with computers and, soon, a voice tutor on basic phones.',
  },
  { q: 'What does "Jua" mean?', a: '"Jua" means "sun" in Swahili. Like the sun, learning should reach everyone, wherever they live.' },
  {
    q: 'Who can learn at a Jua hub?',
    a: 'Anyone in the community, from school pupils to school leavers and adults who want digital skills.',
  },
  {
    q: 'How much does it cost?',
    a: 'The Jua Programme fee is US$50 (about KSh 6,500) for the full 3 months: classes, the platform, the AI tutor, mentoring and your certificate. Each cohort of 100 includes 30 Jua Foundation Full Scholarships, 40 at 80% and 20 at 50%, and 10 self-sponsored places. Apply at /apply.',
  },
  {
    q: 'Do I need my own phone, laptop or internet?',
    a: 'No. Hubs provide the computers and connection. The coming voice tutor will work on basic phones.',
  },
  {
    q: 'How does the AI tutor work?',
    a: "The tutor explains topics, asks questions, checks answers and adapts to each learner's pace. Facilitators at the hub support learners too.",
  },
  { q: 'How can my village get a Jua hub?', a: "Tell us about your community on the Hubs page, and we'll get in touch." },
  { q: 'How can I support Jua?', a: 'Partner, sponsor, volunteer or donate equipment. See the Get involved page.' },
];

export const HELP_OPTIONS = [
  { value: 'partner', label: 'Partner with us (NGO, school, county government)' },
  { value: 'sponsor', label: 'Sponsor learners or a hub' },
  { value: 'volunteer', label: 'Volunteer or facilitate' },
  { value: 'company', label: 'Donate equipment or offer internships' },
  { value: 'other', label: 'Something else' },
];
