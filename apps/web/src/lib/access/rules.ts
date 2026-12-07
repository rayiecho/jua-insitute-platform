/**
 * The Jua access rules, as one pure function (no database), so they can be tested on their own.
 * See docs/access-and-scholarships-plan.md.
 *
 *   - Week n of a course opens 7 × (n − 1) days after the learner's own start date (Kenya midnight).
 *   - Weeks 1 to free_weeks are free for everyone.
 *   - Later weeks need an access status: staff, hub learner, Jua Foundation Scholarship (Full,
 *     80% or 50%, the rest paid), or paid. Paid weeks are split into up to max_instalments blocks;
 *     money paid opens blocks in order. The certificate needs everything owed to be paid.
 *   - Grace: once something is paid, a block stays open grace_days after it falls due.
 *   - Review extension: while a scholarship application waits, the first paid week stays open
 *     review_extension_days after it opens.
 * Nothing here ever deletes progress: it only says what is open now.
 */

export type Tier = 'full' | 'p80' | 'p50';
export const TIER_PCT: Record<Tier, number> = { full: 100, p80: 80, p50: 50 };

export type RuleSettings = {
  free_weeks: number;
  course_price_usd: number;
  max_instalments: number;
  grace_days: number;
  hub_learners_free: boolean;
  review_extension_days: number;
};

export type AccessInput = {
  now: number;
  /** When the learner joined this course (ms). */
  startedAt: number;
  /** Highest week number in the course. */
  totalWeeks: number;
  settings: RuleSettings;
  staff?: boolean;
  hub?: boolean;
  /** The learner's fixed price for this course, if they have chosen one; else the setting. */
  priceUsd?: number | null;
  /** Everything confirmed paid for this course, in US$. */
  paidUsd?: number;
  /** Scholarship: the tier that counts (awarded or accepted, not paused), if any. */
  scholarshipTier?: Tier | null;
  /** A scholarship application is submitted or under review. */
  reviewWaiting?: boolean;
  /** Optional: the last week of each paid block for this course, e.g. [4, 6, 8]. */
  blockEnds?: number[] | null;
  /** Optional: weeks that need access stay open until this time (the one-time welcome for learners who joined before the model began). */
  openUntil?: number | null;
};

export type Block = { index: number; fromWeek: number; toWeek: number; amountUsd: number; dueAt: number; paid: boolean };
export type Status = 'staff' | 'hub' | 'scholar_full' | 'scholar_partial' | 'paid' | 'paying' | 'free_only';
export type WeekState = { week: number; open: boolean; opensAt: number; reason: null | 'not_yet' | 'access'; via: null | 'free' | 'covered' | 'grace' | 'review' };

export type Access = {
  status: Status;
  priceUsd: number;
  coveredPct: number;
  owedUsd: number;
  paidUsd: number;
  remainingUsd: number;
  blocks: Block[];
  /** Days left in the free weeks (0 once they are over). */
  freeDaysLeft: number;
  /** The first paid week, and when it opens. */
  gateWeek: number;
  gateOpensAt: number;
  certificate: boolean;
  week: (n: number) => WeekState;
};

const DAY = 86_400_000;
const KENYA = 3 * 3_600_000;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Midnight (Kenya time) of the day the learner started. */
export function startDay(startedAt: number) {
  return Math.floor((startedAt + KENYA) / DAY) * DAY - KENYA;
}
export function weekOpensAt(startedAt: number, n: number) {
  return startDay(startedAt) + 7 * DAY * Math.max(0, n - 1);
}

/** Split weeks first..last into k blocks: either the configured ends, or as evenly as possible (earlier blocks never shorter). */
export function splitBlocks(first: number, last: number, k: number, ends?: number[] | null): [number, number][] {
  if (last < first) return [];
  const count = last - first + 1;
  const n = Math.max(1, Math.min(k, count));
  const given = (ends ?? []).filter((e) => e >= first && e < last).sort((a, b) => a - b).slice(0, n - 1);
  const cuts: number[] = [];
  if (given.length === n - 1) cuts.push(...given);
  else {
    let at = first - 1;
    for (let i = 0; i < n - 1; i++) {
      at += Math.ceil((count - (at - first + 1)) / (n - i));
      cuts.push(at);
    }
  }
  const out: [number, number][] = [];
  let from = first;
  for (const c of [...cuts, last]) {
    out.push([from, c]);
    from = c + 1;
  }
  return out;
}

export function computeAccess(i: AccessInput): Access {
  const s = i.settings;
  const free = Math.max(0, Math.floor(s.free_weeks));
  const price = round2(Math.max(0, i.priceUsd ?? s.course_price_usd));
  const tier = i.scholarshipTier ?? null;
  const coveredPct = tier ? TIER_PCT[tier] : 0;
  const owed = round2(price * (1 - coveredPct / 100));
  const paid = round2(Math.max(0, i.paidUsd ?? 0));
  const remaining = Math.max(0, round2(owed - paid));
  const gateWeek = free + 1;
  const gateOpensAt = weekOpensAt(i.startedAt, gateWeek);

  const unlimited = !!i.staff || (!!i.hub && s.hub_learners_free) || owed <= 0.01 || remaining <= 0.01;
  const status: Status = i.staff ? 'staff' : i.hub && s.hub_learners_free ? 'hub' : tier === 'full' ? 'scholar_full' : tier ? 'scholar_partial' : remaining <= 0.01 ? 'paid' : paid > 0 ? 'paying' : 'free_only';

  const ranges = splitBlocks(gateWeek, i.totalWeeks, Math.max(1, Math.floor(s.max_instalments)), i.blockEnds);
  const per = ranges.length ? owed / ranges.length : 0;
  const blocksPaid = unlimited ? ranges.length : per > 0 ? Math.floor((paid + 0.01) / per) : ranges.length;
  const blocks: Block[] = ranges.map(([from, to], index) => ({ index, fromWeek: from, toWeek: to, amountUsd: round2(per), dueAt: weekOpensAt(i.startedAt, from), paid: index < blocksPaid }));

  const week = (n: number): WeekState => {
    const opensAt = weekOpensAt(i.startedAt, n);
    const base = { week: n, opensAt };
    if (i.now < opensAt && !i.staff) return { ...base, open: false, reason: 'not_yet', via: null };
    if (n <= free) return { ...base, open: true, reason: null, via: 'free' };
    if (unlimited) return { ...base, open: true, reason: null, via: 'covered' };
    const b = blocks.find((x) => n >= x.fromWeek && n <= x.toWeek);
    if (!b) return { ...base, open: true, reason: null, via: 'covered' };
    if (b.paid) return { ...base, open: true, reason: null, via: 'covered' };
    if (paid > 0 && i.now < b.dueAt + s.grace_days * DAY) return { ...base, open: true, reason: null, via: 'grace' };
    if (i.openUntil && i.now < i.openUntil) return { ...base, open: true, reason: null, via: 'grace' };
    if (i.reviewWaiting && n === gateWeek && i.now < gateOpensAt + s.review_extension_days * DAY) return { ...base, open: true, reason: null, via: 'review' };
    return { ...base, open: false, reason: 'access', via: null };
  };

  return {
    status,
    priceUsd: price,
    coveredPct,
    owedUsd: owed,
    paidUsd: paid,
    remainingUsd: unlimited ? 0 : remaining,
    blocks,
    freeDaysLeft: Math.max(0, Math.ceil((gateOpensAt - i.now) / DAY)),
    gateWeek,
    gateOpensAt,
    certificate: unlimited,
    week,
  };
}
