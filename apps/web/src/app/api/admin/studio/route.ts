import { NextResponse } from 'next/server';
import { moveToBin } from '@/lib/recycle';
import { requireAdmin } from '@/lib/auth/guards';
import { notifyMany, programmeLearners } from '@/lib/portal/core';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Block } from '@/lib/learn/blocks';

/**
 * The content studio (Admin → Content studio): programmes → weeks → lessons, edited in the browser.
 * Every save keeps the lesson's previous version (curriculum_node_versions), and marks the lesson as
 * studio-owned (studio_edited_at) so the file loader never overwrites it.
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const BLOCK_TYPES = new Set(['video', 'text', 'tip', 'warning', 'code', 'illustration', 'try', 'quiz', 'practice', 'results', 'share', 'resource', 'essay', 'puzzle', 'assignment']);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'lesson';

/** Plain text of a lesson (search, the AI tutor's context). */
function plain(blocks: Block[]) {
  return blocks
    .map((b) => {
      if (b.type === 'text' || b.type === 'tip' || b.type === 'warning' || b.type === 'code') return b.text;
      if (b.type === 'quiz') return b.questions.map((q) => q.q).join('\n');
      if (b.type === 'essay') return b.prompt;
      if (b.type === 'resource') return b.title ?? '';
      return '';
    })
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 60_000);
}

export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('content');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const by = user?.email ?? 'staff';
  const now = new Date().toISOString();

  switch (b.action) {
    // ---------------------------------------------------------------- weeks
    case 'add_week': {
      const courseId = text(b.course_id, 40);
      const { data: last } = await admin.from('course_weeks').select('week_number').eq('course_id', courseId).order('week_number', { ascending: false }).limit(1).maybeSingle();
      const title = text(b.title, 120) || 'New week';
      const { error } = await admin.from('course_weeks').insert({ course_id: courseId, week_number: (last?.week_number ?? 0) + 1, title, summary: text(b.summary, 400), is_final_assessment: /capstone|final project/i.test(title) });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Week added.' });
    }
    case 'rename_week': {
      const title = text(b.title, 120);
      if (!title) return bad('Give the week a title.');
      const { error } = await admin.from('course_weeks').update({ title, summary: text(b.summary, 400), is_final_assessment: /capstone|final project/i.test(title) }).eq('id', text(b.week_id, 40));
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Saved.' });
    }
    case 'delete_week': {
      const id = text(b.week_id, 40);
      const { count } = await admin.from('curriculum_nodes').select('id', { count: 'exact', head: true }).eq('week_id', id);
      if (count) return bad('Move or archive its lessons first.');
      const { data: wk } = await admin.from('course_weeks').select('week_number, title').eq('id', id).maybeSingle();
      const r = await moveToBin(admin, { area: 'Content', label: `Empty week: Week ${wk?.week_number ?? ''} ${wk?.title ?? ''}`.trim(), by: user.email ?? '', parts: [{ table: 'course_weeks', match: { id } }] });
      return !r.ok ? bad(r.error, 500) : NextResponse.json({ ok: true, message: 'Week moved to the recycle bin.' });
    }

    // ---------------------------------------------------------------- lessons
    case 'add_lesson': {
      const weekId = text(b.week_id, 40);
      const { data: week } = await admin.from('course_weeks').select('id, course_id').eq('id', weekId).maybeSingle();
      if (!week) return bad('Week not found.', 404);
      const title = text(b.title, 160) || 'New lesson';
      const { data: last } = await admin.from('curriculum_nodes').select('sequence_order').eq('week_id', weekId).order('sequence_order', { ascending: false }).limit(1).maybeSingle();
      const { data, error } = await admin
        .from('curriculum_nodes')
        .insert({
          course_id: week.course_id,
          week_id: weekId,
          title,
          slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 6)}`,
          sequence_order: (last?.sequence_order ?? 0) + 1,
          markdown_content: '',
          lesson_type: 'video',
          blocks: [],
          goal: '',
          content_status: 'draft',
          studio_edited_at: now,
        })
        .select('id')
        .single();
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, id: data.id, message: 'Lesson added as a draft.' });
    }
    case 'move_lesson': {
      const id = text(b.id, 40);
      const { data: n } = await admin.from('curriculum_nodes').select('id, week_id, sequence_order').eq('id', id).maybeSingle();
      if (!n?.week_id) return bad('Lesson not found.', 404);
      if (b.week_id) {
        // To another week: at its end.
        const to = text(b.week_id, 40);
        const { data: last } = await admin.from('curriculum_nodes').select('sequence_order').eq('week_id', to).order('sequence_order', { ascending: false }).limit(1).maybeSingle();
        const { error } = await admin.from('curriculum_nodes').update({ week_id: to, sequence_order: (last?.sequence_order ?? 0) + 1, studio_edited_at: now }).eq('id', id);
        return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Moved.' });
      }
      const up = b.dir === 'up';
      const { data: list } = await admin.from('curriculum_nodes').select('id, sequence_order').eq('week_id', n.week_id).order('sequence_order').order('created_at');
      const order = (list ?? []).map((x) => x.id);
      const i = order.indexOf(id);
      const j = up ? i - 1 : i + 1;
      if (i < 0 || j < 0 || j >= order.length) return NextResponse.json({ ok: true });
      [order[i], order[j]] = [order[j], order[i]];
      // Renumber the week in its new order (keeps the starting test, which has an order below 0, first).
      const base = Math.min(0, ...(list ?? []).map((x) => x.sequence_order));
      await Promise.all(order.map((oid, k) => admin.from('curriculum_nodes').update({ sequence_order: base + k, ...(oid === id ? { studio_edited_at: now } : {}) }).eq('id', oid)));
      return NextResponse.json({ ok: true });
    }
    case 'archive_lesson': {
      const id = text(b.id, 40);
      await admin.from('enrollments').update({ last_viewed_node_id: null }).eq('last_viewed_node_id', id);
      const { error } = await admin.from('curriculum_nodes').update({ week_id: null, content_status: 'draft', studio_edited_at: now }).eq('id', id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Archived: hidden from learners, kept with its history.' });
    }
    case 'save_lesson': {
      const id = text(b.id, 40);
      const { data: cur } = await admin.from('curriculum_nodes').select('id, title, goal, blocks, content_status, course_id, slug, week_id').eq('id', id).maybeSingle();
      if (!cur) return bad('Lesson not found.', 404);
      const blocks = (Array.isArray(b.blocks) ? b.blocks : []) as Block[];
      if (blocks.length > 200) return bad('Too many blocks.');
      const odd = blocks.find((x) => !x || typeof x !== 'object' || !BLOCK_TYPES.has((x as { type: string }).type));
      if (odd) return bad(`Unknown block: ${JSON.stringify(odd).slice(0, 60)}`);
      // Every assignment keeps a permanent id (learners' work is filed under it), and needs a way to hand it in.
      for (const x of blocks) {
        if (x.type !== 'assignment') continue;
        if (typeof x.id !== 'string' || !/^[\w-]{8,64}$/.test(x.id)) x.id = crypto.randomUUID();
        x.submit = (Array.isArray(x.submit) ? x.submit : []).filter((m) => m === 'text' || m === 'file' || m === 'link');
        if (!x.submit.length) return bad('Each assignment needs at least one way to hand it in.');
        if (!String(x.instructions ?? '').trim()) return bad('Each assignment needs instructions.');
      }
      const title = text(b.title, 160);
      if (!title) return bad('Give the lesson a title.');
      const status = ['draft', 'reviewed', 'live'].includes(String(b.content_status)) ? String(b.content_status) : cur.content_status;
      await admin.from('curriculum_node_versions').insert({ node_id: id, title: cur.title, goal: cur.goal, blocks: cur.blocks, content_status: cur.content_status, saved_by: by });
      const hasQuiz = blocks.some((x) => x.type === 'quiz');
      const { error } = await admin
        .from('curriculum_nodes')
        .update({
          title,
          goal: text(b.goal, 400),
          duration_min: Number(b.duration_min) > 0 ? Math.round(Number(b.duration_min)) : null,
          content_status: status,
          blocks,
          markdown_content: plain(blocks),
          lesson_type: hasQuiz && blocks.every((x) => x.type === 'quiz' || x.type === 'text') ? 'quiz' : 'video',
          studio_edited_at: now,
        })
        .eq('id', id);
      if (error) return bad(error.message, 500);
      // A lesson that has just been published (it was a draft) is announced to that programme's learners.
      let told = 0;
      if (status === 'live' && cur.content_status === 'draft' && cur.week_id) {
        const [{ data: course }, ids] = await Promise.all([admin.from('courses').select('title, status').eq('id', cur.course_id).maybeSingle(), programmeLearners(admin, cur.course_id)]);
        if (course?.status === 'live' && ids.length) {
          await notifyMany(admin, ids, `New in ${course.title}: ${title}`, 'A new lesson is ready for you.', `/learn/${cur.slug}`);
          told = ids.length;
        }
      }
      return NextResponse.json({ ok: true, message: status === 'draft' ? 'Saved as a draft (only staff see it).' : `Saved and published to learners.${told ? ` ${told} learner${told === 1 ? '' : 's'} told.` : ''}` });
    }
    case 'restore_version': {
      const { data: v } = await admin.from('curriculum_node_versions').select('*').eq('id', text(b.version_id, 40)).maybeSingle();
      if (!v) return bad('Version not found.', 404);
      const { data: cur } = await admin.from('curriculum_nodes').select('title, goal, blocks, content_status').eq('id', v.node_id).maybeSingle();
      if (cur) await admin.from('curriculum_node_versions').insert({ node_id: v.node_id, ...cur, saved_by: by });
      const { error } = await admin.from('curriculum_nodes').update({ title: v.title, goal: v.goal, blocks: v.blocks, studio_edited_at: now }).eq('id', v.node_id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Restored. The version you replaced is kept too.' });
    }
  }
  return bad('Unknown action.');
}
