'use client';

/**
 * Python for the Code studio: runs in the learner's browser (public/python-runner.mjs, Pyodide
 * from /pyodide). The first run downloads Python once (about 6 MB; the browser keeps it); after
 * that, runs are instant and work without internet.
 */
export type PyLine = { level: 'log' | 'error'; text: string; line?: number; hint?: string };

let worker: Worker | null = null;
let ready = false;
let seq = 0;

const RUN_LIMIT_MS = 10_000;
const START_LIMIT_MS = 120_000;

/** Common Python errors, in words a beginner can act on. */
const HINTS: [RegExp, string][] = [
  [/EOFError/, 'Your program asked for input(). Type the answers in the Input box, one line for each input(), then run again.'],
  [/NameError: name '(\w+)' is not defined/, 'Check the spelling and capital letters, or give it a value first (for example name = "Amina").'],
  [/IndentationError|unexpected indent|expected an indented block/, 'Check the spaces at the start of the line: lines inside if, for, while or def move in by 4 spaces.'],
  [/SyntaxError: unterminated string|EOL while scanning/, 'A quote is missing: every " needs a closing ".'],
  [/SyntaxError: '\(' was never closed|was never closed/, 'A bracket is missing: every ( needs a ).'],
  [/SyntaxError: expected ':'/, 'Add a colon (:) at the end of the if, for, while or def line.'],
  [/SyntaxError/, 'A typing mistake on this line: look for a missing bracket, quote, colon or comma.'],
  [/TypeError: can only concatenate str|unsupported operand type/, 'You are mixing text and numbers. Use int(...) to make a number, or str(...) to make text.'],
  [/ValueError: invalid literal for int/, 'int(...) needs a whole number, like "12", not words.'],
  [/ZeroDivisionError/, 'You divided by zero. Check the number after /.'],
];

/** Keep the learner's part of a Python traceback: their line and the error. */
function tidy(raw: string): PyLine {
  const lines = raw.trim().split('\n');
  const last = lines.at(-1) ?? raw;
  const mine = [...raw.matchAll(/File "main\.py", line (\d+)/g)].at(-1);
  const at = mine ? Number(mine[1]) : undefined;
  return { level: 'error', text: last, line: at, hint: HINTS.find(([re]) => re.test(raw))?.[1] };
}

function start() {
  worker = new Worker('/python-runner.mjs', { type: 'module' });
  ready = false;
  return worker;
}

/** True once Python has loaded in this tab (the next run will be instant). */
export const pythonReady = () => ready;

/** Run a program. Lines arrive through `onLine` as they are printed. */
export function runPython(code: string, stdin: string, onLine: (l: PyLine) => void): Promise<'done' | 'error' | 'stopped'> {
  const w = worker ?? start();
  const id = ++seq;
  return new Promise((resolve) => {
    let timer = setTimeout(stop, ready ? RUN_LIMIT_MS : START_LIMIT_MS);
    function stop() {
      const wasRunning = ready;
      w.terminate();
      worker = null;
      ready = false;
      onLine(
        wasRunning
          ? { level: 'error', text: 'Stopped after 10 seconds.', hint: 'A loop that never ends (like while True without a break) keeps running forever. Check your loops, then run again.' }
          : { level: 'error', text: 'Python took too long to start.', hint: 'The first time, Python downloads once (about 6 MB). Check your internet and run again.' },
      );
      finish('stopped');
    }
    function finish(how: 'done' | 'error' | 'stopped') {
      clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      resolve(how);
    }
    function onMsg(e: MessageEvent) {
      const d = e.data as { id?: number; type: string; text?: string };
      if (d.type === 'ready') {
        ready = true;
        clearTimeout(timer);
        timer = setTimeout(stop, RUN_LIMIT_MS);
        return;
      }
      if (d.type === 'failed') {
        onLine({ level: 'error', text: 'Python could not start.', hint: 'Check your internet the first time: Python downloads once (about 6 MB), then works without internet.' });
        w.terminate();
        worker = null;
        return finish('error');
      }
      if (d.id !== id) return;
      if (d.type === 'out') onLine({ level: 'log', text: d.text ?? '' });
      if (d.type === 'err') onLine({ level: 'error', text: d.text ?? '' });
      if (d.type === 'error') {
        onLine(tidy(d.text ?? ''));
        finish('error');
      }
      if (d.type === 'done') finish('done');
    }
    w.addEventListener('message', onMsg);
    w.postMessage({ id, code, stdin });
  });
}
