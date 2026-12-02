// Renders the drawn lesson pictures (src/hub/pictures.jsx) into each lesson's images/ folder as
// .webp, so the lesson page shows them. Usage: node scripts/hub/make-pictures.mjs [name …]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const COURSE = path.join(ROOT, '..', '..', 'content', 'courses', 'it-fundamentals');
const W5 = 'week-05/lesson-1';
const W6 = 'week-06/lesson-1';
const WHERE = {
  'shut-down-steps': 'week-01/lesson-01-meet-the-computer',
  'desktop-labelled': 'week-02/lesson-04-desktop-windows-apps',
  'save-as-dialog': 'week-02/lesson-06-typing-and-saving',
  'create-account-form': 'week-04/lesson-10-creating-an-email-account',
  'compose-window': 'week-04/lesson-11-writing-and-sending-email',
  'phone-screen-lock': `${W5}3-locking-phone-and-accounts`,
  'two-step-code': `${W5}3-locking-phone-and-accounts`,
  'windows-update': `${W5}4-updates-viruses-downloads`,
  'scan-flash-disk': `${W5}4-updates-viruses-downloads`,
  'fake-virus-warning': `${W5}4-updates-viruses-downloads`,
  'whatsapp-privacy': `${W5}5-your-privacy-online`,
  'task-manager': `${W6}6-fixing-common-problems`,
  'quick-settings': `${W6}6-fixing-common-problems`,
  'copy-to-flash': `${W6}7-backups-and-care`,
  'eject-safely': `${W6}7-backups-and-care`,
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WHERE);
const outOnly = process.env.PICTURES_OUT; // preview folder instead of the lessons

const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
for (const name of names) {
  const composition = await selectComposition({ serveUrl, id: 'HubPicture', inputProps: { name } });
  const dir = outOnly ?? path.join(COURSE, WHERE[name], 'images');
  fs.mkdirSync(dir, { recursive: true });
  const png = path.join(dir, `${name}.webp`);
  await renderStill({ serveUrl, composition, inputProps: { name }, frame: 0, output: png, imageFormat: 'webp' });
  console.log(png);
}
