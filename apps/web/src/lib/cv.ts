/**
 * The learner's CV (learner_profiles.cv). Version 2 keeps every part in its own field, so the PDF can
 * lay it out cleanly: role and organisation in bold, location and dates only when given, the full
 * description below. Older CVs (one text per entry) are read through normaliseCv, which moves their
 * text into the description rather than the title; the next save writes version 2.
 */
export type CvExperience = { role: string; organisation: string; location: string; start: string; end: string; description: string };
export type CvEducation = { qualification: string; institution: string; start: string; end: string; details: string };
export type CvContact = { email: 'account' | 'other'; other_email: string; phone: string; town: string; link: string };
export type CvV2 = {
  v: 2;
  headline: string;
  summary: string;
  skills: string;
  languages: string;
  experience: CvExperience[];
  education: CvEducation[];
  referees: string;
  contact: CvContact;
  /** Courses the learner chose to leave off their CV (course ids). */
  hide_courses: string[];
};

type Old = {
  v?: number;
  headline?: string;
  summary?: string;
  skills?: string;
  languages?: string;
  referees?: string;
  experience?: Record<string, unknown>[];
  education?: Record<string, unknown>[];
  contact?: Partial<CvContact>;
  hide_courses?: unknown;
};

const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** "YYYY-MM", "YYYY" or "present"; anything else (like "1") is dropped. */
export function cleanDate(v: unknown, allowPresent = false) {
  const t = s(v).toLowerCase();
  if (allowPresent && t === 'present') return 'present';
  if (/^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(t) || /^(19|20)\d{2}$/.test(t)) return t;
  return '';
}

/** How much of the end of `a` repeats the start of `b` (old entries often copied the description into the title). */
function overlap(a: string, b: string) {
  for (let n = Math.min(a.length, b.length); n >= 15; n--) {
    const tail = a.slice(a.length - n).trim();
    if (tail.length >= 15 && b.startsWith(tail)) return n;
  }
  return 0;
}

function oldExperience(x: Record<string, unknown>): CvExperience {
  const role = s(x.role);
  const details = s(x.details);
  const cut = details ? overlap(role, details) : 0;
  const rest = cut ? role.slice(0, role.length - cut).trim() : role;
  // A short leftover is a real title; a long one is description text, which belongs below.
  const titleOk = rest.length > 0 && rest.length <= 80 && !/[.!?]\s/.test(rest);
  const [r, ...org] = titleOk ? rest.split(/,\s*/) : [''];
  return {
    role: titleOk ? r : '',
    organisation: titleOk ? org.join(', ') : '',
    location: s(x.place),
    start: cleanDate(x.dates),
    end: '',
    description: [titleOk ? '' : rest, details].filter(Boolean).join('\n'),
  };
}

/** Old CVs had languages on one line ("English Kiswahili"): one per line instead. */
function oldLanguages(t: string) {
  if (/[\n,;·•]/.test(t)) return t.replace(/\s*[,;·•]\s*/g, '\n');
  const words = t.split(/\s+/).filter(Boolean);
  return words.length > 1 && words.every((w) => /^[A-Z][a-zA-Z'-]+$/.test(w)) ? words.join('\n') : t;
}

export function normaliseCv(raw: unknown): CvV2 {
  const c = (raw ?? {}) as Old;
  const v2 = c.v === 2;
  const exp = (c.experience ?? []).map((x) =>
    v2
      ? { role: s(x.role), organisation: s(x.organisation), location: s(x.location), start: cleanDate(x.start), end: cleanDate(x.end, true), description: s(x.description) }
      : oldExperience(x),
  );
  const edu = (c.education ?? []).map((x) =>
    v2
      ? { qualification: s(x.qualification), institution: s(x.institution), start: cleanDate(x.start), end: cleanDate(x.end, true), details: s(x.details) }
      : { qualification: s(x.award), institution: s(x.place), start: '', end: cleanDate(x.dates), details: '' },
  );
  const contact = c.contact ?? {};
  return {
    v: 2,
    headline: s(c.headline),
    summary: s(c.summary),
    skills: s(c.skills),
    languages: v2 ? s(c.languages) : oldLanguages(s(c.languages)),
    experience: exp.filter((x) => Object.values(x).some(Boolean)),
    education: edu.filter((x) => Object.values(x).some(Boolean)),
    referees: s(c.referees),
    contact: {
      email: contact.email === 'other' && s(contact.other_email) ? 'other' : 'account',
      other_email: s(contact.other_email),
      phone: s(contact.phone),
      town: s(contact.town),
      link: s(contact.link),
    },
    hide_courses: Array.isArray(c.hide_courses) ? c.hide_courses.map(String) : [],
  };
}

/** One item per line; a single line may also be separated by commas, semicolons or dots (·). */
export function lines(t: string) {
  const rows = t.split(/\n|•/);
  const parts = rows.length === 1 ? rows[0].split(/[,;·]/) : rows;
  return parts.map((x) => x.replace(/^[-*]\s*/, '').trim()).filter(Boolean);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function showDate(d: string) {
  if (d === 'present') return 'Present';
  const m = /^(\d{4})-(\d{2})$/.exec(d);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : d;
}

/** "Jan 2024 – Present", "2023", or "" when no dates were given. */
export function dateRange(start: string, end: string) {
  if (start && end) return `${showDate(start)} – ${showDate(end)}`;
  return start ? showDate(start) : end ? showDate(end) : '';
}
