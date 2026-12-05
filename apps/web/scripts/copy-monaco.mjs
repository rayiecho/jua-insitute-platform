// Serves the code editor (Monaco, the editor inside VS Code) from our own site at /monaco/vs,
// so lessons do not depend on an outside CDN and can later be cached for offline use.
import { cpSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
// The package's exports hide package.json, so walk up from its main file.
let dir = path.dirname(require.resolve('monaco-editor'));
while (!existsSync(path.join(dir, 'package.json')) || JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')).name !== 'monaco-editor') dir = path.dirname(dir);
const pkg = path.join(dir, 'package.json');
const { version } = JSON.parse(readFileSync(pkg, 'utf8'));
const from = path.join(path.dirname(pkg), 'min', 'vs');
const to = path.join(import.meta.dirname, '..', 'public', 'monaco', 'vs');
const stamp = path.join(to, '..', 'VERSION');

if (!(existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === version)) {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  writeFileSync(stamp, version);
  console.log(`Monaco ${version} copied to public/monaco/vs`);
}

// Python in the browser (Pyodide) for the Code studio's Python projects, served at /pyodide.
{
  const req = createRequire(import.meta.url);
  let pdir = path.dirname(req.resolve('pyodide'));
  while (!existsSync(path.join(pdir, 'package.json'))) pdir = path.dirname(pdir);
  const pv = JSON.parse(readFileSync(path.join(pdir, 'package.json'), 'utf8')).version;
  const pto = path.join(import.meta.dirname, '..', 'public', 'pyodide');
  const pstamp = path.join(pto, 'VERSION');
  if (!(existsSync(pstamp) && readFileSync(pstamp, 'utf8').trim() === pv)) {
    rmSync(pto, { recursive: true, force: true });
    for (const f of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) cpSync(path.join(pdir, f), path.join(pto, f));
    writeFileSync(pstamp, pv);
    console.log(`Pyodide ${pv} copied to public/pyodide`);
  }
}
