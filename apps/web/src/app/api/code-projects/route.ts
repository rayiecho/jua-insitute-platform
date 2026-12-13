import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * Code studio projects (migration 0024). Each learner sees and changes only their own. Until the
 * table exists, GET answers { ready: false } and the studio keeps projects on the device.
 */
const MAX_PROJECTS = 30;
const MAX_FILES = 20;
const MAX_BYTES = 300_000;
const NAME_OK = /^[\w-][\w.-]*\.(html|htm|css|js|py|json|txt|md|svg)$/i;
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const missingTable = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || e.code === 'PGRST205' || /code_projects/.test(e.message ?? ''));

async function signedIn() {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  return user ?? (await getSessionUser());
}

function cleanFiles(v: unknown): Record<string, string> | string {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'No files were sent.';
  const entries = Object.entries(v as Record<string, unknown>);
  if (!entries.length) return 'A project needs at least one file.';
  if (entries.length > MAX_FILES) return `A project can have up to ${MAX_FILES} files.`;
  let bytes = 0;
  for (const [name, text] of entries) {
    if (!NAME_OK.test(name) || name.length > 60) return `${name} is not a file name the studio can keep.`;
    if (typeof text !== 'string') return `${name} is not text.`;
    bytes += name.length + text.length;
  }
  if (bytes > MAX_BYTES) return 'This project is too big to save (over 300 KB).';
  return Object.fromEntries(entries) as Record<string, string>;
}

export async function GET() {
  const user = await signedIn();
  if (!user) return bad('Please sign in.', 401);
  const { data, error } = await createAdminClient().from('code_projects').select('id, name, files, updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(MAX_PROJECTS);
  if (missingTable(error)) return NextResponse.json({ ready: false, projects: [] });
  if (error) return bad(error.message, 500);
  return NextResponse.json({ ready: true, projects: data ?? [] });
}

export async function POST(request: Request) {
  const user = await signedIn();
  if (!user) return bad('Please sign in.', 401);
  if (await rateLimited(request, 'code-projects', 120, 60_000)) return bad('Saving too often. Wait a moment.', 429);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const id = typeof b.id === 'string' ? b.id.slice(0, 40) : '';

  if (b.action === 'delete') {
    const { error } = await admin.from('code_projects').delete().eq('id', id).eq('user_id', user.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true });
  }
  if (b.action !== 'save') return bad('Unknown action.');
  const name = typeof b.name === 'string' ? b.name.trim().slice(0, 80) : '';
  if (!name) return bad('Give the project a name.');
  const files = cleanFiles(b.files);
  if (typeof files === 'string') return bad(files);
  const now = new Date().toISOString();

  if (id) {
    const { data, error } = await admin.from('code_projects').update({ name, files, updated_at: now }).eq('id', id).eq('user_id', user.id).select('id, updated_at').maybeSingle();
    if (error) return bad(error.message, 500);
    if (!data) return bad('This project was not found. It may have been deleted.', 404);
    return NextResponse.json({ ok: true, ...data });
  }
  const { count } = await admin.from('code_projects').select('id', { count: 'exact', head: true }).eq('user_id', user.id);
  if ((count ?? 0) >= MAX_PROJECTS) return bad(`You can keep up to ${MAX_PROJECTS} projects. Delete one you no longer need.`);
  const { data, error } = await admin.from('code_projects').insert({ user_id: user.id, name, files, updated_at: now }).select('id, updated_at').single();
  if (missingTable(error)) return NextResponse.json({ ready: false });
  return error ? bad(error.message, 500) : NextResponse.json({ ok: true, ...data });
}
