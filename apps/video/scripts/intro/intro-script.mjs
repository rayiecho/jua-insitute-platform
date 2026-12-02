// The Jua Institute intro video (About page). Every fact here is from the website or from
// Regan; edit the narration and re-run `node scripts/intro/make-intro.mjs` to rebuild.
export const INTRO = [
  {
    id: 'welcome',
    chapter: 'Welcome',
    headline: 'Welcome to Jua Institute',
    kind: 'open',
    narration: 'Hello, and welcome to Jua Institute. Jua means sun in Swahili. Like the sun, learning should reach everyone, wherever they live.',
  },
  {
    id: 'why',
    chapter: 'Why Jua exists',
    headline: 'Talent is in every village. The tools are not.',
    kind: 'problem',
    narration:
      'In many villages, twenty shillings buys about two hundred and fifty megabytes of data. It is gone in minutes. The few digital hubs are in town, and they expect you to bring your own laptop.',
  },
  {
    id: 'hub',
    chapter: 'Our first hub',
    headline: 'Learning that comes to the village',
    kind: 'hub',
    narration:
      'So we built Jua: learning that comes to the village. Our first hub is in Ogwedhi, in Muhoroni, Kisumu County. You walk in, sit at one of our computers, and learn in short fifteen-minute sessions, at your own pace.',
  },
  {
    id: 'get',
    chapter: 'What you get',
    headline: 'What you get',
    kind: 'cards',
    items: [
      ['play', 'Short videos', /video/i],
      ['keyboard', 'Hands-on practice', /practi/i],
      ['chat', 'An AI tutor', /tutor/i],
      ['grow', 'See your growth', /grow/i],
    ],
    narration:
      'Every lesson has a short video in simple English, with Swahili words to help. You practise for real, right on the screen. An AI tutor explains, answers your questions, and never gets tired of helping. And you can see how much you grow, from your starting test to your check-up.',
  },
  {
    id: 'course',
    chapter: 'IT Fundamentals',
    headline: 'Start with IT Fundamentals',
    kind: 'path',
    weeks: [
      ['computer', 'Week 1', 'Meet the computer', /touching|computer/i],
      ['folder', 'Week 2', 'Type and save your work', /typing|saving/i],
      ['globe', 'Week 3', 'The internet, safely', /internet|search/i],
      ['mail', 'Week 4', 'Your first emails', /email/i],
      ['shield', 'Week 5', 'Safe and private', /phone|safe/i],
      ['cap', 'Week 6', 'Fix it, and your certificate', /fix|problems/i],
    ],
    next: 'Then: Google Workspace',
    narration:
      'Our first course is IT Fundamentals. In six weeks, you go from never touching a computer to typing and saving your work, searching the internet safely, and sending emails. You learn to keep your phone safe, and to fix problems yourself. Google Workspace comes next.',
  },
  {
    id: 'live',
    chapter: 'Live classes',
    headline: 'Live classes with the AI tutor',
    kind: 'live',
    narration: 'You can also book a seat in a live class. Our AI tutor teaches by voice, in real time. Ask anything, as many times as you need.',
  },
  {
    id: 'join-why',
    chapter: 'Why join',
    headline: 'Skills that open doors',
    kind: 'cards',
    items: [
      ['briefcase', 'Write a CV for a job', /cv|job/i],
      ['mail', 'Email a buyer', /buyer|harvest/i],
      ['market', 'Keep shop records', /shop|records/i],
      ['shield', 'Stay safe from scams', /safe|scam/i],
    ],
    narration: 'Why join? Because these skills open doors: writing a CV for a job, emailing a buyer for your harvest, keeping your shop records, and staying safe from scams.',
  },
  {
    id: 'founder',
    chapter: 'Our founder',
    headline: 'Meet our founder',
    kind: 'founder',
    narration:
      'Jua was started by Regan Ayiecho. Regan grew up in the village, and went on to study software engineering at the African Leadership University in Kigali. Regan saw that friends back home had the talent, but not the tools.',
  },
  {
    id: 'vision',
    chapter: 'Our vision',
    headline: '1,000 villages by 2040',
    kind: 'vision',
    narration:
      'Our vision is a rural Africa where the village you are born in no longer decides what you can learn. Our goal is to reach one thousand underserved villages across Africa by twenty forty.',
  },
  {
    id: 'cta',
    chapter: 'Join us',
    headline: 'Start learning today',
    kind: 'cta',
    narration:
      'Come to a Jua hub, or sign up at juainstitute dot tech, and start learning today. Want Jua in your village? Talk to us. Together, let us bring the sun to every village.',
  },
];
