import { PageHeader, Panel } from '@/components/admin/ui';
import { ActionForm } from '@/components/portal/ui';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { siteSettings } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

function Toggle({ name, on, label, hint }: { name: string; on: boolean; label: string; hint: string }) {
  return (
    <label className="flex items-start gap-3 rounded-2xl border border-border bg-white p-4">
      <input type="checkbox" name={name} defaultChecked={on} className="mt-1 accent-amber" />
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        <span className="text-sm text-ink/60">{hint}</span>
      </span>
    </label>
  );
}

/** Switches for sections of the public site that are hidden for now (kept, ready to show again). */
export default async function SiteSettingsPage() {
  await assertAdminPage('communications');
  const s = await siteSettings(createAdminClient());
  return (
    <div className="w-full max-w-3xl">
      <PageHeader title="Public site" description="Show or hide sections of juainstitute.tech. Hidden sections are kept, ready to show again." />
      <Panel title="Sections">
        <ActionForm url="/api/admin/portal" action="site_settings" submit="Save" keep className="space-y-3">
          <Toggle name="show_stats" on={s.show_stats} label="Numbers on the homepage" hint="Learners at the hub, online learners, communities, computers and hubs (edit them in content/site.ts)." />
          <Toggle name="show_team" on={s.show_team} label="Team section on About" hint="The people of Jua Institute." />
          <Toggle name="show_intro_video" on={s.show_intro_video} label="Intro video on About" hint="Turn on once the new video for the Jua Programme is ready." />
        </ActionForm>
      </Panel>
    </div>
  );
}
