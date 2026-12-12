import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { slugFor } from '@/lib/portfolio';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const url = (v: unknown) => (/^https?:\/\/\S+$/.test(text(v, 400)) ? text(v, 400) : '');

/** Save the learner's portfolio; publishing gives it a public address (juainstitute.tech/p/<slug>). */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const { data: cur } = await admin.from('portfolios').select('slug').eq('user_id', user.id).maybeSingle();
  const { data: me } = await admin.from('platform_users').select('first_name, last_name').eq('id', user.id).maybeSingle();
  const row = {
    user_id: user.id,
    headline: text(b.headline, 160),
    about: text(b.about, 2000),
    links: (Array.isArray(b.links) ? b.links : []).slice(0, 8).map((l) => ({ label: text((l as Record<string, unknown>).label, 60), url: url((l as Record<string, unknown>).url) })).filter((l) => l.url),
    items: (Array.isArray(b.items) ? b.items : []).slice(0, 12).map((x) => ({ title: text((x as Record<string, unknown>).title, 120), text: text((x as Record<string, unknown>).text, 1500), url: url((x as Record<string, unknown>).url) })).filter((x) => x.title),
    published: b.published === true,
    slug: cur?.slug ?? slugFor(`${me?.first_name ?? ''} ${me?.last_name ?? ''}`),
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin.from('portfolios').upsert(row);
  if (error) return NextResponse.json({ error: 'Not saved: please try again.' }, { status: 500 });
  return NextResponse.json({ ok: true, slug: row.slug, message: row.published ? 'Saved and published.' : 'Saved (only you can see it).' });
}
