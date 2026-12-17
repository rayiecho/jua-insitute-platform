/**
 * The Jua Programme: 3-month cohorts with an application before the start. The words on /apply,
 * the screening rules and the admission rules all come from here, so they never disagree.
 * Points and thresholds have defaults here; staff change them in Admin → Programme applications →
 * Settings (app_integrations key "programme"). Points are never sent to the applicant's browser.
 */

export const COHORT = {
  key: 'cohort-1',
  name: 'Cohort 1',
  /** Monday 1 February 2027, Kenya time: week 1 of every chosen programme opens then. */
  startsAt: '2027-02-01T00:00:00+03:00',
  startsLabel: '1 February 2027',
  datesLabel: '1 February – 30 April 2027',
  closesLabel: '15 January 2027',
  /** Applications close at the end of 15 January, Kenya time. */
  closesAt: '2027-01-15T23:59:59+03:00',
  decisionsLabel: '22 January 2027',
  orientationLabel: '25–31 January',
  /** The second instalment is due when week 6 opens (8 March 2027). */
  secondDueAt: '2027-03-08T00:00:00+03:00',
  secondDueLabel: '8 March 2027',
  nextCohort: 'Cohort 2 (June 2027)',
};

export const programmeOpen = (now = Date.now()) => now <= Date.parse(COHORT.closesAt);

export const FEE = { usd: 50, kes: '6,500' };
export const SIGNATURE = 'Jua Institute · info@juainstitute.tech · juainstitute.tech';

export type Tier = 'full' | 'p80' | 'p50' | 'self';
export const TIERS: { key: Tier; name: string; short: string; places: number; payUsd: number; pay: string }[] = [
  { key: 'full', name: 'Jua Foundation Full Scholarship', short: 'Full', places: 30, payUsd: 0, pay: 'Nothing' },
  { key: 'p80', name: 'Jua Foundation 80% Scholarship', short: '80%', places: 40, payUsd: 10, pay: 'US$10 (about KSh 1,300)' },
  { key: 'p50', name: 'Jua Foundation 50% Scholarship', short: '50%', places: 20, payUsd: 25, pay: 'US$25 (about KSh 3,250)' },
  { key: 'self', name: 'Self-sponsored', short: 'Self-sponsored', places: 10, payUsd: 50, pay: 'US$50, in full or in 2 instalments' },
];
export const tierOf = (k: string | null | undefined) => TIERS.find((t) => t.key === k);
export const isTier = (k: unknown): k is Tier => TIERS.some((t) => t.key === k);

/** What the screening suggests: 'full80' is "Full or 80%". */
export type Suggestion = 'full80' | 'p80' | 'p50' | 'self';
/** Scholarship recipients bring in new learners: shown when an applicant chooses financial aid, and acknowledged there. */
export const REFERRAL_RULE = 'Jua Foundation Scholarship recipients are required to refer 2 to 3 new learners to Jua.';
export const REFERRAL_ACK = 'I understand that if I receive a Jua Foundation Scholarship, I must refer 2 to 3 new learners to Jua.';

export const GROUP_TEXT = 'Join our Cohort 1 applications guidance group for updates, tips and answers to your questions while you apply.';

export const SUGGESTIONS: Record<Suggestion, { title: string; text: string }> = {
  full80: { title: 'Full or 80% Jua Foundation Scholarship', text: 'You may apply for a Full or 80% Jua Foundation Scholarship.' },
  p80: { title: '80% Jua Foundation Scholarship', text: 'You may apply for an 80% Jua Foundation Scholarship.' },
  p50: { title: '50% Jua Foundation Scholarship', text: 'You may apply for a 50% Jua Foundation Scholarship.' },
  self: { title: 'Self-sponsored', text: 'Self-sponsored: US$50, at once or in 2 instalments.' },
};
/** Applying for financial aid (any scholarship) rather than paying in full yourself. */
export const isAid = (s: string | null | undefined) => s !== 'self';

// ------------------------------------------------------------------ the 4 screening questions

export const SCREEN = [
  {
    key: 'q1',
    q: 'What best describes your situation right now?',
    a: [
      { v: 'no_income', l: 'Not working and no regular income' },
      { v: 'casual', l: 'Casual or informal work (jua kali, boda, farm work) with irregular income' },
      { v: 'student', l: 'In school or college, supported by family' },
      { v: 'employed', l: 'Employed or running a business with regular income' },
    ],
  },
  {
    key: 'q2',
    q: 'How much could you contribute towards the US$50 programme fee?',
    a: [
      { v: 'nothing', l: 'Nothing at the moment' },
      { v: 'usd10', l: 'About US$10 (about KSh 1,300 or RWF 14,500)' },
      { v: 'usd25', l: 'About US$25 (about KSh 3,250 or RWF 36,250)' },
      { v: 'usd50', l: 'The full US$50 (about KSh 6,500 or RWF 72,500), at once or in 2 instalments' },
    ],
  },
  {
    key: 'q3',
    q: 'How do you usually get online to learn?',
    a: [
      { v: 'hub_borrowed', l: 'Only through a Jua hub, or a borrowed phone' },
      { v: 'phone_hard', l: 'My own phone, but data is hard to afford' },
      { v: 'phone_data', l: 'My own phone with regular data' },
      { v: 'laptop', l: 'A laptop or computer with reliable internet' },
    ],
  },
  {
    key: 'q4',
    q: 'Does anyone depend on you financially?',
    a: [
      { v: 'support', l: 'Yes, I support my family or others' },
      { v: 'sometimes', l: 'Sometimes I help out' },
      { v: 'supported', l: 'No, others support me' },
      { v: 'stable', l: "No, and I'm financially stable" },
    ],
  },
] as const;

export type ScreenKey = (typeof SCREEN)[number]['key'];
export type Screen = Partial<Record<ScreenKey, string>>;

export const screenComplete = (s: Screen) => SCREEN.every((x) => (x.a as readonly { v: string }[]).some((a) => a.v === s[x.key]));
export const screenLabel = (key: string, v: string) => (SCREEN.find((q) => q.key === key)?.a as readonly { v: string; l: string }[] | undefined)?.find((a) => a.v === v)?.l ?? v;

export type ProgrammeSettings = {
  points: Record<ScreenKey, Record<string, number>>;
  /** Total at or above this, with "Nothing at the moment", suggests Full or 80%. */
  full80_min: number;
  /** At or above this suggests 80%. */
  p80_min: number;
  /** At or above this suggests 50%; below it, self-sponsored. */
  p50_min: number;
  places: Record<Tier, number>;
  age_min: number;
  age_max: number;
  /** Days an offer stays open. */
  accept_days: number;
  /** Days after a payment falls due before platform access pauses. */
  grace_days: number;
  /** The WhatsApp applications guidance group, one link per cohort (setting cohort_guidance_group_link). */
  cohort_guidance_group_link: Record<string, string>;
  /** Jua Institute's LinkedIn page, shown to applicants beside the form. */
  linkedin_url: string;
  /** The Jua Institute General Community Channel on WhatsApp, shown beside the form. */
  community_channel_url: string;
  /** The Jua headquarters group on WhatsApp, shown with the other links and as a QR code. */
  hq_group_url: string;
};

export const PROGRAMME_DEFAULTS: ProgrammeSettings = {
  points: {
    q1: { no_income: 3, casual: 2, student: 1, employed: 0 },
    q2: { nothing: 3, usd10: 2, usd25: 1, usd50: 0 },
    q3: { hub_borrowed: 3, phone_hard: 2, phone_data: 1, laptop: 0 },
    q4: { support: 3, sometimes: 2, supported: 1, stable: 0 },
  },
  full80_min: 11,
  p80_min: 7,
  p50_min: 4,
  places: { full: 30, p80: 40, p50: 20, self: 10 },
  age_min: 16,
  age_max: 30,
  accept_days: 3,
  grace_days: 5,
  cohort_guidance_group_link: {},
  linkedin_url: 'https://www.linkedin.com/company/juainstitute',
  community_channel_url: '',
  hq_group_url: '',
};

/** A saved link, kept only when it is the right kind of address. */
const link = (u: unknown, ok: RegExp) => (typeof u === 'string' && ok.test(u.trim()) ? u.trim().slice(0, 300) : '');

export function cleanProgrammeSettings(v: Record<string, unknown> | null | undefined): ProgrammeSettings {
  const d = PROGRAMME_DEFAULTS;
  const n = (x: unknown, def: number, lo: number, hi: number) => (x !== '' && x != null && Number.isFinite(Number(x)) ? Math.min(hi, Math.max(lo, Math.round(Number(x)))) : def);
  const pts = (v?.points ?? {}) as Record<string, Record<string, unknown>>;
  const points = Object.fromEntries(SCREEN.map((q) => [q.key, Object.fromEntries(q.a.map((a) => [a.v, n(pts[q.key]?.[a.v], d.points[q.key][a.v as never], 0, 20)]))])) as ProgrammeSettings['points'];
  const pl = (v?.places ?? {}) as Record<string, unknown>;
  return {
    points,
    full80_min: n(v?.full80_min, d.full80_min, 0, 80),
    p80_min: n(v?.p80_min, d.p80_min, 0, 80),
    p50_min: n(v?.p50_min, d.p50_min, 0, 80),
    places: Object.fromEntries(TIERS.map((t) => [t.key, n(pl[t.key], d.places[t.key], 0, 10_000)])) as ProgrammeSettings['places'],
    age_min: n(v?.age_min, d.age_min, 10, 80),
    age_max: n(v?.age_max, d.age_max, 10, 99),
    accept_days: n(v?.accept_days, d.accept_days, 1, 30),
    grace_days: n(v?.grace_days, d.grace_days, 0, 60),
    cohort_guidance_group_link: Object.fromEntries(
      Object.entries((v?.cohort_guidance_group_link ?? {}) as Record<string, unknown>)
        .map(([k, u]) => [k.slice(0, 40), typeof u === 'string' ? u.trim().slice(0, 300) : ''])
        .filter(([, u]) => /^https:\/\/(chat\.whatsapp\.com|wa\.me|whatsapp\.com)\//.test(u)),
    ),
    linkedin_url: v?.linkedin_url === undefined ? d.linkedin_url : link(v.linkedin_url, /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//),
    community_channel_url: link(v?.community_channel_url, /^https:\/\/(whatsapp\.com\/channel|www\.whatsapp\.com\/channel|chat\.whatsapp\.com|wa\.me)\//),
    hq_group_url: link(v?.hq_group_url, /^https:\/\/(chat\.whatsapp\.com|wa\.me|whatsapp\.com|www\.whatsapp\.com)\//),
  };
}

export const guidanceLink = (cfg: ProgrammeSettings, cohort = COHORT.key) => cfg.cohort_guidance_group_link[cohort] ?? '';

/** Points, the suggested option and the consistency flags (flags mark for review; they never reject). */
export function screen(s: Screen, cfg: ProgrammeSettings): { total: number; suggestion: Suggestion; flags: string[] } {
  const total = SCREEN.reduce((sum, q) => sum + (cfg.points[q.key]?.[s[q.key] ?? ''] ?? 0), 0);
  const nothing = s.q2 === 'nothing';
  const suggestion: Suggestion =
    s.q2 === 'usd50' ? 'self' : total >= cfg.full80_min && nothing ? 'full80' : total >= cfg.p80_min ? 'p80' : total >= cfg.p50_min ? 'p50' : 'self';
  const flags: string[] = [];
  if (nothing && s.q3 === 'laptop') flags.push('Laptop with reliable internet, but can contribute nothing');
  if (nothing && s.q1 === 'employed') flags.push('Employed with regular income, but can contribute nothing');
  if (nothing && s.q4 === 'stable') flags.push('Financially stable, but can contribute nothing');
  return { total, suggestion, flags };
}

// ------------------------------------------------------------------ the full application

export const OCCUPATIONS = [
  { v: 'student', l: 'Student' },
  { v: 'farmer', l: 'Farmer' },
  { v: 'trader', l: 'Trader or small business' },
  { v: 'boda', l: 'Boda or transport' },
  { v: 'casual', l: 'Casual work' },
  { v: 'employed', l: 'Employed' },
  { v: 'unemployed', l: 'Unemployed' },
  { v: 'other', l: 'Other' },
];
export const occupationLabel = (v: string | null) => (v?.startsWith('other:') ? `Other: ${v.slice(6)}` : OCCUPATIONS.find((o) => o.v === v)?.l ?? v ?? '—');

export const EDUCATION = ['Primary', 'Secondary (Form 4)', 'Certificate or diploma', 'University (ongoing)', 'Degree completed'];
export const SKILLS = [
  { v: 'never', l: 'Never used a computer' },
  { v: 'basic', l: 'Basic' },
  { v: 'comfortable', l: 'Comfortable' },
  { v: 'advanced', l: 'Advanced' },
];
export const HOURS = [
  { v: 'under5', l: 'Under 5 hours' },
  { v: '5-10', l: '5–10 hours' },
  { v: '10-15', l: '10–15 hours' },
  { v: 'over15', l: 'More than 15 hours' },
];
export const ATTEND = [
  { v: 'hub', l: 'The Ogwedhi hub (weekly in-person class)' },
  { v: 'online', l: 'Online (weekly live online class)' },
];
export const HEARD = ['A friend or family member', 'WhatsApp', 'Facebook', 'Instagram', 'TikTok', 'LinkedIn', 'X (Twitter)', 'At the Ogwedhi hub', 'School, church or community group', 'Other'];

/** "Never used a computer": only IT Fundamentals, or IT Fundamentals + English Level 1. */
export const BEGINNER_SLUGS = ['it-program', 'english-level-1'];
export const PAIRINGS: [string, string][] = [
  ['it-program', 'english-level-1'],
  ['google-workspace', 'ai-everyday-life'],
  ['web-basics', 'ai-everyday-life'],
  ['phones-money-safety', 'ai-everyday-life'],
];

export const PLEDGE = "I commit to attending one class every week, completing my weekly work and finishing the full 3-month programme. I understand my scholarship can be withdrawn if I don't keep this commitment.";
export const AGREEMENTS = [
  { key: 'true', l: 'My information is true. False information means my place or scholarship is withdrawn.' },
  { key: 'conduct', l: 'I agree to the Jua Code of Conduct and scholarship rules.', href: '/terms' },
  { key: 'own_words', l: 'I wrote my essay in my own words. AI-written essays are not allowed, and shortlisted applicants may be asked to discuss their essay in a short call.' },
  { key: 'data', l: 'I agree to how Jua uses my data.', href: '/privacy' },
  { key: 'one', l: 'One application per person.' },
] as const;

export const ESSAY_MIN = 150;
export const ESSAY_MAX = 250;
export const VOICE_MIN_S = 60;
export const VOICE_MAX_S = 180;

/** Age on the day the cohort starts. */
export function ageOn(dob: string, at = Date.parse(COHORT.startsAt)) {
  const b = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(b.getTime())) return null;
  const t = new Date(at);
  let a = t.getUTCFullYear() - b.getUTCFullYear();
  if (t.getUTCMonth() < b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() < b.getUTCDate())) a--;
  return a;
}

export const words = (s: string) => (s.match(/\S+/g) ?? []).length;

/** The weekly support every learner gets (round-2 brief, A5.1). */
export const WEEKLY = [
  ['users', 'Live classes with AI Tutor and Our Facilitator', 'In person at a Jua hub, or online.'],
  ['tutor', 'Sessions of one on one coaching', ''],
  ['clock', 'Office hours for guidance', ''],
  ['laptop', 'The learning platform', 'At any time.'],
] as const;

/** How a cohort runs (programme copy, section 3). */
export const PHASES = [
  ['Weeks 1–8', 'Build your skills', 'Learn practical digital skills in the track you choose, with our AI tutor and facilitators.'],
  ['Weeks 9–12', 'Build your mission', "Work on the change you want to make. You're connected to a pool of experienced mentors and coaches, and you build a realistic project, prototype or plan with real numbers."],
  ['Graduation', 'Launch', 'Graduate with a working portfolio, including your prototyped project, ready for funding or for applying to prestigious universities. Receive your Certificate of Completion and join the Jua alumni network.'],
];

/** What you leave with (programme copy, section 4). */
export const LEAVE = [
  ['road', 'Prepared for top university scholarships', "We guide strong graduates through applications to scholarships at leading universities. Committed graduates can receive a recommendation from Jua, showing that you've already proven your commitment and built something real."],
  ['grow', 'A real project, ready to grow', 'You graduate with a working portfolio and a prototyped project, built with support from experienced mentors and coaches: the kind of proof that opens doors.'],
  ['handshake', 'Connections to funders and opportunities', 'We connect graduates with proven projects to funders, competitions, fellowships and programmes that back young changemakers.'],
  ['globe', 'Opportunities within Jua and beyond', 'Graduates get first consideration for roles at Jua and are linked to internships, fellowships and opportunities across our network.'],
  ['heart', 'Once Jua, always Jua', 'Our alumni stay part of the community for life: first to hear about opportunities, invited to our events, and eligible for selection to the Jua Yearly Summit each December.'],
];

/** Key dates (programme copy, section 9). */
export const DATES = [
  ['Applications open', 'December 2026', false],
  ['Applications close', COHORT.closesLabel, true],
  ['Decisions sent', `By ${COHORT.decisionsLabel}`, false],
  ['Orientation', `${COHORT.orientationLabel} 2027`, false],
  ['Programme starts', COHORT.startsLabel, true],
  ['Graduation', 'End of April 2027', false],
] as const;

/** Jua's links for applicants and visitors (buttons and QR codes): Apply, the groups and channels that are set. */
export type JuaLink = { key: string; title: string; note: string; url: string; action: string; tone: 'gold' | 'whatsapp' | 'linkedin' | 'ink' };
export function juaLinks(cfg: ProgrammeSettings, opts: { apply?: boolean } = {}): JuaLink[] {
  const group = cfg.cohort_guidance_group_link[COHORT.key] ?? '';
  const list: (JuaLink | null)[] = [
    opts.apply === false ? null : { key: 'apply', title: `Apply for ${COHORT.name}`, note: 'The application form, on one page.', url: 'https://juainstitute.tech/apply', action: 'Apply now', tone: 'gold' },
    group ? { key: 'group', title: `${COHORT.name} Application Group`, note: 'WhatsApp group for applicants: updates, tips and answers.', url: group, action: 'Join the group', tone: 'whatsapp' } : null,
    cfg.community_channel_url ? { key: 'channel', title: 'Jua Community Channel', note: 'WhatsApp channel for announcements from Jua Institute.', url: cfg.community_channel_url, action: 'Follow the channel', tone: 'ink' } : null,
    cfg.linkedin_url ? { key: 'linkedin', title: 'Jua Institute on LinkedIn', note: 'News, opportunities and stories from the Jua community.', url: cfg.linkedin_url, action: 'Follow on LinkedIn', tone: 'linkedin' } : null,
    cfg.hq_group_url ? { key: 'hq', title: 'Jua Headquarters group', note: 'WhatsApp group of the Jua headquarters in Ogwedhi.', url: cfg.hq_group_url, action: 'Join the group', tone: 'whatsapp' } : null,
  ];
  return list.filter((x): x is JuaLink => Boolean(x));
}
