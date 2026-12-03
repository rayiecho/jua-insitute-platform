import { SITE } from '@/content/site';
import type { Db } from './core';

/** Facilitators' photos are kept as small JPEGs under app_integrations "fac_photo:<id>", and served by /api/facilitator/photo/<id>. */
export const photoKey = (id: string) => `fac_photo:${id}`;
export const isPhoto = (v: unknown): v is string => typeof v === 'string' && v.length <= 260_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v);

export async function savePhoto(admin: Db, id: string, photo: string) {
  return admin.from('app_integrations').upsert({ key: photoKey(id), value: { photo }, updated_at: new Date().toISOString() });
}

/** Photo address for each facilitator (null when there is none). The founder's site photo is used until they add another. */
export async function photoUrls(admin: Db, people: { id: string; name: string }[]): Promise<Map<string, string | null>> {
  const { data } = people.length ? await admin.from('app_integrations').select('key, updated_at').in('key', people.map((p) => photoKey(p.id))) : { data: [] };
  return new Map(
    people.map((p) => {
      const row = (data ?? []).find((d) => d.key === photoKey(p.id));
      return [p.id, row ? `/api/facilitator/photo/${p.id}?v=${new Date(row.updated_at).getTime()}` : p.name.trim().toLowerCase() === SITE.founder.name.toLowerCase() ? SITE.founder.photo : null];
    }),
  );
}
