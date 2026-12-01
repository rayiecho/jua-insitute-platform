import type { createAdminClient } from '@/lib/supabase/admin';

type Admin = ReturnType<typeof createAdminClient>;

/** Who a message to many people goes to. */
export type Audience =
  | { kind: 'all_learners' }
  | { kind: 'course'; courseId: string }
  | { kind: 'applicants'; courseId?: string; status?: 'pending' | 'verified' }
  | { kind: 'waitlist'; courseId?: string }
  | { kind: 'me' };

export type Recipient = { email: string; first_name: string | null };

const PAGE = 1000;

/** Reads every row (Supabase returns at most 1000 per request). */
async function all<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

export function parseAudience(v: unknown): Audience | null {
  const a = v as Partial<Audience> & { courseId?: string; status?: string };
  if (!a || typeof a !== 'object') return null;
  const courseId = typeof a.courseId === 'string' && a.courseId ? a.courseId : undefined;
  switch (a.kind) {
    case 'all_learners':
    case 'me':
      return { kind: a.kind };
    case 'course':
      return courseId ? { kind: 'course', courseId } : null;
    case 'applicants':
      return { kind: 'applicants', courseId, status: a.status === 'pending' || a.status === 'verified' ? a.status : undefined };
    case 'waitlist':
      return { kind: 'waitlist', courseId };
    default:
      return null;
  }
}

export async function resolveAudience(admin: Admin, audience: Audience, myEmail: string): Promise<Recipient[]> {
  let rows: Recipient[] = [];
  switch (audience.kind) {
    case 'me':
      rows = [{ email: myEmail, first_name: null }];
      break;
    case 'all_learners':
      rows = await all<Recipient>((f, t) => admin.from('platform_users').select('email, first_name').order('created_at').range(f, t));
      break;
    case 'course': {
      // The join comes back as one object per row (or an array, depending on the client's typing).
      const enrolled = await all<{ user: Recipient | Recipient[] | null }>(
        (f, t) =>
          admin.from('enrollments').select('user:platform_users(email, first_name)').eq('course_id', audience.courseId).order('enrolled_at').range(f, t) as unknown as PromiseLike<{
            data: { user: Recipient | Recipient[] | null }[] | null;
            error: { message: string } | null;
          }>,
      );
      rows = enrolled.flatMap((e) => (Array.isArray(e.user) ? e.user : e.user ? [e.user] : []));
      break;
    }
    case 'applicants':
      rows = await all<Recipient>((f, t) => {
        let q = admin.from('enrollment_applications').select('email, first_name');
        if (audience.courseId) q = q.eq('course_id', audience.courseId);
        if (audience.status) q = q.eq('status', audience.status);
        return q.order('created_at').range(f, t);
      });
      break;
    case 'waitlist':
      rows = (
        await all<{ email: string }>((f, t) => {
          let q = admin.from('waitlist_signups').select('email');
          if (audience.courseId) q = q.eq('course_id', audience.courseId);
          return q.order('created_at').range(f, t);
        })
      ).map((r) => ({ email: r.email, first_name: null }));
      break;
  }
  // One email per person, valid addresses only.
  const seen = new Map<string, Recipient>();
  for (const r of rows) {
    const email = r.email?.trim().toLowerCase();
    if (email && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) && !seen.has(email)) seen.set(email, { email, first_name: r.first_name?.trim() || null });
  }
  return [...seen.values()];
}

/** {first_name} in the subject or message becomes the person's first name ("there" if unknown). */
export const personalise = (t: string, r: Recipient) => t.replace(/\{first_name\}/g, r.first_name || 'there');
