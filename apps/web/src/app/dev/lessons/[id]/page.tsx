import fs from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { KeyWords, LessonBlocks } from '@/components/lesson/LessonBlocks';
import { publicBlocks, type Block, type GlossaryEntry } from '@/lib/learn/blocks';

export const dynamic = 'force-dynamic';

/**
 * Local preview of hub lesson files, before they are loaded into the database.
 * Development only (`node scripts/load-content.mjs --dump` writes .dev-lessons.json);
 * in a deployed build this page does not exist.
 */
export default async function DevLessonPreview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ country?: string }> }) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const { id } = await params;
  const country = (await searchParams).country === 'RW' ? 'RW' : 'KE';
  const file = path.join(process.cwd(), '.dev-lessons.json');
  if (!fs.existsSync(file)) notFound();
  const lessons = JSON.parse(fs.readFileSync(file, 'utf8')) as { id: string; title: string; goal: string; glossary: GlossaryEntry[]; blocks: Block[] }[];
  const l = lessons.find((x) => x.id === id);
  if (!l) notFound();
  return (
    <main className="flex-1 bg-[#fdfbf7] px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber">Local preview · {l.id}</p>
        <h1 className="mt-3 font-serif text-[2.6rem] font-semibold leading-tight text-ink">{l.title}</h1>
        <div className="mb-8 mt-5 rounded-3xl bg-card p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Today&apos;s goal</p>
          <p className="mt-1 font-serif text-xl leading-snug text-ink">{l.goal}</p>
          <KeyWords glossary={l.glossary} />
        </div>
        <LessonBlocks
          blocks={publicBlocks(l.blocks)}
          glossary={l.glossary}
          nodeId="preview"
          video={{ url: null, captions: null, poster: null }}
          staff
          signedIn={false}
          alreadyDone={false}
          nextHref={null}
          isAssessment={l.id.includes('start')}
          country={country}
        />
      </div>
    </main>
  );
}
