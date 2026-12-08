import { useSyncExternalStore } from 'react';

/**
 * Answer options in a fair order. In the written lessons the correct answer is nearly always first
 * (947 of 974 questions in Dec 2026), so learners could pass without reading. Quizzes show options in a
 * shuffled order instead. Grading never depends on this: answers are checked by text or by the original
 * position, which `order` returns.
 *
 * - The order is random per quiz attempt (the `salt`), so learners can't memorise "the answer is B".
 * - It is stable for a given salt, so a question does not jump around while it is on screen.
 * - Options like "I don't know yet", "None of the above" and "All of the above" stay last, in their
 *   written order, because they only make sense there.
 */

const LAST = /^(i don'?t know( yet)?|(i'?m )?not sure( yet)?|none of (the )?(above|these)|all of (the )?(above|these)|both( of (the )?above)?|neither)\b/i;

/** A small, fast, seeded random number generator (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The original positions of `options`, in the order to show them. */
export function order(options: readonly string[], seed: string): number[] {
  const free = options.map((_, i) => i).filter((i) => !LAST.test(options[i].trim()));
  const pinned = options.map((_, i) => i).filter((i) => LAST.test(options[i].trim()));
  const r = rng(hash(seed));
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  return [...free, ...pinned];
}

/** The options themselves, in the order to show them. */
export function shuffled<T extends string>(options: readonly T[], seed: string): T[] {
  return order(options, seed).map((i) => options[i]);
}

/** A fresh salt for one quiz attempt. */
export const newSalt = () => Math.random().toString(36).slice(2);

// One random salt per page load in the browser; '' while rendering on the server (no hydration mismatch).
let pageSalt = '';
const noSubscribe = () => () => undefined;
/** '' during server rendering and hydration, then a random salt for this page load. */
export function usePageSalt(): string {
  return useSyncExternalStore(noSubscribe, () => (pageSalt ||= newSalt()), () => '');
}
