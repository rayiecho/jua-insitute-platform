import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Switches for the public site (app_integrations key "site"), set in Admin → Public site.
 * Hidden sections are kept in the code, ready to show again.
 */
export type SiteSettings = { show_stats: boolean; show_team: boolean; show_intro_video: boolean };
export const SITE_DEFAULTS: SiteSettings = { show_stats: false, show_team: false, show_intro_video: false };

export async function siteSettings(admin: SupabaseClient): Promise<SiteSettings> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'site').maybeSingle();
  const v = (data?.value ?? {}) as Partial<SiteSettings>;
  return {
    show_stats: typeof v.show_stats === 'boolean' ? v.show_stats : SITE_DEFAULTS.show_stats,
    show_team: typeof v.show_team === 'boolean' ? v.show_team : SITE_DEFAULTS.show_team,
    show_intro_video: typeof v.show_intro_video === 'boolean' ? v.show_intro_video : SITE_DEFAULTS.show_intro_video,
  };
}
