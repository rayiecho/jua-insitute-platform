import type { SupabaseClient } from '@supabase/supabase-js';
import { courseRecords, fullName } from '@/lib/portal/core';

/** Everything a portfolio shows: what the learner wrote, plus what Jua knows (programmes, certificates, mission). */
export type PortfolioRow = { slug: string | null; published: boolean; headline: string | null; about: string | null; links: { label: string; url: string }[]; items: { title: string; text: string; url: string }[] };

export async function portfolioData(admin: SupabaseClient, userId: string) {
  const [{ data: row }, { data: user }, records, { data: mission }] = await Promise.all([
    admin.from('portfolios').select('slug, published, headline, about, links, items').eq('user_id', userId).maybeSingle(),
    admin.from('platform_users').select('first_name, last_name').eq('id', userId).maybeSingle(),
    courseRecords(admin, userId),
    admin.from('mission_workspaces').select('data').eq('user_id', userId).maybeSingle(),
  ]);
  const m = (mission?.data ?? {}) as { pitch?: string; prototype?: { what?: string; link?: string }; problem?: { statement?: string } };
  return {
    portfolio: (row ?? { slug: null, published: false, headline: '', about: '', links: [], items: [] }) as PortfolioRow,
    name: fullName(user ?? {}) || 'A Jua learner',
    programmes: records.map((r) => ({ title: r.title, pct: r.pct, certificateId: r.certificateId ?? null })),
    mission: { problem: m.problem?.statement ?? '', pitch: m.pitch ?? '', prototype: m.prototype?.what ?? '', link: m.prototype?.link ?? '' },
  };
}

export const slugFor = (name: string) =>
  `${name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'learner'}-${crypto.randomUUID().slice(0, 4)}`;
