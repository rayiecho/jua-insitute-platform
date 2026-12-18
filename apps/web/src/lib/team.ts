import type { createAdminClient } from '@/lib/supabase/admin';
import { COHORT } from '@/content/programme';
import { SITE_URL } from '@/lib/programme';

type Db = ReturnType<typeof createAdminClient>;

/**
 * Jua's marketing team: leads (people who bring applicants) and the team kit (posters and videos they share).
 *
 * A lead is a row in `marketers` with a code in `referral_codes` (the same list as Admin → Access → Referrals).
 * Their link opens /apply?ref=CODE; the form fills in the referral code, and the application keeps it in
 * programme_applications.referral, so staff see which lead brought each applicant.
 *
 * The kit is kept in app_integrations (key team_kit). Its files are public (media.juainstitute.tech), shown on
 * /team and on each lead's own page /team/CODE (no sign-in).
 */

export type Lead = { id: string; name: string; phone: string | null; email: string | null; active: boolean; code: string; created_at: string };
export type KitFile = { label: string; url: string; kind: 'image' | 'video' };
export type KitItem = { id: string; title: string; caption: string; preview: string | null; files: KitFile[]; ad_id?: string; added_at: string };

export const CODE_RE = /^[A-Z0-9-]{3,40}$/;
export const cleanCode = (v: unknown) => (typeof v === 'string' ? v.trim().toUpperCase().slice(0, 40) : '');

/** The link a lead shares: the application form, with their code. */
export const leadLink = (code: string) => `${SITE_URL}/apply?ref=${encodeURIComponent(code)}`;
/** The lead's own page: their link, QR code, the kit, and how many applications came through them. */
export const leadPage = (code: string) => `${SITE_URL}/team/${encodeURIComponent(code)}`;

/** Every lead with a code, newest last. */
export async function marketingLeads(admin: Db): Promise<Lead[]> {
  const [{ data: people }, { data: codes }] = await Promise.all([
    admin.from('marketers').select('id, name, phone, email, active, created_at').order('created_at'),
    admin.from('referral_codes').select('code, marketer_id').not('marketer_id', 'is', null),
  ]);
  const codeOf = new Map((codes ?? []).map((c) => [c.marketer_id as string, c.code as string]));
  return (people ?? [])
    .filter((p) => codeOf.has(p.id))
    .map((p) => ({ id: p.id, name: p.name, phone: p.phone ?? null, email: p.email ?? null, active: p.active !== false, code: codeOf.get(p.id)!, created_at: p.created_at }));
}

export async function leadByCode(admin: Db, raw: string): Promise<Lead | null> {
  const code = cleanCode(raw);
  if (!CODE_RE.test(code)) return null;
  const { data: rc } = await admin.from('referral_codes').select('code, marketer_id').eq('code', code).maybeSingle();
  if (!rc?.marketer_id) return null;
  const { data: p } = await admin.from('marketers').select('id, name, phone, email, active, created_at').eq('id', rc.marketer_id).maybeSingle();
  if (!p) return null;
  return { id: p.id, name: p.name, phone: p.phone ?? null, email: p.email ?? null, active: p.active !== false, code: rc.code, created_at: p.created_at };
}

/** Applications sent with each code, this cohort (drafts are not counted). */
export async function applicationsByCode(admin: Db) {
  const { data } = await admin.from('programme_applications').select('referral, status, funding').eq('cohort', COHORT.key).neq('status', 'draft').not('referral', 'is', null).limit(5000);
  const by = new Map<string, { sent: number; aid: number; self: number; admitted: number }>();
  for (const r of data ?? []) {
    const code = cleanCode(r.referral);
    if (!code) continue;
    const x = by.get(code) ?? { sent: 0, aid: 0, self: 0, admitted: 0 };
    x.sent++;
    if (r.funding === 'self') x.self++;
    else x.aid++;
    if (['offered', 'admitted'].includes(r.status)) x.admitted++;
    by.set(code, x);
  }
  return by;
}

// ------------------------------------------------------------------ the kit
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isMedia = (u: string) => /^https:\/\/media\.juainstitute\.tech\/[\w./-]+$/.test(u);

function cleanItem(v: unknown): KitItem | null {
  const o = (v ?? {}) as Record<string, unknown>;
  const files = (Array.isArray(o.files) ? o.files : [])
    .map((f) => f as Record<string, unknown>)
    .map((f) => ({ label: str(f.label, 60) || 'Download', url: str(f.url, 400), kind: f.kind === 'video' ? 'video' : 'image' }) as KitFile)
    .filter((f) => isMedia(f.url))
    .slice(0, 4);
  const id = str(o.id, 40);
  if (!id || !files.length) return null;
  const preview = str(o.preview, 400);
  return { id, title: str(o.title, 120) || 'Jua', caption: str(o.caption, 1500), preview: isMedia(preview) ? preview : null, files, ad_id: str(o.ad_id, 40) || undefined, added_at: str(o.added_at, 40) || new Date(0).toISOString() };
}

/** The posters and videos on the team page, newest first. */
export async function teamKit(admin: Db): Promise<KitItem[]> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'team_kit').maybeSingle();
  const items = ((data?.value as { items?: unknown[] } | null)?.items ?? []).map(cleanItem).filter((x): x is KitItem => Boolean(x));
  return items.sort((a, b) => b.added_at.localeCompare(a.added_at));
}

export async function saveTeamKit(admin: Db, items: KitItem[]) {
  return admin.from('app_integrations').upsert({ key: 'team_kit', value: { items: items.slice(0, 200) }, updated_at: new Date().toISOString() });
}

export const kitItem = cleanItem;

/**
 * The message to post with a poster or video, with the right link in it: {link} is replaced by the
 * lead's link (or the plain apply link); a message without {link} gets the link at the end.
 */
export function captionWith(caption: string, link: string) {
  const text = caption.trim() || `Jua Institute ${COHORT.name}: practical digital skills, close to home. Applications are open, with Jua Foundation Scholarships.`;
  return text.includes('{link}') ? text.replaceAll('{link}', link) : `${text}\n\nApply here: ${link}`;
}
