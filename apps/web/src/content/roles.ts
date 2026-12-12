/** Ways to join the Jua team. Always open: no start or closing date, reviewed as people apply. */
export const ROLES = [
  { key: 'volunteer-facilitator', title: 'Volunteer facilitator', kind: 'Volunteer', place: 'Online or at a hub', icon: 'users', text: 'Help learners through their lessons, answer questions and keep them going, online or in person at a Jua hub.', needs: ['Patience, and clear, simple English or Swahili', 'Confidence with computers or phones', 'A few hours each week'] },
  { key: 'stipend-facilitator', title: 'Stipend facilitator', kind: 'Stipend', place: 'Online or at a hub', icon: 'laptop', text: 'Run sessions regularly for a group of learners, with a stipend agreed before you start.', needs: ['Experience teaching or training others', 'Regular, dependable hours', 'Good knowledge of at least one Jua course'] },
  { key: 'mentor', title: 'Mentor', kind: 'Volunteer', place: 'Online', icon: 'compass', text: 'Guide a few learners on school, work and life choices, and cheer them on.', needs: ['Experience in study, work or business', 'Good listening', 'One or two calls a month'] },
  { key: 'coach', title: 'Coach', kind: 'Volunteer or stipend', place: 'Online', icon: 'tutor', text: 'Coach learners on one skill, such as CVs and interviews, English speaking, coding or running a small business.', needs: ['Real skill in the area you coach', 'Kind, honest feedback', 'Short one-to-one sessions'] },
  { key: 'social-media-manager', title: 'Social media manager', kind: 'Volunteer or stipend', place: 'Online', icon: 'phone', text: 'Tell the stories of our learners and hubs on social media, and help more people find Jua.', needs: ['Good writing, and an eye for photos and short video', 'Experience running a page', 'Respect for learners’ privacy and consent'] },
] as const;

/**
 * A hiring round: paid or volunteer team roles open until a closing date (shown at /careers).
 * After the date the page says applications are closed and the form stops taking them.
 */
export const HIRING = {
  closes: '2026-12-20T23:59:59+03:00',
  closesLabel: '20 December 2026',
  roles: [
    {
      key: 'digital-marketing-lead',
      title: 'Digital Marketing Lead',
      tags: ['Commission or volunteer', 'Part-time', 'Online'],
      icon: 'phone',
      intro: 'Tell the world about Jua and bring new learners in.',
      does: [
        'Create and share content about Jua, such as short videos, posts and learner success stories, on TikTok, WhatsApp, Facebook, Instagram and LinkedIn',
        'Reach new audiences every week through online groups, communities, pages and campaigns',
        'Turn interest into sign-ups by answering questions and guiding people to start learning on Jua',
        'Help grow Jua’s online learning community',
      ],
      you: 'You are persuasive and active online.',
      note: 'Commission terms are agreed with you before you start.',
    },
    {
      key: 'curriculum-quality-lead',
      title: 'Curriculum & Quality Lead',
      tags: ['Part-time', 'Online'],
      icon: 'compass',
      intro: 'Make sure every lesson is right before a learner sees it.',
      does: ['Review our lessons, quizzes and certificates before learners see them', 'Help improve our courses, so they stay clear, correct and useful'],
      you: 'You have a teaching background and a sharp eye for detail.',
      note: '',
    },
    {
      key: 'hub-coordinator',
      title: 'Hub Coordinator',
      tags: ['Part-time', 'In person at Ogwedhi'],
      icon: 'building',
      intro: 'Run the Ogwedhi hub day to day.',
      does: ['Run the Ogwedhi hub day to day', 'Manage admissions, attendance, test results and certificates'],
      you: 'You are organised, dependable and comfortable with computers.',
      note: '',
    },
    {
      key: 'facilitator',
      title: 'Facilitator',
      tags: ['Part-time', 'In person at Ogwedhi', 'Online too'],
      icon: 'users',
      intro: 'Guide our learners through their programmes.',
      does: ['Guide learners through their lessons', 'Lead the weekly live class, in person at the hub or online', 'Hold short one-to-one office hours with learners who need help'],
      you: 'You are patient with young people and comfortable with computers.',
      note: '',
    },
  ],
} as const;
/** How an applicant wants to work with us (asked on the careers form). */
export const ENGAGEMENTS = [
  { v: 'paid', l: 'Paid' },
  { v: 'volunteer', l: 'Volunteer' },
  { v: 'internship', l: 'Internship' },
] as const;

export const hiringOpen = (now = Date.now()) => now <= new Date(HIRING.closes).getTime();

export const roleTitle = (key: string) => ROLES.find((r) => r.key === key)?.title ?? HIRING.roles.find((r) => r.key === key)?.title ?? key;
