import type { Block } from '@/lib/learn/blocks';

/**
 * The lesson quality standard (Content studio): what every paid lesson must have before it goes live.
 * Each check is something a learner would notice if it were missing. Pure: used by the studio pages and
 * by scripts that audit every lesson.
 */
export type QualityNode = { title: string; goal?: string | null; duration_min?: number | null; video_url?: string | null; lesson_type?: string | null; blocks?: Block[] | null };
export type Check = { key: string; label: string; ok: boolean; fix: string; weight: number };

const wordCount = (s: string) => (s.match(/\S+/g) ?? []).length;
const textOf = (b: Block) => (b.type === 'text' || b.type === 'tip' || b.type === 'warning' ? b.text : '');

export function lessonChecks(n: QualityNode): Check[] {
  const blocks = Array.isArray(n.blocks) ? n.blocks : [];
  const words = blocks.reduce((t, b) => t + wordCount(textOf(b)), 0);
  const pictures = blocks.filter((b) => b.type === 'illustration');
  const missingPictures = pictures.filter((b) => !(b as { url?: string }).url && !(b as { diagram?: string }).diagram).length;
  const hasVideo = !!n.video_url || blocks.some((b) => b.type === 'resource' && (b.kind === 'video' || b.kind === 'youtube') && !!b.url);
  const quiz = blocks.find((b) => b.type === 'quiz') as Extract<Block, { type: 'quiz' }> | undefined;
  const practice = blocks.some((b) => ['try', 'practice', 'puzzle', 'assignment', 'essay'].includes(b.type));
  const emptyResources = blocks.filter((b) => b.type === 'resource' && !b.url).length;
  const isTest = n.lesson_type === 'quiz';
  return [
    { key: 'goal', label: 'Clear goal', ok: !!n.goal && wordCount(n.goal) >= 5, fix: 'Write what the learner will be able to do after this lesson.', weight: 1 },
    { key: 'explain', label: 'Enough explanation', ok: isTest || words >= 150, fix: `Explain the idea in simple words, with an example (now ${words} words; aim for 150 or more).`, weight: 2 },
    { key: 'video', label: 'Lesson video', ok: hasVideo, fix: 'Add the narrated lesson video, or a short video that shows each step.', weight: 2 },
    { key: 'pictures', label: 'Pictures made', ok: missingPictures === 0, fix: `${missingPictures} picture${missingPictures === 1 ? ' is' : 's are'} planned but not made yet.`, weight: 2 },
    { key: 'visual', label: 'At least one picture or video', ok: hasVideo || pictures.length - missingPictures > 0, fix: 'Show it, not only tell it: add a picture or a video.', weight: 1 },
    { key: 'practice', label: 'Hands-on practice', ok: isTest || practice, fix: 'Add something to do: a practice activity, puzzle, short essay or assignment.', weight: 2 },
    { key: 'quiz', label: 'Check of understanding', ok: !!quiz && quiz.questions.length >= 3, fix: quiz ? `The quiz has ${quiz.questions.length} question${quiz.questions.length === 1 ? '' : 's'}; aim for 3 or more.` : 'Add a short quiz (3 or more questions).', weight: 2 },
    { key: 'complete', label: 'No empty blocks', ok: emptyResources === 0, fix: `${emptyResources} file or video block${emptyResources === 1 ? ' has' : 's have'} nothing in it yet.`, weight: 1 },
    { key: 'time', label: 'Time to complete', ok: !!n.duration_min, fix: 'Say how many minutes the lesson takes.', weight: 1 },
  ];
}

/** 0-100, weighted. 90+ meets the standard. */
export function lessonScore(checks: Check[]) {
  const total = checks.reduce((t, c) => t + c.weight, 0);
  return Math.round((checks.reduce((t, c) => t + (c.ok ? c.weight : 0), 0) / total) * 100);
}
export const STANDARD = 90;
export const scoreTone = (s: number) => (s >= STANDARD ? 'bg-emerald-50 text-emerald-800' : s >= 70 ? 'bg-gold/20 text-[#8a4f12]' : 'bg-red-50 text-red-800');
