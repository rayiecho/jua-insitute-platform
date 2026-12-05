// Section 4.6 step 1 — "Compile/run the code in the Docker sandbox first, always."
//
// This project has no Docker infrastructure to stand up from this environment
// (no Docker available, and Supabase Edge Function deployment needs interactive
// CLI login we don't have). Wandbox (wandbox.org) is a real, public, no-signup
// sandboxed execution service — submissions run in isolated containers on their
// end — used here as a pragmatic stand-in. Swap for a self-hosted Docker sandbox
// / Supabase Edge Function once that infra exists; the interface below
// (`runPython`) is the seam to swap behind.

const WANDBOX_COMPILE_URL = 'https://wandbox.org/api/compile.json';
const WANDBOX_LIST_URL = 'https://wandbox.org/api/list.json';

export interface SandboxResult {
  exitedCleanly: boolean;
  output: string; // combined stdout+stderr, whichever Wandbox returns as the program's output
  isSyntaxError: boolean;
}

// Wandbox renames its Python versions over time (cpython-3.10.15 disappeared), so ask which
// exist and use the newest Python 3, remembered for a day.
let compiler: { name: string; at: number } | null = null;
async function pythonCompiler() {
  if (compiler && Date.now() - compiler.at < 86_400_000) return compiler.name;
  try {
    const list = (await (await fetch(WANDBOX_LIST_URL, { signal: AbortSignal.timeout(8000) })).json()) as { name: string }[];
    const v = (n: string) => n.slice('cpython-'.length).split('.').map(Number);
    const best = list
      .map((c) => c.name)
      .filter((n) => /^cpython-3.d+.d+$/.test(n))
      .sort((x, y) => {
        const [a, b] = [v(x), v(y)];
        return b[0] - a[0] || b[1] - a[1] || b[2] - a[2];
      })[0];
    if (best) compiler = { name: best, at: Date.now() };
  } catch {
    // Keep the last one we knew, if any.
  }
  return compiler?.name ?? 'cpython-head';
}

/** Run Python. `stdin` is what the program reads with input(), one line per input() call. */
export async function runPython(code: string, stdin = ''): Promise<SandboxResult> {
  const send = async (name: string) =>
    fetch(WANDBOX_COMPILE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, compiler: name, stdin }),
      signal: AbortSignal.timeout(20_000),
    });
  let res = await send(await pythonCompiler());
  // The remembered version may have just been removed: look again once.
  if (!res.ok && compiler) {
    compiler = null;
    res = await send(await pythonCompiler());
  }
  if (!res.ok) throw new Error(`Sandbox execution service returned ${res.status}`);

  const data = (await res.json()) as {
    status: string;
    program_output?: string;
    program_error?: string;
  };

  const exitedCleanly = data.status === '0';
  // Output first, then any error, as a terminal shows them.
  const output = [data.program_output, data.program_error].filter(Boolean).join('').replace(/s+$/, '');

  return {
    exitedCleanly,
    output,
    isSyntaxError: output.includes('SyntaxError'),
  };
}

/**
 * Builds a single script that defines the learner's code as a string constant,
 * appends the assignment's test suite, and calls its `test_<...>` functions.
 * The seeded test suites in this project are written to take the student's
 * source as a string and `exec()` it internally (see scripts/seed/assignment1_tests.py)
 * specifically so a single Wandbox execution can both run and grade the code —
 * that convention has to hold for any assignment's unit_test_suite_code.
 */
export function buildGradingScript(studentCode: string, testSuiteCode: string): string {
  const encoded = Buffer.from(studentCode, 'utf-8').toString('base64');
  return [
    'import base64',
    `student_code = base64.b64decode("${encoded}").decode("utf-8")`,
    '',
    testSuiteCode,
    '',
    '# Run every test_* function defined above against the student code.',
    'for _name, _fn in list(globals().items()):',
    '    if _name.startswith("test_") and callable(_fn):',
    '        _fn(student_code)',
    'print("ALL_TESTS_PASSED")',
  ].join('\n');
}
