import { redirect } from 'next/navigation';
import { LiveClasses } from '@/components/tutor/LiveClasses';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// Signed-in learners see their live classes inside the portal; others can sign in here.
export default async function TutorPage() {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (user) redirect('/dashboard/live');
  return <LiveClasses />;
}
