import type { Db } from './core';

/**
 * The people who sign Jua's documents (Registrar, Academic Affairs, Administration, or any other
 * role), set by staff at /admin/certificates. Each says which documents they sign. Kept in
 * app_integrations "signatories". A document with nobody set shows a plain signature line.
 */
export const DOCS = { admission: 'Admission letter', receipt: 'Fee receipts', transcript: 'Transcript', certificate: 'Certificates', award: 'Financial aid award letters' } as const;
export type DocKind = keyof typeof DOCS;
export type Signatory = { id: string; name: string; title: string; signature: string; signs: DocKind[] };

export const SIGNATORIES_KEY = 'signatories';
/** Before the list: one Academic Affairs signatory for certificates. Read once and moved into the list on the next save. */
export const OLD_KEY = 'signatory:academic';
export const TITLES = ['Registrar', 'Head of Academic Affairs', 'Head of Administration', 'Finance Officer', 'Director of Studies'];
/** Who usually signs what, offered when a new person is added. */
export const DEFAULT_SIGNS: Record<string, DocKind[]> = { Registrar: ['admission', 'receipt', 'award'], 'Head of Academic Affairs': ['transcript', 'certificate'], 'Finance Officer': ['receipt'] };
export const isSignature = (v: unknown): v is string => typeof v === 'string' && v.length <= 500_000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v);
const kinds = (v: unknown): DocKind[] => (Array.isArray(v) ? v.filter((k): k is DocKind => typeof k === 'string' && k in DOCS) : []);

export async function signatories(admin: Db): Promise<Signatory[]> {
  const { data } = await admin.from('app_integrations').select('key, value').in('key', [SIGNATORIES_KEY, OLD_KEY]);
  const list = data?.find((d) => d.key === SIGNATORIES_KEY)?.value as { list?: Partial<Signatory>[] } | undefined;
  if (list?.list)
    return list.list
      .filter((s): s is Signatory => !!s.id && !!s.name && isSignature(s.signature))
      .map((s) => ({ id: s.id, name: s.name, title: s.title || 'Signatory', signature: s.signature, signs: kinds(s.signs) }));
  const old = data?.find((d) => d.key === OLD_KEY)?.value as { name?: string; title?: string; signature?: string } | undefined;
  return old?.name && isSignature(old.signature) ? [{ id: 'academic', name: old.name, title: old.title || 'Head of Academic Affairs', signature: old.signature, signs: ['certificate', 'transcript'] }] : [];
}

/** Who signs this kind of document (at most two, in the order staff added them). */
export async function signersFor(admin: Db, kind: DocKind) {
  return (await signatories(admin)).filter((s) => s.signs.includes(kind)).slice(0, 2);
}
