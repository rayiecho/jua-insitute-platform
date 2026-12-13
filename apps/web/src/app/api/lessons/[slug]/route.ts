import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, rateLimited, staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';

// JSON equivalent of /learn/[slug] for clients that can't render the web page (the mobile app).
// Paid content: only for a signed-in learner enrolled in the programme (or content staff), never drafts for learners.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (await rateLimited(request, 'lesson-json', 120, 60_000)) return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { slug } = await params;
  const supabase = createAdminClient();
  const { data: node } = await supabase.from('curriculum_nodes').select('id, title, markdown_content, course_id, content_status').eq('slug', slug).maybeSingle();
  if (!node) return NextResponse.json({ error: 'lesson not found' }, { status: 404 });
  const staff = has(await staffAccess(user.email), 'content');
  if (!staff) {
    if (node.content_status === 'draft') return NextResponse.json({ error: 'lesson not found' }, { status: 404 });
    const { data: enr } = await supabase.from('enrollments').select('course_id').eq('user_id', user.id).eq('course_id', node.course_id).maybeSingle();
    if (!enr) return NextResponse.json({ error: 'Join this programme first.' }, { status: 403 });
  }
  const { data: assignment } = await supabase.from('course_assignments').select('id, title, instructions_markdown, starter_code').eq('node_id', node.id).limit(1).maybeSingle();
  return NextResponse.json({ node: { id: node.id, title: node.title, markdown_content: node.markdown_content }, assignment: assignment ?? null });
}
