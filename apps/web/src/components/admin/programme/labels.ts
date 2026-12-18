import type { ProgrammeApp } from '@/lib/programme';

/** Shared by the applications list and one applicant's page (Admin → Programme applications). */
export const FILTERS: [string, string][] = [
  ['waiting', 'To decide'],
  ['offered', 'Offered'],
  ['admitted', 'Admitted'],
  ['awaiting_payment', 'Paying: not paid yet'],
  ['conditional', 'On condition'],
  ['flagged', 'Flagged'],
  ['waitlisted', 'Waiting list'],
  ['declined', 'Declined'],
  ['disqualified', 'Disqualified'],
  ['not_admitted', 'Not admitted'],
  ['expired', 'Offer expired'],
  ['all', 'All sent'],
  ['draft', 'Started, not sent'],
];

export const STATUS: Record<string, { l: string; tone: 'green' | 'amber' | 'red' | 'neutral' | 'dark' }> = {
  draft: { l: 'Not sent', tone: 'neutral' },
  received: { l: 'To decide', tone: 'amber' },
  reviewing: { l: 'Reviewing', tone: 'amber' },
  shortlisted: { l: 'Shortlisted', tone: 'dark' },
  conditional: { l: 'On condition', tone: 'amber' },
  awaiting_payment: { l: 'Not paid yet', tone: 'amber' },
  offered: { l: 'Offered', tone: 'dark' },
  admitted: { l: 'Admitted', tone: 'green' },
  waitlisted: { l: 'Waiting list', tone: 'neutral' },
  declined: { l: 'Declined', tone: 'red' },
  disqualified: { l: 'Disqualified', tone: 'red' },
  not_admitted: { l: 'Not admitted', tone: 'neutral' },
  withdrawn: { l: 'Withdrawn', tone: 'neutral' },
  expired: { l: 'Offer expired', tone: 'neutral' },
};
export const statusOf = (s: string) => STATUS[s] ?? { l: s.replace(/_/g, ' '), tone: 'neutral' as const };

export const WAITING = ['received', 'reviewing', 'shortlisted'];
export const isFlagged = (a: ProgrammeApp) => (a.flags?.length ?? 0) > 0 || a.repeat_attempts > 0;

export function matches(a: ProgrammeApp, f: string) {
  if (f === 'draft') return a.status === 'draft';
  if (a.status === 'draft') return false;
  if (f === 'all') return true;
  if (f === 'waiting') return WAITING.includes(a.status);
  if (f === 'flagged') return isFlagged(a);
  return a.status === f;
}

/** How they will fund their place, in words. */
export function fundingLabel(a: ProgrammeApp & { funding?: string | null }) {
  if (a.funding === 'self') return a.pay_plan === 'two' ? 'Paying: 2 instalments' : 'Paying: at once';
  if (a.funding === 'aid') return 'Scholarship';
  return '—';
}

export const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' }) : '—';
