import type { SupabaseClient } from '@supabase/supabase-js';
import type { AssignmentField, Block, FileKind } from '@/lib/learn/blocks';
import { facilitatorContext } from '@/lib/facilitator';

/** Files learners may hand in, by assignment setting. 20 MB each. */
export const FILE_MAX = 20 * 1024 * 1024;
export const FILE_ACCEPT: Record<FileKind, { label: string; accept: string; ok: (type: string, name: string) => boolean }> = {
  any: { label: 'Any file', accept: '', ok: () => true },
  pdf: { label: 'PDF', accept: 'application/pdf,.pdf', ok: (t, n) => t === 'application/pdf' || /\.pdf$/i.test(n) },
  image: { label: 'Picture', accept: 'image/*', ok: (t) => t.startsWith('image/') },
  document: {
    label: 'Document (PDF, Word, Excel, PowerPoint)',
    accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv',
    ok: (_t, n) => /\.(pdf|docx?|xlsx?|pptx?|od[tsp]|txt|csv)$/i.test(n),
  },
};

export type Assignment = Extract<Block, { type: 'assignment' }>;

/** The assignment block with this id in this lesson, with the lesson's course (or null). */
export async function assignmentAt(admin: SupabaseClient, nodeId: string, blockId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(nodeId) || !/^[\w-]{8,64}$/.test(blockId)) return null;
  const { data } = await admin.from('curriculum_nodes').select('id, title, slug, course_id, blocks').eq('id', nodeId).maybeSingle();
  const b = (data?.blocks as Block[] | null)?.find((x) => x.type === 'assignment' && x.id === blockId);
  return data && b?.type === 'assignment' ? { node: data as { id: string; title: string; slug: string; course_id: string }, block: b } : null;
}

/** May this signed-in person mark work from this programme? Facilitators of it, Learning & support, the super admin. */
export async function mayMark(courseId: string) {
  const ctx = await facilitatorContext();
  return ctx?.allowed && ctx.courseIds.includes(courseId) ? ctx : null;
}

/**
 * Assignments with named fields (capstones). The written answers are kept together as one readable
 * text ("### label" then the answer), so facilitators read them as a page; each file is its own row,
 * with block_id "<block>--<field>--<n>", hidden from the lists and shown with its assignment.
 */
export const FIELD_SEP = '--';
export const fieldFileBlock = (blockId: string, fieldId: string, n: number) => `${blockId}${FIELD_SEP}${fieldId}${FIELD_SEP}${n}`;
export const isFieldFile = (blockId: string) => blockId.includes(FIELD_SEP);
export const fieldOfFile = (blockId: string) => blockId.split(FIELD_SEP)[1] ?? '';
export const takesFiles = (f: AssignmentField) => ['upload', 'link_or_upload', 'long_text_or_upload'].includes(f.kind);
export const FIELD_FILES_MAX = 10;

export function composeFields(fields: AssignmentField[], values: Record<string, string>) {
  return fields
    .map((f) => [f.label, (values[f.id] ?? '').trim()] as const)
    .filter(([, v]) => v)
    .map(([l, v]) => `### ${l}\n${v}`)
    .join('\n\n');
}

export function parseFields(fields: AssignmentField[], text: string | null) {
  const out: Record<string, string> = {};
  if (!text) return out;
  const parts = text.split(/^### /m).filter(Boolean);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const label = (nl < 0 ? part : part.slice(0, nl)).trim();
    const f = fields.find((x) => x.label === label);
    if (f) out[f.id] = (nl < 0 ? '' : part.slice(nl + 1)).trim();
  }
  return out;
}

/** What is still missing before a fields assignment can be handed in (labels), or [] when complete. */
export function missingFields(fields: AssignmentField[], values: Record<string, string>, fileFields: Set<string>) {
  return fields.filter((f) => f.required && !(values[f.id] ?? '').trim() && !(takesFiles(f) && fileFields.has(f.id))).map((f) => f.label);
}
