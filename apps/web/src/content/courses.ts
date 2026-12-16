/**
 * How courses appear on the public site (Programs page, llms.txt). Any course made live in the
 * database shows automatically, in this order; courses not listed here come after them with a
 * drawn cover until real artwork is added below.
 */
export type CourseLook = {
  slug: string;
  anchor: string;
  step: string;
  /** Icon on the Programs hero (components/site/blocks.tsx Icon). */
  icon: string;
  /** One line for the Programs hero. */
  short: string;
  cover: string | null;
  coverAlt: string;
  weekCovers: Record<number, string>;
  later: string;
};

export const COURSE_PATH: CourseLook[] = [
  {
    slug: 'it-program',
    anchor: 'it-fundamentals',
    step: 'Start here',
    icon: 'laptop',
    short: 'From your first click to confident computer use',
    cover: '/programs/it/cover.webp',
    coverAlt: 'Learners of all ages at a Jua hub, working on computers while a facilitator helps',
    weekCovers: { 1: '/programs/it/week-01.webp', 2: '/programs/it/week-02.webp', 3: '/programs/it/week-03.webp', 4: '/programs/it/week-04.webp', 5: '/programs/it/week-05.webp', 6: '/programs/it/week-06.webp' },
    later: '',
  },
  {
    slug: 'google-workspace',
    anchor: 'google-workspace',
    step: 'For work',
    icon: 'mail',
    short: 'Docs, Sheets, Gmail and Drive, the tools of work',
    cover: '/programs/gws/cover.webp',
    coverAlt: 'A young woman writing her CV at a Jua hub computer while a facilitator smiles beside her',
    weekCovers: {},
    later: '',
  },
  { slug: 'web-basics', anchor: 'web-basics', step: 'Build websites', icon: 'globe', short: 'Build a website and put it online', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'phones-money-safety', anchor: 'phones-money-safety', step: 'Everyday skills', icon: 'phone', short: 'Your phone, mobile money and staying safe', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'ai-everyday-life', anchor: 'ai-everyday-life', step: 'Everyday skills', icon: 'tutor', short: 'Use AI to help with work, study and life', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'english-level-1', anchor: 'english-level-1', step: 'Language · Online', icon: 'users', short: 'Listen, speak, read and write with confidence', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'digital-marketing-business', anchor: 'digital-marketing', step: 'Earn · Business', icon: 'phone', short: 'Market a real business on WhatsApp, Facebook, Instagram and TikTok', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'data-basics-spreadsheets', anchor: 'data-basics', step: 'Data · Level 1', icon: 'grid', short: 'Spreadsheets, formulas, cleaning data and your first charts', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'data-collection-visualisation', anchor: 'data-collection', step: 'Data · Level 2', icon: 'grid', short: 'Surveys, clean data, pivot tables and dashboards', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'entrepreneurship-basics', anchor: 'entrepreneurship', step: 'Earn · Business', icon: 'grow', short: 'Turn a problem around you into a tested business idea', cover: null, coverAlt: '', weekCovers: {}, later: '' },
];

/** The look for any course: its entry above, or a sensible default for a new course. */
export function courseLook(slug: string, index: number): CourseLook {
  return COURSE_PATH.find((c) => c.slug === slug) ?? { slug, anchor: slug, step: 'Programme', icon: 'compass', short: '', cover: null, coverAlt: '', weekCovers: {}, later: '' };
}

/** Live courses in path order: listed ones first, then the rest by title. */
export function orderCourses<T extends { slug: string | null; title: string }>(rows: T[]): T[] {
  const rank = (s: string | null) => {
    const i = COURSE_PATH.findIndex((c) => c.slug === s);
    return i < 0 ? COURSE_PATH.length : i;
  };
  return [...rows].sort((a, b) => rank(a.slug) - rank(b.slug) || a.title.localeCompare(b.title));
}
