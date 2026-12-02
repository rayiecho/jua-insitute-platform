import type { MetadataRoute } from 'next';
import { createAdminClient } from '@/lib/supabase/admin';
import { PUBLIC_PAGES, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = PUBLIC_PAGES.map((p) => ({ url: `${SITE_URL}${p.path === '/' ? '' : p.path}`, lastModified: now, changeFrequency: 'weekly', priority: p.priority }));
  // Each open course has its own page.
  const { data } = await createAdminClient().from('courses').select('slug').eq('status', 'live');
  for (const c of data ?? []) pages.push({ url: `${SITE_URL}/programs/${c.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 });
  pages.push({ url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 }, { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 });
  return pages;
}
