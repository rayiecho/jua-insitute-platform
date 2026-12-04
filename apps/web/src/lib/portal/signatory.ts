import type { Db } from './core';

/**
 * The second person who signs certificates (Academic Affairs), set by staff at
 * /admin/certificates. Kept in app_integrations; nothing shows until a name and signature are set.
 */
export type Signatory = { name: string; title: string; signature: string };
export const SIGNATORY_KEY = 'signatory:academic';
export const DEFAULT_TITLE = 'Head of Academic Affairs';
export const isSignature = (v: unknown): v is string => typeof v === 'string' && v.length <= 500_000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v);

export async function academicSignatory(admin: Db): Promise<Signatory | null> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', SIGNATORY_KEY).maybeSingle();
  const v = data?.value as Partial<Signatory> | undefined;
  return v?.name && isSignature(v.signature) ? { name: v.name, title: v.title || DEFAULT_TITLE, signature: v.signature } : null;
}
