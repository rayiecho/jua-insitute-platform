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

if (existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === version) process.exit(0);
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
writeFileSync(stamp, version);
console.log(`Monaco ${version} copied to public/monaco/vs`);
