/**
 * Hub lesson blocks, as loaded from content/courses/** by scripts/load-content.mjs
 * (format: docs/LESSON_CONTENT_SPEC.md). Stored in curriculum_nodes.blocks.
 */

import type { ResultsConfig } from './results';

export type Media = { url?: string; diagram?: string; missing?: boolean };

export type QuizQuestion = { q: string; options: string[]; answer?: string; why?: string; /** Unscored self-report (answer "none"): options keep their written order. */ survey?: boolean };

export type SubmitMode = 'text' | 'file' | 'link';
export type FileKind = 'any' | 'pdf' | 'image' | 'document';

export type Block =
  | { type: 'video'; script?: string; transcript?: string[] }
  | { type: 'text' | 'tip' | 'warning' | 'code'; text: string }
  | ({ type: 'illustration'; src: string; alt: string; note?: string } & Media)
  | { type: 'try'; sim: string; instructions?: string; imageMedia?: Media; [k: string]: unknown }
  | { type: 'quiz'; questions: QuizQuestion[] }
  /** Extra questions for the practice area only: never shown in the lesson, never sent to the browser. */
  | { type: 'practice'; questions: QuizQuestion[] }
  | ({ type: 'results' } & ResultsConfig)
  | { type: 'share'; text?: string }
  /** A file or video from the media library (or a link / YouTube video), viewed in the lesson and downloadable. */
  | { type: 'resource'; kind: ResourceKind; url: string; title?: string; note?: string; download?: boolean }
  /** A written answer: AI feedback straight away, then a facilitator's review. */
  | { type: 'essay'; prompt: string; min_words?: number; max_words?: number; guidance?: string }
  /** Work handed in and marked by a facilitator: written in the lesson (saved as they type), a file, or a link. */
  | { type: 'assignment'; id: string; title: string; instructions: string; submit: SubmitMode[]; files?: FileKind; max_score?: number; due?: string; min_words?: number; fields?: AssignmentField[]; capstone?: boolean }
  /** A learning game. */
  | ({ type: 'puzzle' } & Puzzle);

/** A labelled part of an assignment (capstones): a short or long answer, a choice, files, or a link. */
export type AssignmentField = {
  id: string;
  label: string;
  kind: 'text' | 'long_text' | 'long_text_or_upload' | 'choice' | 'upload' | 'link_or_upload';
  required?: boolean;
  options?: string[];
  multiple?: boolean;
};

export type ResourceKind = 'video' | 'youtube' | 'pdf' | 'audio' | 'image' | 'document' | 'link';
export type Puzzle =
  | { kind: 'wordsearch'; title?: string; instructions?: string; words: string[] }
  | { kind: 'crossword'; title?: string; instructions?: string; entries: { answer: string; clue: string }[] }
  | { kind: 'order'; title?: string; instructions?: string; items: string[] }
  | { kind: 'match'; title?: string; instructions?: string; pairs: [string, string][] }
  | { kind: 'gaps'; title?: string; instructions?: string; text: string };

export type GlossaryEntry = { en: string; sw: string; rw?: string };

/** What the browser may see: quiz answers and explanations stay on the server. */
export function publicBlocks(blocks: Block[]): Block[] {
  return blocks.filter((b) => b.type !== 'practice').map((b) =>
    b.type === 'quiz' ? { type: 'quiz', questions: b.questions.map((q) => ({ q: q.q, options: q.options.map(String), ...(q.answer === 'none' ? { survey: true } : {}) })) } : b,
  );
}

/** Only scored questions count (answer "none" is a survey question, e.g. "Have you used a computer?"). */
export function gradeQuiz(questions: QuizQuestion[], chosen: (string | null)[]) {
  const results = questions.map((q, i) => {
    const scored = q.answer !== 'none';
    const correct = scored ? String(chosen[i]) === String(q.answer) : null;
    return { q: q.q, chosen: chosen[i] ?? null, correct, answer: scored ? String(q.answer) : null, why: q.why ?? null };
  });
  const scoredResults = results.filter((r) => r.correct !== null);
  return { results, score: scoredResults.filter((r) => r.correct).length, total: scoredResults.length };
}
