/**
 * How courses appear on the public site (Programs page, llms.txt). Any course made live in the
 * database shows automatically, in this order; courses not listed here come after them with a
 * drawn cover until real artwork is added below.
 */
export type CourseLook = {
  slug: string;
  anchor: string;
  step: string;
  cover: string | null;
  coverAlt: string;
  weekCovers: Record<number, string>;
  later: string;
};

export const COURSE_PATH: CourseLook[] = [
  {
    slug: 'it-program',
    anchor: 'it-fundamentals',
    step: 'Step 1 · Start here',
    cover: '/programs/it/cover.webp',
    coverAlt: 'Learners of all ages at a Jua hub, working on computers while a facilitator helps',
    weekCovers: { 1: '/programs/it/week-01.webp', 2: '/programs/it/week-02.webp', 3: '/programs/it/week-03.webp', 4: '/programs/it/week-04.webp', 5: '/programs/it/week-05.webp', 6: '/programs/it/week-06.webp' },
    later: '',
  },
  {
    slug: 'google-workspace',
    anchor: 'google-workspace',
    step: 'Step 2 · For work',
    cover: '/programs/gws/cover.webp',
    coverAlt: 'A young woman writing her CV at a Jua hub computer while a facilitator smiles beside her',
    weekCovers: {},
    later: '',
  },
  { slug: 'web-basics', anchor: 'web-basics', step: 'Step 2 · Build websites', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'phones-money-safety', anchor: 'phones-money-safety', step: 'Everyday skills', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'ai-everyday-life', anchor: 'ai-everyday-life', step: 'Everyday skills', cover: null, coverAlt: '', weekCovers: {}, later: '' },
  { slug: 'english-level-1', anchor: 'english-level-1', step: 'Language · Online', cover: null, coverAlt: '', weekCovers: {}, later: '' },
];

/** The look for any course: its entry above, or a sensible default for a new course. */
export function courseLook(slug: string, index: number): CourseLook {
  return COURSE_PATH.find((c) => c.slug === slug) ?? { slug, anchor: slug, step: `Step ${index + 1}`, cover: null, coverAlt: '', weekCovers: {}, later: '' };
}

/** Live courses in path order: listed ones first, then the rest by title. */
export function orderCourses<T extends { slug: string | null; title: string }>(rows: T[]): T[] {
  const rank = (s: string | null) => {
    const i = COURSE_PATH.findIndex((c) => c.slug === s);
    return i < 0 ? COURSE_PATH.length : i;
  };
  return [...rows].sort((a, b) => rank(a.slug) - rank(b.slug) || a.title.localeCompare(b.title));
}
