import type { SupabaseClient } from '@supabase/supabase-js';
import type { Block, FileKind } from '@/lib/learn/blocks';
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
