/**
 * The Jua Programme: 3-month cohorts with an application before the start. The words on /programme
 * and the rules the application API checks both come from here, so they never disagree.
 */

export const COHORT = {
  key: 'cohort-1',
  name: 'Cohort 1',
  places: 100,
  startsLabel: '1 February 2027',
  closesLabel: '15 January 2027',
  /** Applications close at the end of 15 January, Kenya time. */
  closesAt: '2027-01-15T23:59:59+03:00',
  decisionsLabel: '22 January 2027',
  orientationLabel: '25–31 January',
};

export const programmeOpen = (now = Date.now()) => now <= Date.parse(COHORT.closesAt);

export const FEE = { usd: 50, kes: '6,500' };

export type Tier = 'full' | 'p80' | 'p50' | 'self';
export const TIERS: { key: Tier; name: string; places: number; pay: string; short: string }[] = [
  { key: 'full', name: 'Jua Foundation Full Scholarship', places: 30, pay: 'Nothing', short: 'Full Scholarship: you pay nothing' },
  { key: 'p80', name: 'Jua Foundation 80% Scholarship', places: 40, pay: 'US$10 (about KSh 1,300)', short: '80% Scholarship: you pay US$10 (about KSh 1,300)' },
  { key: 'p50', name: 'Jua Foundation 50% Scholarship', places: 20, pay: 'US$25 (about KSh 3,250)', short: '50% Scholarship: you pay US$25 (about KSh 3,250)' },
  { key: 'self', name: 'Self-sponsored', places: 10, pay: 'US$50, in full or in 2 instalments', short: 'Self-sponsored: you pay US$50, in full or in 2 instalments' },
];
export const tierOf = (k: string | null | undefined) => TIERS.find((t) => t.key === k);
export const isTier = (k: unknown): k is Tier => TIERS.some((t) => t.key === k);

/** The 4 quick questions. Each answer key is stored as given. */
export const QUICK = [
  {
    key: 'can_pay',
    q: 'How much of the US$50 (about KSh 6,500) fee could you pay?',
    a: [
      { v: 'all', l: 'All of it, at once or in 2 parts' },
      { v: 'half', l: 'About half: US$25 (about KSh 3,250)' },
      { v: 'little', l: 'A little: about US$10 (about KSh 1,300)' },
      { v: 'none', l: 'Nothing right now' },
    ],
  },
  {
    key: 'income',
    q: 'Who pays for your daily needs?',
    a: [
      { v: 'self_steady', l: 'Me, from steady work or business' },
      { v: 'family_steady', l: 'My family, and they have a steady income' },
      { v: 'unsteady', l: 'Me or my family, but the income is not steady' },
      { v: 'none', l: 'Nobody has a steady income' },
    ],
  },
  {
    key: 'online',
    q: 'How will you get online for the programme?',
    a: [
      { v: 'own', l: 'My own phone or computer, with data' },
      { v: 'shared', l: 'A shared phone or computer' },
      { v: 'hub', l: 'At a Jua hub' },
      { v: 'unsure', l: 'I am not sure yet' },
    ],
  },
  {
    key: 'time',
    q: 'Can you give at least 5 hours a week and attend one live class a week for 3 months?',
    a: [
      { v: 'yes', l: 'Yes' },
      { v: 'mostly', l: 'Mostly, with some busy weeks' },
      { v: 'no', l: 'No, not at the moment' },
    ],
  },
] as const;

export type Quick = Partial<Record<(typeof QUICK)[number]['key'], string>>;

export function quickComplete(q: Quick) {
  return QUICK.every((x) => (x.a as readonly { v: string }[]).some((a) => a.v === q[x.key]));
}

/**
 * The funding option that fits the 4 answers. A suggestion only: the final award depends on the full
 * application and the places left. What you can pay decides it; a steady income moves "nothing" to 80%.
 */
export function suggestTier(q: Quick): Tier {
  const steady = q.income === 'self_steady' || q.income === 'family_steady';
  switch (q.can_pay) {
    case 'all':
      return 'self';
    case 'half':
      return 'p50';
    case 'little':
      return 'p80';
    default:
      return steady ? 'p80' : 'full';
  }
}

export const SITUATIONS = ['In secondary school', 'Finished secondary school', 'At college or university', 'Working', 'Running a small business', 'Looking for work', 'Other'];

/** The decision email for a Jua Programme application, or null if this status sends none. */
export function programmeDecision(status: string, award: Tier | null, name: string, payPlan: string | null): { subject: string; text: string } | null {
  const hi = `Hello ${name.split(/\s+/)[0]},\n\n`;
  const end = `\n\nThe Jua Institute team`;
  const dates = `Orientation runs ${COHORT.orientationLabel}, and the programme starts on ${COHORT.startsLabel}.`;
  const account = 'https://juainstitute.tech/login?next=/dashboard/access';
  const t = tierOf(award);
  switch (status) {
    case 'awarded': {
      if (!t) return null;
      const pay =
        award === 'full'
          ? `You pay nothing. Create your Jua account with this email at ${account} so you are ready for orientation.`
          : award === 'self'
            ? `To confirm your place, create your Jua account with this email at ${account} and pay ${payPlan === 'two' ? 'US$25 now and US$25 by week 6' : 'US$50'} by M-Pesa or MTN MoMo from Access & scholarships.`
            : `To confirm your place, create your Jua account with this email at ${account} and pay your part, ${t.pay}, by M-Pesa or MTN MoMo from Access & scholarships.`;
      return {
        subject: award === 'self' ? `Your place in the Jua Programme, ${COHORT.name}` : `Congratulations: ${t.name}`,
        text: `${hi}${award === 'self' ? `You have a place in the Jua Programme, ${COHORT.name}, as a self-sponsored learner.` : `Congratulations! You have been awarded the ${t.name} for the Jua Programme, ${COHORT.name}.`}\n\n${pay}\n\n${dates}${award === 'self' ? '' : '\n\nYour scholarship stays yours as long as you keep your commitment: at least 5 hours a week and one live class a week. If you miss weeks, we will always warn you first.'}\n\nPlease reply to this email to tell us you are taking your place.${end}`,
      };
    }
    case 'admitted':
      return { subject: `Welcome to the Jua Programme, ${COHORT.name}`, text: `${hi}Your place in the Jua Programme, ${COHORT.name}, is confirmed. Welcome to Jua!\n\n${dates} We will send the orientation details before then.${end}` };
    case 'waitlisted':
      return {
        subject: `Your Jua Programme application: waiting list`,
        text: `${hi}Thank you for applying to the Jua Programme, ${COHORT.name}. The places for the option you need are full for now, so you are on our waiting list. If a place opens before the programme starts on ${COHORT.startsLabel}, we will write to you straight away.\n\nThe next cohorts run June–August 2027 and October–December 2027.${end}`,
      };
    case 'declined':
      return {
        subject: `Your Jua Programme application`,
        text: `${hi}Thank you for applying to the Jua Programme, ${COHORT.name}. We read your application carefully, and we are sorry that we cannot offer you a place in this cohort. Places are limited.\n\nYou are welcome to apply again for the next cohorts, June–August 2027 and October–December 2027. If you would like to know more, reply to this email.${end}`,
      };
    case 'disqualified':
      return {
        subject: `Your Jua Programme application`,
        text: `${hi}Your application to the Jua Programme, ${COHORT.name}, has been disqualified because it did not follow the application rules (https://juainstitute.tech/programme#rules). If you believe this is a mistake, reply to this email and a person will look at it again.${end}`,
      };
    default:
      return null;
  }
}
