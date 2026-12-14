/** The learning app's tabs, in groups (sidebar on computers, "More" on phones). */
export type NavItem = { href: string; label: string; icon: string; also?: RegExp; blurb: string };
export type NavGroup = { label: string; items: NavItem[] };

const I = {
  welcome: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z',
  today: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h3v3H8z',
  calendar: 'M7 3v4M17 3v4M4 8h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1z',
  learn: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5',
  resources: 'M4 4h6l2 2h8v13H4zM4 10h16',
  assignments: 'M9 12l2 2 4-4M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
  practice: 'M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  typing: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  progress: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  live: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  mission: 'M12 2l3 7h7l-5.5 4.5 2 7.5L12 17l-6.5 4 2-7.5L2 9h7z',
  portfolio: 'M3 7h18v13H3zM8 7V4h8v3M3 12h18',
  cv: 'M4 5h16v14H4zM8 10.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0M7 16c.5-2 4.5-2 5 0M15 10h3M15 14h3',
  cohort: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 12a2.5 2.5 0 1 0 0-5M2 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 6 2 6 6',
  community: 'M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z',
  achievements: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  documents: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
  access: 'M3 7h18v10H3zM7 12h.01M17 12h.01M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  voice: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  support: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Start',
    items: [
      { href: '/dashboard/welcome', label: 'Welcome', icon: I.welcome, blurb: 'A tour of your learning app: every tab, and how to get the most from Jua.' },
      { href: '/dashboard', label: 'Today', icon: I.today, blurb: 'What to do this week: your next lessons, AI tutor time, classes and office hours.' },
      { href: '/dashboard/calendar', label: 'Calendar', icon: I.calendar, blurb: 'Your cohort dates, weekly classes, office hours and payment dates, week by week.' },
    ],
  },
  {
    label: 'Learn',
    items: [
      { href: '/dashboard/courses', label: 'My programmes', icon: I.learn, also: /^\/learn\//, blurb: 'Your programmes, week by week, with every lesson, practice and quiz.' },
      { href: '/dashboard/resources', label: 'Resources', icon: I.resources, blurb: 'Videos, PDFs and guides for your programmes, to watch, read or download.' },
      { href: '/dashboard/assignments', label: 'Assignments', icon: I.assignments, blurb: 'Work to hand in, and feedback from your facilitators.' },
      { href: '/dashboard/typing', label: 'Typing', icon: I.typing, blurb: 'Required for everyone: the typing course, from the home row to 25 words a minute.' },
      { href: '/dashboard/practice', label: 'Practice', icon: I.practice, blurb: 'Extra questions to practise what you learned.' },
      { href: '/dashboard/code', label: 'Code studio', icon: I.code, blurb: 'Write and run code: websites, JavaScript and Python.' },
      { href: '/dashboard/progress', label: 'My progress', icon: I.progress, blurb: 'Lessons done, quiz scores and how you are growing.' },
    ],
  },
  {
    label: 'Live',
    items: [{ href: '/dashboard/tutor', label: 'Live learning', icon: I.live, also: /^\/dashboard\/(bookings|notes|live|meet)/, blurb: 'Your monthly 20-minute AI tutor session, office hours, notes of every class, and group classes.' }],
  },
  {
    label: 'Mission',
    items: [
      { href: '/dashboard/mission', label: 'Mission builder', icon: I.mission, blurb: 'Weeks 9–12: your problem, your idea, a plan with real numbers, your prototype, and mentors.' },
      { href: '/dashboard/portfolio', label: 'Portfolio', icon: I.portfolio, blurb: 'Your work in one page to share with funders and universities.' },
      { href: '/dashboard/cv', label: 'My CV', icon: I.cv, blurb: 'Make a CV and download it.' },
    ],
  },
  {
    label: 'Together',
    items: [
      { href: '/dashboard/cohort', label: 'My cohort', icon: I.cohort, blurb: 'The learners and facilitators in your cohort.' },
      { href: '/dashboard/community', label: 'Community', icon: I.community, blurb: 'Ask, help and share wins with other learners.' },
      { href: '/dashboard/achievements', label: 'Achievements', icon: I.achievements, blurb: 'Badges for what you have done, and your learning streak.' },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/dashboard/documents', label: 'Documents', icon: I.documents, blurb: 'Your admission letter, receipts, transcript, certificates and student ID.' },
      { href: '/dashboard/access', label: 'Fees & access', icon: I.access, also: /^\/dashboard\/fees/, blurb: 'Your programme fee, what is paid, and your second instalment if you chose two.' },
      { href: '/dashboard/voice', label: 'Give Your Voice', icon: I.voice, blurb: 'Record your voice to help the AI tutor understand Kenyan and Rwandan English.' },
      { href: '/dashboard/support', label: 'Support', icon: I.support, blurb: 'Ask for help or report a problem.' },
    ],
  },
];
export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** The phone's bottom bar: the four most used tabs, then "More". */
export const BOTTOM = ['/dashboard', '/dashboard/courses', '/dashboard/tutor', '/dashboard/mission'];
export const BOTTOM_LABEL: Record<string, string> = { '/dashboard': 'Today', '/dashboard/courses': 'Learn', '/dashboard/tutor': 'Tutor', '/dashboard/mission': 'Mission' };

export function activeItem(path: string) {
  // The most specific match wins (/dashboard alone is only Today).
  const hits = NAV_ITEMS.filter((n) => (n.href === '/dashboard' ? path === '/dashboard' : path === n.href || path.startsWith(`${n.href}/`) || (n.also?.test(path) ?? false)));
  return hits.sort((a, b) => b.href.length - a.href.length)[0];
}
