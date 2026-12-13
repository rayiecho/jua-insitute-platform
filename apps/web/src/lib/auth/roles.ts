/**
 * Staff roles. The owner (ADMIN_EMAIL) is super admin and can do everything, including managing
 * staff. Everyone else holds one or more of these roles and sees only those parts of the staff area.
 * Safe to import in browser code.
 */
export const ROLES = {
  admissions: {
    label: 'Admissions & aid',
    about: 'Programme and course applications, scholarships and fee help, the waitlist and team applications.',
    pages: ['/admin/programme', '/admin/applications', '/admin/access', '/admin/waitlist', '/admin/team'],
  },
  learning: {
    label: 'Learning & support',
    about: 'Learners and enrolments, live learning and facilitators, submissions, mentors and coaches, complaints and community.',
    pages: ['/admin/users', '/admin/enrollments', '/admin/classes', '/admin/facilitators', '/admin/submissions', '/admin/mentors', '/admin/complaints'],
  },
  content: {
    label: 'Content',
    about: 'The content studio and media, courses, lessons, quizzes, videos and voice.',
    pages: ['/admin/studio', '/admin/courses', '/admin/lessons', '/admin/quizzes', '/admin/videos', '/admin/voice'],
  },
  finance: {
    label: 'Finance',
    about: 'Finance, payments and the headquarters fund. Sees money, not applications.',
    pages: ['/admin/costs', '/admin/fundraising', '/admin/access'],
  },
  communications: {
    label: 'Communications',
    about: 'The info@ inbox, messages to learners, website messages, the public site and visitor numbers.',
    pages: ['/admin/inbox', '/admin/messages', '/admin/inquiries', '/admin/site', '/admin/analytics'],
  },
  facilitator: {
    label: 'Facilitator',
    about: 'Their own teaching area: learners in their programmes (assigned in Live learning → Facilitators), office hours, classes and class notes, marking, messages and their profile.',
    pages: ['/facilitator'],
  },
  reviewer: {
    label: 'Scholarship reviewer',
    about: 'Reviews and scores scholarship applications (at /review). No other staff pages.',
    pages: ['/review'],
  },
} as const;

export type Role = keyof typeof ROLES;
export const ROLE_KEYS = Object.keys(ROLES) as Role[];
export const isRole = (r: unknown): r is Role => typeof r === 'string' && r in ROLES;

/** What a signed-in person may do: the super admin, or the roles they hold. */
export type Access = { email: string; super: boolean; roles: Role[]; name: string | null };

export const has = (a: Access | null, need?: Role | Role[]) => {
  if (!a) return false;
  if (a.super) return true;
  if (!need) return false; // no role named: super admin only
  return (Array.isArray(need) ? need : [need]).some((r) => a.roles.includes(r));
};

/** May this person open this staff page? The overview and unlisted pages are super admin only. */
export const canOpen = (a: Access | null, path: string) =>
  !!a && (a.super || a.roles.some((r) => (ROLES[r].pages as readonly string[]).some((p) => path === p || path.startsWith(`${p}/`))));

/** Is this person staff with anything to open in the staff area? */
export const isStaffAccess = (a: Access | null) => !!a && (a.super || a.roles.length > 0);
