import { CONFIRM, FAQS, SITE } from '@/content/site';

/** The one address search engines and AI assistants should know Jua by. */
export const SITE_URL = 'https://juainstitute.tech';

/** Public pages, for the sitemap and llms.txt. */
export const PUBLIC_PAGES: { path: string; title: string; about: string; priority: number }[] = [
  { path: '/', title: 'Jua Institute', about: 'AI-tutored learning hubs in rural Kenya: what Jua is, how a hub works, and how to join.', priority: 1 },
  { path: '/about', title: 'Our story', about: 'Why Jua exists, our founder Regan Ayiecho, our mission and vision, and the intro video.', priority: 0.9 },
  { path: '/programs', title: 'Programs', about: 'All courses: IT Fundamentals, Google Workspace, Web Basics, Phones, Money and Safety Online, AI for Everyday Life and English Level 1, week by week.', priority: 0.9 },
  { path: '/hubs', title: 'Hubs', about: 'Our first hub in Ogwedhi village, Muhoroni, Kisumu County, and how a village can get a Jua hub.', priority: 0.8 },
  { path: '/support', title: "Build Jua's Headquarters", about: 'The plan and full budget for Jua Institute headquarters near Muhoroni, and how to contribute.', priority: 0.9 },
  { path: '/get-involved', title: 'Get involved', about: 'Partner, sponsor, volunteer or donate equipment.', priority: 0.7 },
  { path: '/programme', title: 'The Jua Programme', about: 'Apply for Cohort 1 (starts 1 February 2027, applications close 15 January 2027): a 3-month programme of digital skills, live classes, an AI tutor and a mentored mission project. US$50, with Jua Foundation Scholarships for 90 of 100 places.', priority: 0.95 },
  { path: '/financial-aid', title: 'Jua Foundation Scholarships', about: 'One US$50 Jua fee opens every course, paid at once or in 3 parts, with the first 2 weeks free. Jua Foundation Scholarships cover all, 80% or 50% of the fee.', priority: 0.8 },
  { path: '/careers', title: 'Careers', about: 'Open roles: Digital Marketing Lead (commission or volunteer, online), Curriculum & Quality Lead (online) and Hub Coordinator & Facilitator (Ogwedhi hub and online), all part-time.', priority: 0.8 },
  { path: '/apply', title: 'Volunteer', about: 'Always open: volunteer and stipend facilitators, mentors, coaches and social media managers, online or at a hub.', priority: 0.8 },
  { path: '/faq', title: 'FAQ', about: 'Answers about who can learn, cost, the AI tutor and getting a hub.', priority: 0.7 },
  { path: '/contact', title: 'Contact', about: 'How to reach Jua Institute.', priority: 0.6 },
];

const ORG_ID = `${SITE_URL}/#organization`;

/** Schema.org facts about Jua Institute, read by Google and by AI assistants. */
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'EducationalOrganization',
        '@id': ORG_ID,
        name: 'Jua Institute',
        alternateName: ['Jua', 'Jua Institute Kenya'],
        url: SITE_URL,
        logo: `${SITE_URL}/brand/jua-logo.jpg`,
        image: `${SITE_URL}/brand/jua-logo.jpg`,
        slogan: SITE.tagline,
        description:
          'Jua Institute brings AI-tutored learning to rural villages in Kenya. Its first hub, in Ogwedhi village, Muhoroni, Kisumu County, has computers, the Jua learning app and an AI tutor, so learners need no laptop or internet bundle of their own.',
        foundingLocation: { '@type': 'Place', name: 'Ogwedhi, Muhoroni, Kisumu County, Kenya' },
        address: { '@type': 'PostalAddress', addressLocality: 'Ogwedhi, Muhoroni', addressRegion: 'Kisumu County', addressCountry: 'KE' },
        areaServed: [{ '@type': 'Country', name: 'Kenya' }, { '@type': 'Continent', name: 'Africa' }],
        founder: { '@type': 'Person', name: SITE.founder.name, url: SITE.founder.url, alumniOf: { '@type': 'CollegeOrUniversity', name: 'African Leadership University' } },
        ...(CONFIRM.email.show ? { email: CONFIRM.email.value, contactPoint: { '@type': 'ContactPoint', contactType: 'general enquiries', email: CONFIRM.email.value, availableLanguage: ['English', 'Swahili'] } } : {}),
        knowsAbout: ['digital literacy', 'computer skills', 'Google Workspace', 'AI tutoring', 'rural education', 'Kenya'],
        sameAs: [...(CONFIRM.socials.show ? CONFIRM.socials.links.map((l) => l.href) : [])],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Jua Institute',
        publisher: { '@id': ORG_ID },
        inLanguage: 'en',
      },
    ],
  };
}

export function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function courseJsonLd(c: { slug: string; title: string; description: string | null; weeks: number }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: c.title,
    description: c.description ?? c.title,
    url: `${SITE_URL}/programs/${c.slug}`,
    provider: { '@id': ORG_ID, '@type': 'EducationalOrganization', name: 'Jua Institute', url: SITE_URL },
    inLanguage: 'en',
    educationalLevel: 'Beginner',
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: ['Onsite', 'Online'], courseWorkload: `P${c.weeks}W`, location: SITE.hub.shortLocation },
  };
}

/** Renders a JSON-LD script tag. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
