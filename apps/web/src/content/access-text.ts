/**
 * Every word learners see about access, Jua Foundation Scholarships, payments and practice.
 * Kept in one place so it can be translated (Kiswahili next). Plain, warm, short.
 * Rules: always "Jua Foundation Scholarship"; never "free trial ends"; no promises of jobs or
 * accreditation; certificates are "Certificate of Completion".
 */
export const T = {
  // ---- the free weeks and the path
  welcome: 'Learn digital skills at your own pace. Your first 2 weeks are free.',
  oneFee: 'One Jua fee of US$50 opens every course. Before you pay, you study one course.',
  freeBanner: (week: number, free: number, days: number) => `Free: week ${week} of ${free} · ${days === 1 ? '1 day' : `${days} days`} left`,
  freeOver: 'Your free weeks are over. Your progress is saved.',
  opens: (date: string) => `Opens ${date}`,
  weekLocked: 'Opens once your fee is paid',
  weekPaidPart: (n: number) => `Part ${n} of your payment opens this week`,

  // ---- getting access from week 3
  getAccessTitle: (week: number) => `Get access from week ${week}`,
  getAccessBody: (free: number) => `Weeks 1 to ${free} are free. One Jua fee opens the rest of this course and every other course. Choose one:`,
  optApply: 'Apply for a Jua Foundation Scholarship',
  optApplyHint: 'Full, 80% or 50% of the course paid for you',
  optPayFull: 'Pay in full',
  optPayParts: 'Pay in 3 parts',
  optPayPartsHint: (amount: string) => `${amount} each, one part at a time`,

  // ---- the week-3 gate (a friendly screen, not an error)
  gateTitle: (week: number) => `Week ${week} is ready for you`,
  gateBody: 'Your free weeks are done. Well done for getting here! Choose how to keep going. Your progress is saved and nothing is lost.',
  gateReview: 'Your scholarship application is being reviewed. Week 3 stays open for a few extra days while we decide.',
  gateNotYet: (date: string) => `This week opens on ${date}. Until then, go back over your lessons and their quizzes.`,
  gatePractice: 'Go back over my lessons',
  gatePartDue: (part: number, amount: string) => `Part ${part} of your payment (${amount}) is due to open this week.`,

  // ---- application status
  status: {
    none: 'Not started',
    draft: 'In progress',
    submitted: 'Submitted',
    under_review: 'Under review',
    awarded: 'Awarded: please accept',
    accepted: 'Awarded',
    declined: 'Not awarded this time',
    expired: 'Offer expired',
    withdrawn: 'Withdrawn',
    paused: 'Paused',
    waitlisted: 'On the waitlist',
  } as Record<string, string>,

  // ---- scholarships
  tiers: {
    full: { name: 'Full Scholarship', short: '100% of tuition. You pay nothing.' },
    p80: { name: 'Partial Scholarship, 80%', short: '80% of tuition. You pay 20%.' },
    p50: { name: 'Partial Scholarship, 50%', short: '50% of tuition. You pay 50%.' },
  },
  scholarshipName: 'Jua Foundation Scholarship',
  foundingScholar: 'Jua Founding Scholar',
  fullTaken: 'Full scholarships are taken for this round. You can still apply for a partial scholarship.',
  allTaken: 'All scholarships for this round are taken. Apply now to join the waitlist for the next round.',
  applyWindow: (days: number) => (days > 0 ? `Apply any time in weeks 1 and 2. ${days === 1 ? '1 day' : `${days} days`} left.` : 'You can still apply. While we review, week 3 stays open for a few extra days.'),
  reminder10: 'Your free weeks end in 4 days. Apply for a Jua Foundation Scholarship, or choose how to pay, so you can keep learning.',
  reminder13: 'Your free weeks end tomorrow. Apply for a Jua Foundation Scholarship or choose how to pay today. Your progress is saved.',
  received: 'Thank you! Your application is with us. We will tell you here and by email when it is decided.',
  awardTitle: (tier: string, _course?: string) => `Congratulations! You have been awarded a Jua Foundation Scholarship (${tier}) towards your Jua fee, for every Jua course.`,
  awardAccept: (days: number) => `Please accept within ${days} days. If you don't, the scholarship goes to the next learner.`,
  acceptButton: 'Accept my scholarship',
  accepted: 'You accepted your scholarship. Keep learning every week!',
  keepRule: (weeks: number) => `To keep your scholarship, finish each week's lessons within ${weeks} weeks of it opening.`,
  declined: 'Thank you for applying. We could not award you a scholarship this time. You can still continue by paying in full or in 3 parts, and you are welcome to apply again in the next round.',
  expired: 'Your scholarship offer expired because it was not accepted in time. You can apply again in the next round, or continue by paying.',
  paused: 'Your scholarship is paused because you have not been active. Your progress is saved. Write to us to restart it.',

  // ---- the application form
  form: {
    title: 'Apply for a Jua Foundation Scholarship',
    intro: 'About 5 minutes. Your answers save as you go. We do not ask for ID numbers, income or documents: how you learn in weeks 1 and 2 matters most.',
    q1: 'Your details',
    name: 'Full name',
    phone: 'Phone number (WhatsApp)',
    email: 'Email (optional)',
    country: 'Country',
    county: 'County or district',
    q2: 'How old are you?',
    ages: ['18–20', '21–25', '26–30', '31+'],
    q3: 'What are you doing now?',
    doing: ['In school', 'Finished school, looking for work', 'Informal work (jua kali)', 'Employed', 'Running a small business', 'Other'],
    q4: 'How do you usually get internet?',
    internet: ['My own phone data', 'A shared phone', 'The Jua hub', 'A cyber café', 'Wi-Fi at school or work'],
    q5: 'Roughly how much can you afford towards the Jua fee?',
    afford: ['Nothing', 'About US$10', 'About US$25', 'The full US$50'],
    q6: 'Which scholarship are you applying for?',
    q7: 'Why do you want to study with Jua, and how will you use what you learn?',
    q7hint: 'Write a few sentences, or record a short voice note.',
    q8: 'I will complete my weekly lessons and practice, and I will tell two friends about Jua.',
    q9: 'Referral code (optional)',
    saved: 'Saved',
    submit: 'Send my application',
  },

  // ---- paying
  pay: {
    title: 'Pay for your course',
    full: (amount: string) => `Pay in full: ${amount}`,
    parts: (amount: string) => `Pay in 3 parts: ${amount} each`,
    nextPart: (n: number, amount: string) => `Next: part ${n}, ${amount}`,
    howMpesa: 'Pay with M-Pesa (Kenya)',
    howMomo: 'Pay with MTN MoMo (Rwanda)',
    codeLabel: 'Transaction code from your M-Pesa or MoMo message',
    amountLabel: 'Amount you paid',
    sendCode: 'Send my payment code',
    waiting: 'Thank you! We are checking your payment. It usually takes a few hours. You will get a notification.',
    notSet: 'Payment numbers are being set up. Please check again soon, or pay at the Ogwedhi hub.',
    online: 'Pay online (M-Pesa or card)',
    paidAll: 'Your Jua fee is fully paid: every course is open. Thank you!',
    receipt: 'Your receipt is in Documents & certificates.',
  },

  // ---- practice
  practice: {
    title: 'Practice',
    intro: 'Short daily practice from the weeks you have opened. Come back every day to keep your streak.',
    daily: 'Today’s practice',
    dailyHint: '10–15 minutes: this week plus review',
    quizzes: 'Quizzes',
    flashcards: 'Flashcards',
    handsOn: 'Hands-on tasks',
    tutor: 'Practise with the AI tutor',
    challenge: 'Weekly challenge',
    streak: (n: number) => (n === 1 ? '1 day in a row' : `${n} days in a row`),
    noStreak: 'Practise today to start a streak',
    done: 'Done for today. Great work! Come back tomorrow.',
    right: 'Correct!',
    wrong: 'Not quite.',
    next: 'Next',
    tutorLimit: 'That is today’s AI practice. Come back tomorrow for more.',
  },
};
