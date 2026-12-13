/**
 * Copy for /support ("Build Jua's Headquarters"), from docs/SUPPORT_PAGE.md.
 * Anything the spec marks [confirm] is in SUPPORT_CONFIRM with show: false and is not shown
 * until Regan confirms it. Nothing unconfirmed goes live.
 */

export const WHATSAPP_GROUP = 'https://chat.whatsapp.com/E4yZf3ZIvCO5OitZfAfjUx';
export const PHASE1_GOAL = 21_900_000;

export const SUPPORT_CONFIRM = {
  /** Small note under the budget tables. */
  usdNote: { show: false, text: 'US dollar figures use about KSh 129 = US$1 and are rounded. All figures are estimates until quotes arrive.' },
  /** "Is Jua a registered organisation?" Write the exact status and number. */
  registration: { show: false, text: '' },
  /** Payment options in Jua's own name. Contributions stay closed until these are set and shown. */
  payment: {
    show: false,
    mpesa: '', // e.g. 'Paybill 123456, account JUA'
    bank: '', // bank, account name, account number, branch
    card: '', // link for card payments (supporters abroad)
  },
  /** "Can I give from outside Kenya?" method. */
  abroad: { show: false, text: 'Yes, by card or bank transfer.' },
};

/** Real photos of the Ogwedhi hub (put the files in apps/web/public/support/ and set the path). */
export const SUPPORT_PHOTOS: { hero: string | null; today: string | null } = {
  hero: null, // learners at the current hub, faces focused on the screens
  today: null,
};

export const BUILD = [
  { icon: 'building', title: 'Learning wing', text: 'Classrooms and a computer lab, with room for 30 computers in Phase 1 and 50 in Phase 2.' },
  { icon: 'laptop', title: 'School lab', text: 'Nearby schools without computers bring their pupils for weekly digital lessons.' },
  { icon: 'water', title: 'Community water point', text: 'A borehole that also serves neighbours, at a small fee of about KSh 5 a jerrycan, which helps pay for upkeep.' },
  { icon: 'sun', title: 'Solar power and internet', text: 'Lessons keep running during power cuts.' },
  { icon: 'food', title: 'Learner canteen', text: 'Affordable meals for learners and staff.' },
];

export const CHANGES = [
  ['200+ learners a day', 'Room for 200+ learners a day, up from 40.'],
  ['Weekly computer lessons', 'For pupils from nearby schools.'],
  ['Local jobs', 'Facilitators, guards, cleaners and canteen staff from the community.'],
  ['A permanent home', 'A home that no landlord can take away.'],
];

export const PHASE1: [string, string, number][] = [
  ['Land, 2 ha beside a road near Muhoroni', "Easy access for learners and schools, owned in Jua's name", 6_000_000],
  ['Land transfer, survey and legal fees', "Clean title in Jua's name", 300_000],
  ['Learning wing 1 (10 rooms incl. computer lab, about 180 m²), with plans and approvals', 'Classrooms and the computer lab', 7_000_000],
  ['Fence and gate (about 600 m)', 'Keeps learners and equipment safe', 1_600_000],
  ['Borehole, pump and water tank', 'Water for the headquarters and a community water point', 1_200_000],
  ['Electricity connection, solar backup, toilets, washrooms, internet', 'Clean, safe, connected learning', 1_300_000],
  ['30 computers with power backup', 'From 4 computers today to 30 learners at once', 1_050_000],
  ['Desks, chairs and room equipment', 'Comfortable places to learn', 1_000_000],
  ['Learner canteen (kitchen and equipment)', 'Affordable meals on site', 500_000],
  ['Contingency (about 10%)', 'Prices change; we plan for it', 1_950_000],
];

export const PHASE2: [string, number][] = [
  ['Learning wings 2 and 3 (up to 50 rooms in total)', 14_000_000],
  ['20 more computers with power backup', 700_000],
  ['Furniture for the new rooms', 500_000],
  ['Contingency (10%)', 1_500_000],
];

export const GIFTS: [number, string][] = [
  [500, "One learner's month of lessons at the hub"],
  [2_500, 'One metre of the headquarters fence'],
  [6_000, "One learner's full year of learning"],
  [7_000, "A local facilitator's monthly stipend"],
  [35_000, 'One computer with power backup, ready for learners'],
  [100_000, 'Desks and chairs for a full classroom'],
  [1_200_000, 'The borehole and community water point'],
  [7_000_000, 'Learning wing 1, named after you or your organisation if you wish'],
];

export const OTHER_WAYS = [
  ['Donate equipment', 'Used laptops and computers in working condition, chairs, desks, books.'],
  ['Donate building materials', 'Cement, iron sheets, timber, paint.'],
  ['Give your skills', 'Architects, engineers, surveyors, lawyers, accountants, teachers, designers.'],
  ['Open a door', 'Introduce us to a foundation, company, church or county office that funds education.'],
  ['Spread the word', 'Share this page in your WhatsApp groups.'],
];

export const PROMISES = [
  ['Every contribution is recorded', 'and receives a thank-you and a receipt.'],
  ['Quarterly updates', 'in the WhatsApp group and on this page: photos, progress and spending.'],
  ['Real quotes published', 'here as they arrive, replacing our estimates.'],
  ['Money raised for the headquarters is used only for the headquarters.', ''],
  ['Supporters of KSh 35,000 or more', 'are listed on our "Founding supporters" wall, unless you prefer to stay anonymous.'],
];

export const kes = (n: number) => `KSh ${n.toLocaleString('en-US')}`;

/** The headquarters concept drawings (December 2026), in public/support/hq. Concept design for fundraising, not for construction. */
export const HQ_DRAWINGS = [
  { file: 'site-plan', title: 'Site plan', text: 'The 2-hectare compound: the main learning block, sports field, demo garden, canteen and shops, borehole and water kiosk, parking, and land kept for a future phase.' },
  { file: 'floor-plan', title: 'Main learning block', text: 'Two computer labs of 30 seats, a multipurpose hall, reception, admin, mentoring and staff rooms, toilets, and a covered verandah: 520 m².' },
  { file: 'elevation-materials', title: 'Front view and materials', text: 'Machine-cut stone, a solar roof, the gate and fence, the water tower and kiosk, and what each part is built from.' },
  { file: 'cost-plan', title: 'Cost plan', text: 'Where every shilling goes, and the order we build in. Indicative figures, to be confirmed by a quantity surveyor.' },
] as const;
export const HQ_DRAWINGS_PDF = '/support/hq/Jua_HQ_Concept_Drawings.pdf';
