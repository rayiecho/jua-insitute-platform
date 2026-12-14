// Renders a hub lesson's blocks in order (docs/LESSON_CONTENT_SPEC.md section 4).
// Server component: text is rendered here; only the interactive parts ship JavaScript.
import ReactMarkdown from 'react-markdown';
import { ResourceBlock } from './ResourceBlock';
import { TapToLoad } from '@/components/app/LowData';
import { EssayBlock } from './EssayBlock';
import { PuzzleBlock } from './Puzzles';
import { AssignmentBlock } from './AssignmentBlock';
import remarkGfm from 'remark-gfm';
import type { Block, GlossaryEntry } from '@/lib/learn/blocks';
import { GlossWord } from './GlossWord';
import { rehypeGlossary } from './glossary';
import { Diagram } from './diagrams';
import { VideoBlock } from './VideoBlock';
import { LessonQuiz } from './LessonQuiz';
import { TryBlock } from './TryBlock';
import { CapstoneForm } from './CapstoneForm';
import { ShareBlock } from './ShareBlock';
import { ResultsBlock } from './ResultsBlock';

function Md({ text, glossary }: { text: string; glossary: GlossaryEntry[] }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeGlossary(glossary)]}
      components={{
        abbr: ({ children, ...props }) => {
          const sw = (props as Record<string, unknown>)['data-sw'] as string | undefined;
          return sw ? <GlossWord sw={sw}>{children}</GlossWord> : <abbr>{children}</abbr>;
        },
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

function Callout({ kind, text, glossary }: { kind: 'tip' | 'warning'; text: string; glossary: GlossaryEntry[] }) {
  const tip = kind === 'tip';
  return (
    <aside className={`not-prose my-8 flex gap-4 rounded-3xl border-l-[6px] p-5 sm:p-6 ${tip ? 'border-gold bg-gold/10' : 'border-amber bg-[#fbeee0]'}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tip ? 'bg-gold text-ink' : 'bg-amber text-white'}`} aria-hidden>
        {tip ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01" />
          </svg>
        )}
      </span>
      <div className="min-w-0 text-[1.05rem] leading-relaxed text-ink">
        <p className={`mb-1 text-xs font-bold uppercase tracking-[0.14em] ${tip ? 'text-tan' : 'text-amber'}`}>{tip ? 'Tip' : 'Be careful'}</p>
        <div className="[&_p]:m-0 [&_p+p]:mt-2">
          <Md text={text} glossary={glossary} />
        </div>
      </div>
    </aside>
  );
}

function Picture({ block, staff }: { block: Extract<Block, { type: 'illustration' }>; staff: boolean }) {
  let body: React.ReactNode;
  if (block.url) {
    // eslint-disable-next-line @next/next/no-img-element
    body = (
      <TapToLoad label="picture">
        <img src={block.url} alt={block.alt} loading="lazy" decoding="async" className="h-auto w-full" />
      </TapToLoad>
    );
  } else if (block.diagram) {
    body = <Diagram name={block.diagram} className="h-auto w-full" />;
  } else if (!staff) {
    // Learners never see an empty picture box: the lesson reads fine until the picture arrives.
    return null;
  } else {
    body = (
      <div className="flex aspect-[16/9] flex-col items-center justify-center gap-3 bg-card px-8 text-center">
        <svg viewBox="0 0 24 24" className="h-10 w-10 text-amber/60" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="10" r="2" />
          <path d="m21 16-5-5-8 8" />
        </svg>
        <p className="max-w-md text-ink/70">{block.alt}</p>
        {staff && <p className="text-xs font-semibold uppercase tracking-wide text-amber">Staff: picture still to add ({block.src})</p>}
      </div>
    );
  }
  return (
    <figure className="not-prose my-8">
      <div className="overflow-hidden rounded-3xl border border-border bg-white">{body}</div>
      {/* The note is for whoever makes the picture, so only staff see it. */}
      {staff && block.note && <figcaption className="mt-2 text-sm text-amber">Staff note: {block.note}</figcaption>}
    </figure>
  );
}

export function LessonBlocks({
  blocks,
  glossary,
  nodeId,
  video,
  staff = false,
  signedIn,
  alreadyDone,
  nextHref,
  isAssessment,
  userId = null,
  country = 'KE',
  practicesDone = [],
  practicesRequired = false,
}: {
  blocks: Block[];
  glossary: GlossaryEntry[];
  nodeId: string;
  video: { url: string | null; captions: string | null; poster: string | null };
  staff?: boolean;
  signedIn: boolean;
  alreadyDone: boolean;
  nextHref: string | null;
  isAssessment: boolean;
  userId?: string | null;
  country?: 'KE' | 'RW';
  /** Practices (block positions) the learner already finished; whether practices are required here. */
  practicesDone?: number[];
  practicesRequired?: boolean;
}) {
  let quizIndex = -1;
  return (
    <div className="lesson-prose">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'video':
            return <VideoBlock key={i} url={video.url} captions={video.captions} poster={video.poster} transcript={b.transcript ?? []} />;
          case 'text':
            return <Md key={i} text={b.text} glossary={glossary} />;
          case 'tip':
          case 'warning':
            return <Callout key={i} kind={b.type} text={b.text} glossary={glossary} />;
          case 'illustration':
            return <Picture key={i} block={b} staff={staff} />;
          case 'try':
            return <TryBlock key={i} block={b} nodeId={nodeId} country={country} blockIndex={i} doneBefore={practicesDone.includes(i)} required={practicesRequired} />;
          case 'quiz':
            quizIndex = i;
            return (
              <LessonQuiz
                key={i}
                nodeId={nodeId}
                blockIndex={quizIndex}
                questions={b.questions}
                signedIn={signedIn}
                alreadyDone={alreadyDone}
                nextHref={nextHref}
                isAssessment={isAssessment}
              />
            );
          case 'results':
            return <ResultsBlock key={i} nodeId={nodeId} userId={userId} config={b} />;
          case 'share':
            return <ShareBlock key={i} text={b.text} />;
          case 'resource':
            return <ResourceBlock key={i} kind={b.kind} url={b.url} title={b.title} note={b.note} download={b.download !== false} />;
          case 'essay':
            return <EssayBlock key={i} nodeId={nodeId} blockIndex={i} prompt={b.prompt} min={b.min_words} max={b.max_words} guidance={b.guidance} signedIn={signedIn} />;
          case 'puzzle':
            return <PuzzleBlock key={i} puzzle={b} />;
          case 'assignment':
            if (b.fields?.length) return <CapstoneForm key={i} nodeId={nodeId} blockId={b.id} title={b.title} instructions={b.instructions} fields={b.fields} maxScore={b.max_score} signedIn={signedIn} />;
            return <AssignmentBlock key={i} nodeId={nodeId} blockId={b.id} title={b.title} instructions={b.instructions} submit={b.submit} files={b.files} maxScore={b.max_score} due={b.due} minWords={b.min_words} signedIn={signedIn} />;
          case 'code':
            return (
              <pre key={i}>
                <code>{b.text}</code>
              </pre>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

/** The lesson's key words with their Swahili, shown under the goal. */
export function KeyWords({ glossary }: { glossary: GlossaryEntry[] }) {
  if (!glossary.length) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Key words</span>
      {glossary.map((g) => (
        <span key={g.en} className="rounded-full border border-border bg-white px-3 py-1 text-sm">
          <b className="font-semibold text-ink">{g.en}</b> <span className="text-ink/55">· {g.rw ? `${g.rw} (rw) · ${g.sw} (sw)` : g.sw}</span>
        </span>
      ))}
    </div>
  );
}
