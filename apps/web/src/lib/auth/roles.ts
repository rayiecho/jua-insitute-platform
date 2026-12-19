/**
 * Staff roles. The owner (ADMIN_EMAIL) is super admin and can do everything, including managing
 * staff. Everyone else holds one or more of these roles and sees only those parts of the staff area.
 * Safe to import in browser code.
 */
export const ROLES = {
  admissions: {
    label: 'Admissions & aid',
    about: 'Programme and course applications, scholarships and fee help, the waitlist and team applications.',
    pages: ['/admin/programme', '/admin/applications', '/admin/access', '/admin/waitlist', '/admin/team', '/admin/marketing'],
  },
  learning: {
    label: 'Learning & support',
    about: 'Learners and enrolments, the timetable and groups, live learning and facilitators, submissions, mentors and coaches, complaints and community, and the problems learners hit in the app.',
    pages: ['/admin/users', '/admin/enrollments', '/admin/timetable', '/admin/maintenance', '/admin/classes', '/admin/facilitators', '/admin/submissions', '/admin/mentors', '/admin/complaints', '/admin/issues'],
  },
  content: {
    label: 'Content',
    about: 'The content studio and media, courses, lessons, quizzes, videos, ads and voice.',
    pages: ['/admin/studio', '/admin/courses', '/admin/lessons', '/admin/quizzes', '/admin/videos', '/admin/ads', '/admin/voice'],
  },
  finance: {
    label: 'Finance',
    about: 'Finance, payments and the headquarters fund. Sees money, not applications.',
    pages: ['/admin/costs', '/admin/fundraising', '/admin/access'],
  },
  communications: {
    label: 'Communications',
    about: 'The info@ inbox, messages to learners, website messages, the marketing team and its posters and videos, the public site and visitor numbers.',
    pages: ['/admin/inbox', '/admin/messages', '/admin/inquiries', '/admin/marketing', '/admin/site', '/admin/analytics'],
  },
  facilitator: {
    label: 'Facilitator',
    about: 'Their own teaching area: learners in their programmes (assigned in Live learning → Facilitators), office hours, classes and class notes, marking, messages and their profile.',
    pages: ['/facilitator'],
  },
  tutor_coach: {
    label: 'Tutor Coach',
    about: "The programmes' AI tutors: playbooks and coaching, knowledge and FAQ, rehearsals, certification exams, transcripts and the flags queue.",
    pages: ['/admin/tutors'],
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
/** viewAs: the super admin is looking at the staff area as one role sees it ("View as"). */
export type Access = { email: string; super: boolean; roles: Role[]; name: string | null; viewAs?: Role };

/** Names for staff pages (the staff home and role tabs). */
export const PAGE_LABEL: Record<string, string> = {
  '/admin/tutors': 'AI tutors',
  '/admin/programme': 'Programme applications',
  '/admin/applications': 'Course applications',
  '/admin/access': 'Access & scholarships',
  '/admin/waitlist': 'Waitlist',
  '/admin/team': 'Team applications',
  '/admin/users': 'Learners',
  '/admin/enrollments': 'Enrolments',
  '/admin/timetable': 'Timetable & groups',
  '/admin/maintenance': 'Maintenance windows',
  '/admin/classes': 'Live learning',
  '/admin/facilitators': 'Facilitators',
  '/admin/submissions': 'Submissions',
  '/admin/mentors': 'Mentors & coaches',
  '/admin/complaints': 'Complaints & community',
  '/admin/issues': 'Learner issues',
  '/admin/studio': 'Content studio',
  '/admin/courses': 'Courses',
  '/admin/lessons': 'Lessons',
  '/admin/quizzes': 'Quizzes',
  '/admin/videos': 'Videos',
  '/admin/ads': 'Ad studio',
  '/admin/voice': 'Voice',
  '/admin/costs': 'Finance',
  '/admin/fundraising': 'Headquarters fund',
  '/admin/inbox': 'Inbox (info@)',
  '/admin/messages': 'Send to learners',
  '/admin/inquiries': 'Website messages',
  '/admin/marketing': 'Marketing team',
  '/admin/site': 'Public site',
  '/admin/analytics': 'Visitors',
  '/facilitator': 'My teaching',
  '/review': 'Scholarship review',
};

export const has = (a: Access | null, need?: Role | Role[]) => {
  if (!a) return false;
  if (a.super) return true;
  if (!need) return false; // no role named: super admin only
  return (Array.isArray(need) ? need : [need]).some((r) => a.roles.includes(r));
};

/** Pages every staff member has, whatever their roles. */
export const EVERY_STAFF = ['/admin/recycle-bin'];

/** May this person open this staff page? The overview and unlisted pages are super admin only. */
export const canOpen = (a: Access | null, path: string) =>
  !!a && (a.super || (a.roles.length > 0 && EVERY_STAFF.some((p) => path === p || path.startsWith(`${p}/`))) || a.roles.some((r) => (ROLES[r].pages as readonly string[]).some((p) => path === p || path.startsWith(`${p}/`))));

/** Is this person staff with anything to open in the staff area? */
export const isStaffAccess = (a: Access | null) => !!a && (a.super || a.roles.length > 0);
