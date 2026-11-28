import { createAdminClient } from '@/lib/supabase/admin';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { AssessmentFlow } from '@/components/assess/AssessmentFlow';

export const dynamic = 'force-dynamic';

export default async function AssessPage() {
  const supabase = createAdminClient();

  const { data: courses } = await supabase
    .from('courses')
    .select('id, title, tagline, slug')
    .eq('status', 'live')
    .order('created_at', { ascending: true });

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
        <h1 className="font-serif text-3xl font-semibold text-ink">Find your program</h1>
        <p className="mt-3 text-ink/70">
          Answer a few real questions and we&rsquo;ll place you at the program and starting week that actually
          matches what you already know — not always Week 1.
        </p>
        <div className="mt-10">
          <AssessmentFlow courses={courses ?? []} />
        </div>
      </main>
    </>
  );
}
