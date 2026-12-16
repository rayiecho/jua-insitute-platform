// Quick quality check: render a few frames of a local test ad (no video). node scripts/ad/stills.mjs <test.json> <seconds...>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [file, ...secs] = process.argv.slice(2);
const props = JSON.parse(fs.readFileSync(file, 'utf8'));
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
const composition = await selectComposition({ serveUrl, id: 'JuaAdVertical', inputProps: props });
for (const s of secs) await renderStill({ serveUrl, composition, inputProps: props, frame: Math.round(Number(s) * 30), output: path.join(ROOT, 'out', 'ad', `still-${s}.jpg`), imageFormat: 'jpeg', jpegQuality: 80, scale: 0.3 });
console.log('ok');
