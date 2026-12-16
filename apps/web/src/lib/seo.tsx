import { FAQS, SITE } from '@/content/site';

/** The one address search engines and AI assistants should know Jua by. */
export const SITE_URL = 'https://juainstitute.tech';

/** Public pages, for the sitemap and llms.txt. */
export const PUBLIC_PAGES: { path: string; title: string; about: string; priority: number }[] = [
  { path: '/', title: 'Jua Institute', about: 'AI-tutored learning hubs in rural Kenya: what Jua is, how a hub works, and how to join.', priority: 1 },
  { path: '/about', title: 'Our story', about: 'Why Jua exists, our founder Regan Ayiecho, our mission and vision, and the intro video.', priority: 0.9 },
  { path: '/programs', title: 'Programs', about: 'All courses: IT Fundamentals, Google Workspace, Web Basics, Phones, Money and Safety Online, AI for Everyday Life, English Level 1, Digital Marketing & Social Media for Business, and Entrepreneurship & Business Basics, week by week.', priority: 0.9 },
  { path: '/hubs', title: 'Hubs', about: 'Our first hub in Ogwedhi village, Muhoroni, Kisumu County, and how a village can get a Jua hub.', priority: 0.8 },
  { path: '/support', title: "Build Jua's Headquarters", about: 'The plan and full budget for Jua Institute headquarters near Muhoroni, and how to contribute.', priority: 0.9 },
  { path: '/get-involved', title: 'Get involved', about: 'Partner, sponsor, volunteer or donate equipment.', priority: 0.7 },
  { path: '/apply', title: 'The Jua Programme', about: 'Apply for Cohort 1 (starts 1 February 2027, applications close 15 January 2027): a 3-month programme of digital skills, live classes, an AI tutor, and a mission project supported by experienced mentors and coaches. US$50, with Jua Foundation Scholarships for 90 of 100 places.', priority: 0.95 },
  { path: '/scholarships', title: 'Jua Foundation Scholarships', about: 'Fees and financial aid for the Jua Programme: US$50 for 3 months, with full, 80% and 50% Jua Foundation Scholarships; who they are for and how to apply.', priority: 0.85 },
  { path: '/careers', title: 'Careers', about: 'Open roles: Digital Marketing Lead (commission or volunteer, online), Curriculum & Quality Lead (online), Hub Coordinator (Ogwedhi hub) and Facilitator (Ogwedhi hub and online), all part-time; paid, volunteer or internship.', priority: 0.8 },
  { path: '/volunteer', title: 'Volunteer', about: 'Always open: volunteer and stipend facilitators, mentors, coaches and social media managers, online or at a hub.', priority: 0.8 },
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
          'Jua Institute runs the Jua Programme: 3-month cohorts that give young Africans practical digital skills, a mission project supported by experienced mentors and coaches, and connections to scholarships, funders and opportunities, with live classes, facilitators and an AI tutor. Its first hub is in Ogwedhi village, Muhoroni, Kisumu County, Kenya.',
        foundingLocation: { '@type': 'Place', name: 'Ogwedhi, Muhoroni, Kisumu County, Kenya' },
        address: { '@type': 'PostalAddress', streetAddress: 'Ogwedhi', addressLocality: 'Muhoroni', addressRegion: 'Kisumu County', addressCountry: 'KE' },
        areaServed: [{ '@type': 'Country', name: 'Kenya' }, { '@type': 'Continent', name: 'Africa' }],
        founder: { '@type': 'Person', name: SITE.founder.name, url: SITE.founder.url, alumniOf: { '@type': 'CollegeOrUniversity', name: 'African Leadership University' } },
        email: 'info@juainstitute.tech',
        contactPoint: { '@type': 'ContactPoint', contactType: 'general enquiries', email: 'info@juainstitute.tech', availableLanguage: ['English', 'Swahili'] },
        knowsAbout: ['digital literacy', 'computer skills', 'Google Workspace', 'AI tutoring', 'rural education', 'Kenya'],
        sameAs: ['https://www.linkedin.com/company/juainstitute'],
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
