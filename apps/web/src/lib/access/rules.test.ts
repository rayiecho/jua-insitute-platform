// Tests for the access rules. Run: npm run test:access (in apps/web).
// The most important rule: nobody reaches week 3 without a valid access status.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeAccess, splitBlocks, weekOpensAt, type AccessInput } from './rules.ts';

const DAY = 86_400_000;
const START = Date.parse('2027-01-04T09:30:00+03:00'); // a Monday morning in Kenya
const settings = { free_weeks: 2, course_price_usd: 50, max_instalments: 3, grace_days: 5, hub_learners_free: true, review_extension_days: 7 };
const at = (days: number) => weekOpensAt(START, 1) + days * DAY + 3_600_000; // 1 a.m. on that day
const base = (o: Partial<AccessInput> = {}): AccessInput => ({ now: at(0), startedAt: START, totalWeeks: 7, settings, ...o });

test('weeks open one at a time from the start day, at Kenya midnight', () => {
  const a = computeAccess(base({ now: at(0) }));
  assert.equal(a.week(1).open, true);
  assert.equal(a.week(2).open, false);
  assert.equal(a.week(2).reason, 'not_yet');
  assert.equal(new Date(a.week(2).opensAt).toISOString(), '2027-01-10T21:00:00.000Z'); // 11 Jan, 00:00 Kenya
  assert.equal(computeAccess(base({ now: at(7) })).week(2).open, true);
});

test('weeks 1 and 2 are free for everyone, with no payment and no application', () => {
  const a = computeAccess(base({ now: at(13) }));
  assert.equal(a.week(1).via, 'free');
  assert.equal(a.week(2).via, 'free');
  assert.equal(a.status, 'free_only');
  assert.equal(a.freeDaysLeft, 1);
});

test('NOBODY reaches week 3 or later without an access status', () => {
  for (const day of [14, 20, 30, 60, 365]) {
    const a = computeAccess(base({ now: at(day) }));
    for (let w = 3; w <= 7; w++) {
      assert.equal(a.week(w).open, false, `week ${w} on day ${day}`);
      assert.equal(a.week(w).reason, a.week(w).opensAt > at(day) ? 'not_yet' : 'access');
    }
    assert.equal(a.certificate, false);
  }
});

test('a scholarship application still under review keeps week 3 open for 7 extra days, then locks', () => {
  assert.equal(computeAccess(base({ now: at(15), reviewWaiting: true })).week(3).via, 'review');
  assert.equal(computeAccess(base({ now: at(20), reviewWaiting: true })).week(3).open, true);
  assert.equal(computeAccess(base({ now: at(21), reviewWaiting: true })).week(3).open, false);
  // The extension is for week 3 only.
  assert.equal(computeAccess(base({ now: at(21), reviewWaiting: true })).week(4).open, false);
});

test('a Full Scholarship opens everything, certificate included', () => {
  const a = computeAccess(base({ now: at(60), scholarshipTier: 'full' }));
  assert.equal(a.status, 'scholar_full');
  for (let w = 1; w <= 7; w++) assert.equal(a.week(w).open, true);
  assert.equal(a.owedUsd, 0);
  assert.equal(a.certificate, true);
});

test('partial scholarships: 80% leaves US$10 to pay, 50% leaves US$25', () => {
  assert.equal(computeAccess(base({ scholarshipTier: 'p80' })).owedUsd, 10);
  assert.equal(computeAccess(base({ scholarshipTier: 'p50' })).owedUsd, 25);
  const unpaid = computeAccess(base({ now: at(30), scholarshipTier: 'p80' }));
  assert.equal(unpaid.week(3).open, false);
  const paid = computeAccess(base({ now: at(60), scholarshipTier: 'p80', paidUsd: 10 }));
  assert.equal(paid.week(7).open, true);
  assert.equal(paid.certificate, true);
});

test('instalments: weeks 3-4, 5-6, 7; each part opens its block, the certificate needs all three', () => {
  assert.deepEqual(splitBlocks(3, 7, 3), [[3, 4], [5, 6], [7, 7]]);
  const one = computeAccess(base({ now: at(60), paidUsd: 16.67 }));
  assert.equal(one.status, 'paying');
  assert.equal(one.week(3).open, true);
  assert.equal(one.week(4).open, true);
  assert.equal(one.week(5).open, false);
  assert.equal(one.certificate, false);
  const two = computeAccess(base({ now: at(60), paidUsd: 33.34 }));
  assert.equal(two.week(6).open, true);
  assert.equal(two.week(7).open, false);
  const all = computeAccess(base({ now: at(60), paidUsd: 50 }));
  assert.equal(all.week(7).open, true);
  assert.equal(all.certificate, true);
  assert.equal(all.status, 'paid');
});

test('grace: after a first payment, the next block stays open 5 days after it falls due', () => {
  // Block 2 (weeks 5-6) falls due when week 5 opens: day 28.
  assert.equal(computeAccess(base({ now: at(30), paidUsd: 16.67 })).week(5).via, 'grace');
  assert.equal(computeAccess(base({ now: at(32), paidUsd: 16.67 })).week(5).open, true);
  assert.equal(computeAccess(base({ now: at(33), paidUsd: 16.67 })).week(5).open, false);
  // No grace for a first payment: week 3 locks the day it opens.
  assert.equal(computeAccess(base({ now: at(14) })).week(3).open, false);
});

test('configured block ends are used when they fit', () => {
  assert.deepEqual(splitBlocks(3, 11, 3, [5, 8]), [[3, 5], [6, 8], [9, 11]]);
  assert.deepEqual(splitBlocks(3, 11, 3, [99]), [[3, 5], [6, 8], [9, 11]]);
  assert.deepEqual(splitBlocks(3, 4, 3), [[3, 3], [4, 4]]);
});

test('hub learners (setting on) and staff get everything; hub learners need the setting', () => {
  assert.equal(computeAccess(base({ now: at(60), hub: true })).week(7).open, true);
  assert.equal(computeAccess(base({ now: at(60), hub: true, settings: { ...settings, hub_learners_free: false } })).week(7).open, false);
  const staff = computeAccess(base({ now: at(0), staff: true }));
  assert.equal(staff.week(7).open, true); // staff can preview future weeks
});

test('the founding price (US$25) splits into smaller instalments', () => {
  const a = computeAccess(base({ now: at(60), priceUsd: 25, paidUsd: 8.34 }));
  assert.equal(a.owedUsd, 25);
  assert.equal(a.week(4).open, true);
  assert.equal(a.week(5).open, false);
});

test('a short course with only free weeks is entirely free', () => {
  const a = computeAccess(base({ now: at(30), totalWeeks: 2 }));
  assert.equal(a.week(2).open, true);
  assert.equal(a.blocks.length, 0);
});

test('learners who joined before launch get a one-time open period, then the normal rules', () => {
  const until = at(40);
  assert.equal(computeAccess(base({ now: at(39), openUntil: until })).week(5).via, 'grace');
  assert.equal(computeAccess(base({ now: at(41), openUntil: until })).week(5).open, false);
  // It never opens a week before its date.
  assert.equal(computeAccess(base({ now: at(10), openUntil: until })).week(3).reason, 'not_yet');
});
