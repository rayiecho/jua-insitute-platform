import Link from 'next/link';
import { oldProgramIds } from '@/lib/courses/old';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { createAdminClient } from '@/lib/supabase/admin';
import { lessonWeekAccess, loadAccess } from '@/lib/access';
import { WeekGate } from '@/components/access/GetAccess';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AssignmentPanel } from '@/components/tutor/AssignmentPanel';
import { LessonHelpChat } from '@/components/tutor/LessonHelpChat';
import { LessonVideo } from '@/components/programs/LessonVideo';
import { LessonViewTracker } from '@/components/programs/LessonViewTracker';
import { QuizLesson } from '@/components/programs/QuizLesson';
import { MarkCompleteButton } from '@/components/programs/MarkCompleteButton';
import { InlineCodeRun } from '@/components/programs/InlineCodeRun';
import { CheckCircle, LESSON_TYPE_LABEL, LessonTypeIcon, LockIcon } from '@/components/learn/LessonType';
import { Icon } from '@/components/site/blocks';
import { parseCanvasFields } from '@/lib/canvasFields';
import { courseOrder, pretestBlocks, type FlatNode } from '@/lib/learn/progress';
import { getSessionUser, isAdmin, staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';
import { publicBlocks, type Block, type GlossaryEntry } from '@/lib/learn/blocks';
import { KeyWords, LessonBlocks } from '@/components/lesson/LessonBlocks';
import { LessonStatusBar } from '@/components/lesson/LessonStatusBar';
import { practicesDone } from '@/lib/learn/practices';
import { learnerCountry } from '@/lib/learn/country';
import type { Components } from 'react-markdown';
import type { ReactElement, ReactNode } from 'react';

// Fenced ```python-run blocks in lesson markdown render as a real, editable,
// runnable snippet (InlineCodeRun) instead of a static code block. `pre` is
// overridden too: react-markdown wraps a fenced block's code in <pre>, and
// InlineCodeRun's <div> layout is invalid inside a <pre>.
function isPythonRunCode(node: ReactNode): node is ReactElement<{ className?: string; children?: ReactNode }> {
  return (
    typeof node === 'object' &&
    node !== null &&
    'props' in node &&
    typeof (node as ReactElement<{ className?: string }>).props?.className === 'string' &&
    (node as ReactElement<{ className?: string }>).props.className!.includes('language-python-run')
  );
}

const markdownComponents: Components = {
  pre({ children }) {
    const child = Array.isArray(children) ? children[0] : children;
    if (isPythonRunCode(child)) {
      return <InlineCodeRun initialCode={String(child.props.children)} />;
    }
    return <pre>{children}</pre>;
  },
};

/** The page already shows the lesson title, so drop a first heading that just repeats it. */
function withoutRepeatedTitle(md: string | null, title: string) {
  const text = md ?? '';
  const m = text.match(/^\s*#{1,2}\s+(.+?)\s*\n/);
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return m && norm(m[1]) === norm(title) ? text.slice(m[0].length) : text;
}

function readMinutes(text: string | null) {
  return Math.max(1, Math.round((text ?? '').split(/\s+/).filter(Boolean).length / 200));
}

// Lesson content is read on the server through the admin client: RLS is on
// for every table and the public key has no access (migration 0015).
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await createAdminClient().from('curriculum_nodes').select('title').eq('slug', slug).maybeSingle();
  return data ? { title: `${data.title} · Jua Institute` } : {};
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createAdminClient();

  const { data: node } = await supabase
    .from('curriculum_nodes')
    // '*' so this page keeps working before and after migration 0017 adds the hub-lesson columns.
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (!node) notFound();

  const authClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  // Same check as the admin area (also honours the local staff preview).
  // Staff who switched to My learning see the lesson as a learner does.
  const asLearner = (await cookies()).get('jua_mode')?.value === 'learning';
  const staff = !asLearner && (isAdmin(user?.email) || has(await staffAccess((await getSessionUser())?.email), 'content'));
  // Lessons are for signed-in learners: progress, quizzes and the tutor all need to know who you are.
  if (!user && !staff) redirect(`/login?next=${encodeURIComponent(`/learn/${slug}`)}`);
  // A lesson still in review is visible to staff only.
  if (node.content_status === 'draft' && !staff) notFound();
  // Old programs that are switched off: learners go to their dashboard instead (lib/courses/old.ts).
  if (!staff && (await oldProgramIds(createAdminClient())).has(node.course_id)) redirect('/dashboard');

  const [{ data: course }, { weeks, flat }, { data: completions }] = await Promise.all([
    supabase.from('courses').select('slug, title').eq('id', node.course_id).maybeSingle(),
    courseOrder(supabase, node.course_id, { includeDrafts: staff }),
    user ? supabase.from('lesson_completions').select('node_id').eq('user_id', user.id) : Promise.resolve({ data: [] as { node_id: string }[] }),
  ]);

  const completedIds = new Set((completions ?? []).map((c) => c.node_id));
  const currentIndex = flat.findIndex((n) => n.id === node.id);
  const prevNode = currentIndex > 0 ? flat[currentIndex - 1] : null;
  const nextNode = currentIndex >= 0 && currentIndex < flat.length - 1 ? flat[currentIndex + 1] : null;
  // Same rule the server enforces when completing (lib/learn/progress.ts).
  const lockedAt = (i: number) => (user ? pretestBlocks(flat, i, completedIds) : false);
  const isLocked = lockedAt(currentIndex);
  const isComplete = completedIds.has(node.id);
  const courseDone = flat.filter((n) => completedIds.has(n.id)).length;
  const coursePct = flat.length ? Math.round((courseDone / flat.length) * 100) : 0;

  const currentWeek = weeks.find((w) => w.id === node.week_id) ?? null;
  const weekLabel = currentWeek ? (currentWeek.is_final_assessment ? 'Final assessment' : `Week ${currentWeek.week_number}`) : null;
  const weekNodes = currentWeek ? flat.filter((n) => n.week_id === currentWeek.id) : [];
  const doneInWeek = weekNodes.filter((n) => completedIds.has(n.id)).length;
  const weekPct = weekNodes.length ? Math.round((doneInWeek / weekNodes.length) * 100) : 0;

  // Every week of the course: finished and open weeks can be opened; weeks not yet open stay locked.
  const access = user ? await loadAccess(supabase, user.id, node.course_id, { staff }) : null;
  const weekRows = weeks
    .map((w) => {
      const ns = flat.filter((n) => n.week_id === w.id);
      const done = ns.filter((n) => completedIds.has(n.id)).length;
      const state = access?.week(w.week_number) ?? null;
      const open = staff || !state || state.open;
      const target = ns.find((n) => !completedIds.has(n.id)) ?? ns[0];
      return { w, total: ns.length, done, open, opensAt: state?.opensAt ?? null, reason: state?.reason ?? null, target, current: w.id === node.week_id };
    })
    .filter((r) => r.total);
  const allWeeks = weekRows.length > 1 && (
    <div className="border-t border-border px-2 py-3">
      <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.14em] text-tan">All weeks</p>
      <nav className="space-y-1">
        {weekRows.map((r) => {
          const finished = r.done === r.total;
          const label = r.w.is_final_assessment ? 'Final assessment' : `Week ${r.w.week_number}`;
          const inner = (
            <span className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${r.current ? 'bg-white font-semibold text-ink ring-1 ring-gold' : r.open ? 'text-ink/75 hover:bg-white' : 'text-ink/35'}`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center">{finished ? <CheckCircle className="h-6 w-6" /> : !r.open ? <LockIcon /> : <span className="h-2.5 w-2.5 rounded-full bg-gold" />}</span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block">{label}</span>
                <span className="block truncate text-xs font-normal opacity-75">{r.open ? r.w.title : r.reason === 'access' ? 'Opens with your fee or scholarship' : r.opensAt ? `Opens ${new Date(r.opensAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Not open yet'}</span>
              </span>
              <span className="text-xs font-normal opacity-60">
                {r.done}/{r.total}
              </span>
            </span>
          );
          return r.open && r.target ? (
            <Link key={r.w.id} href={`/learn/${r.target.slug}`} className="block">
              {inner}
            </Link>
          ) : (
            <span key={r.w.id} className="block cursor-not-allowed" title={r.reason === 'access' ? 'This week opens once your fee is paid or your scholarship is confirmed' : 'This week is not open yet'}>
              {inner}
            </span>
          );
        })}
      </nav>
    </div>
  );

  const outline = (
    <nav className="space-y-1">
      {weekNodes.map((n) => {
        const isCurrent = n.id === node.id;
        const nLocked = lockedAt(flat.findIndex((f) => f.id === n.id));
        const nDone = completedIds.has(n.id);
        const inner = (
          <span className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isCurrent ? 'bg-ink text-white' : nLocked ? 'text-ink/35' : 'text-ink/75 hover:bg-white'}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isCurrent ? 'bg-gold text-ink' : nLocked ? '' : 'bg-white text-amber ring-1 ring-border'}`}>
              {nDone && !isCurrent ? <CheckCircle className="h-7 w-7" /> : nLocked ? <LockIcon /> : <LessonTypeIcon type={n.lesson_type} />}
            </span>
            <span className="leading-snug">{n.title}</span>
          </span>
        );
        return nLocked ? (
          <span key={n.id} className="block cursor-not-allowed" title="Finish the earlier lessons first">
            {inner}
          </span>
        ) : (
          <Link key={n.id} href={`/learn/${n.slug}`} className="block">
            {inner}
          </Link>
        );
      })}
    </nav>
  );

  const sidebar = currentWeek && (
    <aside className="lg:sticky lg:top-24 lg:w-72 lg:shrink-0 lg:self-start">
      <details className="group rounded-3xl border border-border bg-card" open>
        <summary className="flex cursor-pointer list-none items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-tan">{weekLabel}</span>
            <span className="block font-serif text-base font-semibold leading-snug text-ink">{currentWeek.title}</span>
            <span className="mt-2 flex items-center gap-2">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                <span className="block h-full rounded-full bg-gold" style={{ width: `${weekPct}%` }} />
              </span>
              <span className="text-xs text-ink/50">
                {doneInWeek}/{weekNodes.length}
              </span>
            </span>
          </span>
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-ink/40 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="px-2 pb-3">{outline}</div>
        {allWeeks}
        {course?.slug && (
          <Link href={staff ? '/admin/lessons' : `/dashboard/courses/${course.slug}`} className="flex items-center justify-center gap-1.5 border-t border-border px-5 py-3 text-sm font-semibold text-tan hover:text-ink">
            Full course outline <Icon name="arrow" className="h-4 w-4" />
          </Link>
        )}
      </details>
    </aside>
  );

  const courseBar = (
    <div className="border-b border-border bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        {course?.slug && (
          <Link href={staff ? '/admin/lessons' : `/dashboard/courses/${course.slug}`} className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink hover:text-amber">
            <Icon name="arrow" className="h-4 w-4 shrink-0 rotate-180" />
            <span className="truncate">{course.title}</span>
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="whitespace-nowrap text-xs text-ink/55">
            Lesson {currentIndex + 1} of {flat.length}
          </span>
          {user && (
            <span className="flex items-center gap-2">
              <span className="h-2 w-28 overflow-hidden rounded-full bg-border sm:w-40">
                <span className="block h-full rounded-full bg-gold" style={{ width: `${coursePct}%` }} />
              </span>
              <span className="text-xs font-semibold text-ink">{coursePct}%</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );

  const navCard = (n: FlatNode, dir: 'prev' | 'next') => {
    const nextLocked = dir === 'next' && Boolean(user) && !isComplete;
    const body = (
      <span
        className={`flex h-full items-center gap-3 rounded-2xl border p-4 ${nextLocked ? 'border-dashed border-border text-ink/40' : 'border-border bg-white hover:border-gold'} ${dir === 'next' ? 'flex-row-reverse text-right' : ''}`}
      >
        <Icon name="arrow" className={`h-5 w-5 shrink-0 ${dir === 'prev' ? 'rotate-180' : ''}`} />
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-wide text-ink/45">
            {dir === 'prev' ? 'Previous' : nextLocked ? 'Next · finish this lesson first' : 'Next'}
          </span>
          <span className={`block truncate font-medium ${nextLocked ? '' : 'text-ink'}`}>{n.title}</span>
        </span>
      </span>
    );
    return nextLocked ? (
      <span className="block cursor-not-allowed">{body}</span>
    ) : (
      <Link href={`/learn/${n.slug}`} className="block">
        {body}
      </Link>
    );
  };

  const lessonNav = (
    <div className="mt-12 grid gap-3 border-t border-border pt-8 sm:grid-cols-2">
      <div>{prevNode && navCard(prevNode, 'prev')}</div>
      <div>{nextNode && navCard(nextNode, 'next')}</div>
    </div>
  );

  const lessonHeader = (minutes: number | null) => (
    <header className="mb-8">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 font-semibold text-ink">
          <LessonTypeIcon type={node.lesson_type} className="h-4 w-4 text-amber" />
          {LESSON_TYPE_LABEL[node.lesson_type] ?? 'Lesson'}
        </span>
        {weekLabel && <span className="text-ink/50">{weekLabel}</span>}
        {minutes && <span className="text-ink/50">· about {minutes} min</span>}
        {isComplete && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            · <CheckCircle className="h-4 w-4" /> Completed
          </span>
        )}
      </div>
      <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink sm:text-[2.6rem]">{node.title}</h1>
    </header>
  );

  const shell = (content: ReactNode, wide = false) => (
    <>
      <LessonViewTracker courseId={node.course_id} nodeId={node.id} />
      {courseBar}
      <div className="min-h-full bg-[#fdfbf7]">
        <div className={`mx-auto flex flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:gap-12 lg:px-8 lg:py-12 ${wide ? 'max-w-[110rem]' : 'max-w-7xl'}`}>
          {sidebar}
          <div className="min-w-0 flex-1">{content}</div>
        </div>
      </div>
    </>
  );

  if (isLocked) {
    const firstOpen = flat.find((n) => !completedIds.has(n.id));
    return shell(
      <div className="mx-auto max-w-xl rounded-[2rem] border border-border bg-white px-8 py-16 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-card text-amber">
          <LockIcon className="h-8 w-8" />
        </span>
        <h1 className="mt-5 font-serif text-2xl font-semibold text-ink">This lesson opens soon</h1>
        <p className="mt-2 text-ink/65">Finish the lessons before it first, so each step is learned before the next.</p>
        {firstOpen && (
          <Link href={`/learn/${firstOpen.slug}`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-ink hover:bg-amber hover:text-white">
            Go to: {firstOpen.title} <Icon name="arrow" className="h-4 w-4" />
          </Link>
        )}
      </div>,
    );
  }

  // Weeks open one at a time on the cohort schedule; weeks 6-8 need the second instalment from
  // learners who chose to pay in two (lib/access). A friendly gate instead of the lesson, never an error.
  if (user && !staff) {
    const wk = await lessonWeekAccess(createAdminClient(), user.id, node);
    if (!wk.open && wk.access && wk.state && wk.weekNumber) return shell(<WeekGate a={wk.access} week={wk.weekNumber} reason={wk.state.reason === 'not_yet' ? 'not_yet' : 'access'} via={wk.state.via} />);
  }

  // Hub lessons (content/courses/**, loaded by scripts/load-content.mjs): rendered block by block.
  if (Array.isArray(node.blocks) && node.blocks.length) {
    const blocks = node.blocks as Block[];
    const hasQuiz = blocks.some((b) => b.type === 'quiz');
    const nextHref = nextNode ? `/learn/${nextNode.slug}` : null;
    return shell(
      <div className="mx-auto max-w-3xl">
        {staff && node.content_status && <LessonStatusBar nodeId={node.id} status={node.content_status} />}
        {lessonHeader(node.duration_min ?? readMinutes(node.markdown_content))}
        {node.goal && (
          <div className="-mt-3 mb-8 rounded-3xl bg-card p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Today&apos;s goal</p>
            <p className="mt-1 font-serif text-xl leading-snug text-ink">{node.goal}</p>
            <KeyWords glossary={(node.glossary ?? []) as GlossaryEntry[]} />
          </div>
        )}
        <LessonBlocks
          blocks={publicBlocks(blocks)}
          glossary={(node.glossary ?? []) as GlossaryEntry[]}
          nodeId={node.id}
          video={{ url: node.video_url ?? null, captions: node.captions_url ?? null, poster: node.poster_url ?? null }}
          staff={staff}
          signedIn={Boolean(user)}
          alreadyDone={isComplete}
          nextHref={nextHref}
          isAssessment={node.lesson_type === 'quiz'}
          userId={user?.id ?? null}
          country={await learnerCountry(user?.id ?? null, node.course_id)}
          practicesDone={user ? [...(await practicesDone(supabase, user.id, node.id))] : []}
          practicesRequired={Boolean(user) && node.lesson_type !== 'quiz' && !isComplete}
        />
        {!hasQuiz &&
          (user ? (
            <MarkCompleteButton nodeId={node.id} alreadyDone={isComplete} nextHref={nextHref} />
          ) : (
            <div className="mt-10 rounded-3xl border border-border bg-white p-6 text-center">
              <p className="font-semibold text-ink">Sign in to save your progress and unlock the next lesson.</p>
              <Link href="/login" className="mt-3 inline-flex rounded-full bg-gold px-6 py-2.5 font-semibold text-ink">
                Sign in
              </Link>
            </div>
          ))}
        <div className="mt-8">
          <LessonHelpChat context={{ lessonTitle: node.title, lessonContent: node.markdown_content }} />
        </div>
        {lessonNav}
      </div>,
    );
  }

  if (node.lesson_type === 'quiz') {
    // The answer key is NOT sent to the browser: answers are checked on the server (/api/quiz/*).
    const { data: questions } = await supabase.from('quiz_questions').select('id, question, options').eq('node_id', node.id).order('sequence_order', { ascending: true });
    return shell(
      <div className="mx-auto max-w-3xl">
        {lessonHeader(null)}
        <QuizLesson questions={questions ?? []} nodeId={node.id} alreadyDone={isComplete} signedIn={Boolean(user)} nextHref={nextNode ? `/learn/${nextNode.slug}` : null} />
        {lessonNav}
      </div>,
    );
  }

  const { data: assignment } = await supabase
    .from('course_assignments')
    .select('id, title, instructions_markdown, starter_code, unit_test_suite_code')
    .eq('node_id', node.id)
    .limit(1)
    .maybeSingle();

  const article = (
    <article style={{ animation: 'lesson-fade-in 0.4s ease-out' }} className="lesson-prose">
      {node.video_url && (
        <div className="mb-8 overflow-hidden rounded-3xl shadow-sm">
          <LessonVideo url={node.video_url} />
        </div>
      )}
      <ReactMarkdown components={markdownComponents}>{withoutRepeatedTitle(node.markdown_content, node.title)}</ReactMarkdown>
      {assignment && (
        <section className="mt-10 rounded-3xl border border-gold/50 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">Your task</p>
          <h2 className="!mt-2">{assignment.title}</h2>
          <ReactMarkdown>{parseCanvasFields(assignment.instructions_markdown)?.cleanedInstructions ?? assignment.instructions_markdown}</ReactMarkdown>
        </section>
      )}
    </article>
  );

  if (assignment) {
    return shell(
      <div className="grid gap-10 2xl:grid-cols-2">
        <div className="min-w-0">
          {lessonHeader(readMinutes(node.markdown_content))}
          {article}
          {lessonNav}
        </div>
        <div className="2xl:sticky 2xl:top-24 2xl:h-[calc(100vh-7rem)]">
          <AssignmentPanel
            assignmentId={assignment.id}
            starterCode={assignment.starter_code ?? ''}
            isCodeAssignment={Boolean(assignment.unit_test_suite_code)}
            lessonTitle={node.title}
            instructions={assignment.instructions_markdown}
          />
        </div>
      </div>,
      true,
    );
  }

  return shell(
    <div className="mx-auto max-w-3xl">
      {lessonHeader(readMinutes(node.markdown_content))}
      {article}
      {user ? (
        <MarkCompleteButton nodeId={node.id} alreadyDone={isComplete} nextHref={nextNode ? `/learn/${nextNode.slug}` : null} />
      ) : (
        <div className="mt-10 rounded-3xl border border-border bg-white p-6 text-center">
          <p className="font-semibold text-ink">Sign in to save your progress and unlock the next lesson.</p>
          <Link href="/login" className="mt-3 inline-flex rounded-full bg-gold px-6 py-2.5 font-semibold text-ink">
            Sign in
          </Link>
        </div>
      )}
      <div className="mt-8">
        <LessonHelpChat context={{ lessonTitle: node.title, lessonContent: node.markdown_content }} />
      </div>
      {lessonNav}
    </div>,
  );
}
