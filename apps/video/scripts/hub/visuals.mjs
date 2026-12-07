// Chooses an animated visual for each scene from its "Image:" and "On screen:" lines,
// so script writers describe the picture in plain words and the video animates it.
// A scene can force a choice with an optional line, e.g. `Visual: mouse:double`.
import fs from 'node:fs';
import path from 'node:path';
import { WEB } from '../../src/hub/webscenes.mjs';
import { LIFE } from '../../src/hub/lifescenes.mjs';

const DIAGRAMS = {
  'parts-of-a-computer': 'parts',
  'keyboard-main-keys': 'keyboard',
  'home-row-hands': 'keyboard',
  'holding-the-mouse': 'mouse',
  'window-buttons': 'window',
};

function partsHighlight(text) {
  const t = text.toLowerCase();
  return ['monitor', 'system unit', 'keyboard', 'mouse'].filter((p) => t.includes(p));
}

/** The lesson's hands-on activity (the first :::try block in lesson.md), so "Your turn" previews the real thing. */
function lessonPractice(lessonDir) {
  try {
    const md = fs.readFileSync(path.join(lessonDir, 'lesson.md'), 'utf8');
    const block = md.split(':::try')[1] ?? '';
    return { sim: block.match(/^\s*type:\s*([\w-]+)/m)?.[1] ?? '', mode: block.match(/^\s*mode:\s*([\w-]+)/m)?.[1] ?? '' };
  } catch {
    return { sim: '', mode: '' };
  }
}

const quoted = (s) => [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const items = (s) => s.split(/\s*[.,]\s+|\s*\.$/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
const hasImage = (lessonDir, base) => ['webp', 'png', 'jpg', 'jpeg'].map((e) => path.join(lessonDir, 'images', `${base}.${e}`)).find((p) => fs.existsSync(p));

/** Weeks 2 to 4: practical, drawn scenes (desktop, files, saving, internet, browser, phone, email). */
function practical(scene, low, img, lessonDir) {
  const on = scene.onScreen;
  if (/a pencil, a book, a calculator/.test(low)) return { kind: 'cards', items: ['Write', 'Learn', 'Calculate', 'Talk to people'] };
  if (/pull the plug/.test(low)) return { kind: 'dodont', bad: ['Pull out the plug'], good: ['Start → Power → Shut down'] };
  // Good vs not good comparisons.
  if (/crossed out|not good|gold tick and an amber cross/.test(low)) {
    if (/two search boxes/.test(low)) return { kind: 'dodont', bad: ['What is the price of maize in the market in Kisumu today please'], good: ['maize price Kisumu'] };
    const g = on.match(/good:\s*(.+?)\s+not good:\s*(.+)$/i);
    if (g) return { kind: 'dodont', good: [g[1].trim()], bad: [g[2].trim()] };
    const q = quoted(img);
    const cut = img.toLowerCase().indexOf('crossed out');
    const before = q.filter((x) => img.indexOf(`"${x}"`) < cut);
    const after = q.filter((x) => img.indexOf(`"${x}"`) > cut);
    if (before.length || after.length) return { kind: 'dodont', bad: before, good: after.length ? after : [on.replace(/^good name:\s*/i, '')] };
  }
  // Desktop and apps.
  if (/desktop-labelled/.test(low)) return { kind: 'desktop', param: /taskbar|start/.test(low) ? 'taskbar' : /icon/.test(low) ? 'icons' : 'desktop' };
  if (/switch apps|taskbar to switch/.test(low)) return { kind: 'desktop', param: 'switch' };
  if (/calculator and notepad icons|an app is a tool/.test(low)) return { kind: 'desktop', param: 'apps' };
  if (/open in a window|calculator open/.test(low)) return { kind: 'desktop', param: 'window' };
  // Files and saving.
  if (/three file icons/.test(low)) return { kind: 'files', param: 'types' };
  if (/folders-cabinet/.test(low)) {
    const real = hasImage(lessonDir, 'folders-cabinet');
    return real ? { kind: 'image', src: real } : { kind: 'save', param: 'concept' };
  }
  if (/file explorer icon|open file explorer/.test(low)) return { kind: 'files', param: 'explorer' };
  if (/right-click menu|right-click → new|new → folder/.test(low)) return { kind: 'files', param: 'new' };
  if (/recycle bin|restore/.test(low)) return { kind: 'files', param: 'bin' };
  if (/dragged into a folder|drag and drop/.test(low)) return { kind: 'files', param: 'move' };
  if (/moving into a yellow folder|save = keep/.test(low)) return { kind: 'save', param: 'concept' };
  if (/save-as-dialog/.test(low)) return { kind: 'save', param: /circle 2|circle 3|3\.|4\./.test(low) ? 'dialog-2' : 'dialog' };
  if (/ctrl/.test(low)) return { kind: 'save', param: 'combo' };
  if (/my first note|folder → double-click/.test(low)) return { kind: 'save', param: 'open' };
  // The internet.
  if (/connected-village/.test(low)) return { kind: 'network', param: 'village' };
  if (/tower|satellite|undersea/.test(low)) return { kind: 'network', param: 'chain' };
  if (/address sign|house with an address/.test(low)) return { kind: 'network', param: 'website' };
  if (/chat bubble|mobile money/.test(low)) return { kind: 'cards', items: items(on.split(':')[0]) };
  // The browser and searching.
  if (/browser-parts/.test(low)) return { kind: 'browser', param: /in order|address bar/.test(low) ? 'parts' : 'open' };
  if (/underlined link|links take you/.test(low)) return { kind: 'browser', param: 'link' };
  if (/search-results/.test(low)) {
    if (/sponsored/.test(low)) return { kind: 'browser', param: 'sponsored' };
    if (/addresses|check the address/.test(low)) return { kind: 'browser', param: 'address-check' };
    if (/list of results|results =/.test(low)) return { kind: 'browser', param: 'results' };
    return { kind: 'browser', param: 'search' };
  }
  if (/fake prize page|pin\? close/.test(low)) return { kind: 'browser', param: 'scam-page' };
  if (/three tabs|tabs:/.test(low)) return { kind: 'browser', param: 'tabs' };
  // Staying safe.
  if (/scam-message/.test(low)) {
    const real = hasImage(lessonDir, 'scam-message');
    return real ? { kind: 'image', src: real } : { kind: 'cards', param: 'warn', items: ['SMS', 'WhatsApp', 'Email', 'Phone calls'] };
  }
  if (/sms bubble/.test(low)) return { kind: 'phone', param: 'sms' };
  if (/warning cards/.test(low)) return { kind: 'cards', param: 'warn', items: items(on) };
  if (/padlock with a large tick/.test(low)) return { kind: 'lock' };
  if (/stop hand|thinking head/.test(low)) return { kind: 'cards', items: items(on) };
  if (/secret-password|long is strong/.test(low)) return { kind: 'password' };
  // Email.
  if (/envelope icon that flies|letter sent over/.test(low)) return { kind: 'email', param: 'fly' };
  if (/briefcase, a graduation cap/.test(low)) return { kind: 'cards', items: items(on) };
  if (/diagram of the address/.test(low)) return { kind: 'email', param: 'address' };
  if (/create-account-form/.test(low)) return { kind: 'email', param: /circle 3|password/.test(low) ? 'form-2' : 'form' };
  if (/exercise book/.test(low)) return { kind: 'email', param: 'notebook' };
  if (/five labelled parts/.test(low)) return { kind: 'email', param: 'parts' };
  if (/compose-window/.test(low)) {
    if (/paperclip|reply/.test(low)) return { kind: 'email', param: 'reply' };
    if (/circle 5|send/.test(low)) return { kind: 'email', param: 'send' };
    if (/first line/.test(low)) return { kind: 'email', param: 'greeting' };
    if (/middle lines/.test(low)) return { kind: 'email', param: 'message' };
    if (/last lines/.test(low)) return { kind: 'email', param: 'signoff' };
    return { kind: 'email', param: 'to' };
  }
  // The week 4 wrap-up.
  if (/seven small icons/.test(low)) return { kind: 'cards', items: items(on) };
  if (/five numbered steps/.test(low)) return { kind: 'steps', text: 'Folder → Note → Save → Search → Email' };
  if (/progress bar/.test(low)) return { kind: 'progress' };
  if (/gold tip icon/.test(low)) return { kind: 'tip' };
  if (/path leading/.test(low)) return { kind: 'sunrise' };
  return null;
}

/** The first practice block's task checks, e.g. ["frozen_app_closed", …]. */
function practiceChecks(lessonDir) {
  try {
    const block = fs.readFileSync(path.join(lessonDir, 'lesson.md'), 'utf8').split(':::try')[1]?.split(/\n:::/)[0] ?? '';
    return [...block.matchAll(/check:\s*(\w+)/g)].map((m) => m[1]);
  } catch {
    return [];
  }
}

function practiceFor(lessonDir, low) {
  const { sim, mode } = lessonPractice(lessonDir);
  // Weeks 5 and 6: the "Your turn" scene shows the drawn screen of the first task.
  if (sim === 'phone-security-sim') return { kind: 'shot', name: practiceChecks(lessonDir).some((c) => /last_seen|profile_photo|groups/.test(c)) ? 'whatsapp-privacy' : 'phone-screen-lock', focus: [] };
  if (sim === 'pc-fix-sim') {
    const first = practiceChecks(lessonDir)[0] ?? '';
    const name = { updates_installed: 'windows-update', usb_scanned: 'scan-flash-disk', fake_popup_closed: 'fake-virus-warning', frozen_app_closed: 'task-manager', internet_fixed: 'quick-settings', sound_fixed: 'quick-settings', backup_copied: 'copy-to-flash', usb_ejected: 'eject-safely' }[first] ?? 'task-manager';
    return { kind: 'shot', name, focus: [] };
  }
  if (sim === 'spot-the-scam') return { kind: 'phone', param: 'practice' };
  if (sim === 'file-explorer-sim') return mode === 'desktop' || /apps|hide|close/.test(low) ? { kind: 'desktop', param: 'switch' } : { kind: 'files', param: 'move' };
  if (sim === 'browser-sim') return { kind: 'browser', param: /search|choose/.test(low) ? 'search' : 'open' };
  if (sim === 'email-sim') return { kind: 'email', param: /create|account/.test(low) ? 'form' : 'message' };
  if (sim === 'typing-trainer') return { kind: 'practice', param: 'typing' };
  if (sim === 'label-the-parts') return { kind: 'parts', highlight: [] };
  if (sim === 'project') return { kind: 'text' };
  return { kind: 'practice', param: /typ/.test(low) ? 'typing' : 'balloons' };
}

const GWS_APPS = { drive: 'drive', docs: 'docs', sheets: 'sheets', slides: 'slides', forms: 'forms', calendar: 'calendar', gmail: 'gmail' };
const SIM_APP = { 'drive-sim': 'drive', 'docs-sim': 'docs', 'sheets-sim': 'sheets', 'slides-sim': 'slides', 'forms-sim': 'forms', 'calendar-sim': 'calendar', 'email-sim': 'gmail' };

/** The lesson's id from its lesson.md front matter, e.g. "aie-w01-l02". */
function lessonId(lessonDir) {
  try {
    return /^id:\s*["']?([\w-]+)/m.exec(fs.readFileSync(path.join(lessonDir, 'lesson.md'), 'utf8'))?.[1] ?? '';
  } catch {
    return '';
  }
}

export function resolveVisual(scene, index, total, lessonDir, lessonData = null) {
  const img = scene.image || '';
  const low = `${img} ${scene.onScreen} ${scene.title}`.toLowerCase();
  // Web Basics: every scene has its own drawing (src/hub/webscenes.mjs).
  const web = /web-basics[\\/].*lesson-0*(\d+)-/.exec(lessonDir);
  if (web && WEB[`${web[1]}.${index + 1}`]) return { kind: 'web', id: `${web[1]}.${index + 1}` };
  // AI for everyday life, Phones, money and safety, English Level 1: drawn scenes (src/hub/lifescenes.mjs).
  const life = `${lessonId(lessonDir)}.${index + 1}`;
  if (LIFE[life]) return { kind: 'web', id: life };
  // Google Workspace: "Sheets: …", "Drive: …" scenes act out the steps on a drawn app.
  const app = /^(Drive|Docs|Sheets|Slides|Forms|Calendar|Gmail):\s*/i.exec(img);
  if (app && index > 0) {
    // "Drive: New, Google Slides, Blank presentation…" opens that app: show it there.
    const opens = /Google (Docs|Sheets|Slides|Forms)/i.exec(img)?.[1]?.toLowerCase();
    return { kind: 'gws', app: opens ?? GWS_APPS[app[1].toLowerCase()], text: img.slice(app[0].length).trim(), data: lessonData?.start ?? {} };
  }
  // Account pages, the browser and the share box are all part of the Drive scenes.
  const other = /^(Browser|Google page|Drive share box|The pointer clicks the profile)[:\s]/i.exec(img);
  if (other && index > 0) {
    const toApp = /\bCalendar\b/.test(img) ? 'calendar' : 'drive';
    const share = /share box/i.test(other[1]) ? 'Share, ' : '';
    return { kind: 'gws', app: toApp, text: share + img.replace(/^[^:]*:\s*/, ''), data: lessonData?.start ?? {} };
  }
  const icons = /^(?:(?:two|three|four|five|six|seven)\s+(?:tool\s+)?)?icons?(?: appear one by one)?(?: in a row)?:?\s*(.*)$/i.exec(img);
  if (icons && index > 0) {
    const list = icons[1] ? icons[1] : 'Gmail, Drive, Docs, Sheets, Slides, Calendar, Forms';
    return { kind: 'cards', items: list.replace(/\b(a|an|the)\b\s*/gi, '').split(/,\s*|\s+and\s+/).map((s) => s.trim().replace(/^./, (c) => c.toUpperCase())).filter(Boolean).slice(0, 7) };
  }
  if (lessonData?.sim === 'project' && index === total - 1 && /preview|practice|checklist/i.test(img)) {
    return { kind: 'steps', text: (lessonData.steps ?? []).map((s) => s.id.replace(/^./, (c) => c.toUpperCase())).join(' → ') };
  }
  if (/^Icons?:/i.test(img) && index > 0) return { kind: 'cards', items: img.replace(/^Icons?:\s*/i, '').replace(/\b(a|an|the)\b\s*/gi, '').split(/,\s*|\s+and\s+/).map((s) => s.trim().replace(/^./, (c) => c.toUpperCase())).filter(Boolean).slice(0, 5) };
  if (index === total - 1 && /your turn|preview of the/i.test(low) && SIM_APP[lessonData?.sim]) return { kind: 'gws', app: SIM_APP[lessonData.sim], text: '', data: lessonData?.start ?? {}, practice: true };

  if (scene.visual) {
    // "shot:task-manager:1,2": a drawn screen whose numbered parts appear as the narrator speaks.
    if (/^shot:/.test(scene.visual)) {
      const [, name, focus = ''] = scene.visual.split(':').map((s) => s.trim());
      return { kind: 'shot', name, focus: focus.split(',').filter((x) => x !== '').map(Number) };
    }
    const [kind, param = ''] = scene.visual.split(':').map((s) => s.trim());
    return { kind, param };
  }
  // A named picture ("folders-cabinet.webp" or "The duka-stock picture"): the title card shows it,
  // and other scenes show it when nothing more specific fits.
  const picName = /([a-z0-9][a-z0-9-]*)\.(?:webp|png|jpe?g)/i.exec(img)?.[1] ?? /\bThe ([a-z0-9]+(?:-[a-z0-9]+)+) picture\b/i.exec(img)?.[1];
  const picFile = picName ? hasImage(lessonDir, picName) : null;
  if (index === 0) return picFile ? { kind: 'title', src: picFile } : { kind: 'title' };
  if (picFile && /^The [a-z0-9-]+ picture\b/i.test(img)) return { kind: 'image', src: picFile };
  if (index === total - 1 && /your turn|practi[cs]e|game/.test(low)) return practiceFor(lessonDir, low);
  const drawn = practical(scene, low, img, lessonDir);
  if (drawn) return drawn;
  if (/^tip\b/i.test(scene.onScreen) || /^tip\b/i.test(scene.title)) {
    if (/lift/.test(low)) return { kind: 'mouse', param: 'lift', tip: true };
    return { kind: 'tip' };
  }

  // A named picture file: use the real image when it exists, else a code-drawn diagram.
  const file = img.match(/([a-z0-9-]+)\.(webp|png|jpe?g|svg)/i);
  if (file) {
    const base = file[1];
    for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
      const p = path.join(lessonDir, 'images', `${base}.${ext}`);
      if (fs.existsSync(p)) return { kind: 'image', src: p };
    }
    const diagram = DIAGRAMS[base];
    if (diagram === 'parts') return { kind: 'parts', highlight: partsHighlight(img) };
    if (diagram === 'mouse') return { kind: 'mouse', param: 'hold' };
    if (diagram) return { kind: diagram, param: img };
  }

  if (/mouse|pointer|arrow moves|click|drag/.test(low)) {
    if (/double/.test(low)) return { kind: 'mouse', param: 'double' };
    if (/right[- ]?(button|click)/.test(low)) return { kind: 'mouse', param: 'right' };
    if (/drag|dropped|basket/.test(low)) return { kind: 'mouse', param: 'drag' };
    if (/lift/.test(low)) return { kind: 'mouse', param: 'lift' };
    if (/left button|click/.test(low)) return { kind: 'mouse', param: 'click' };
    return { kind: 'mouse', param: 'point' };
  }
  if (/keyboard|keys?\b|space bar|enter|backspace|shift/.test(low)) return { kind: 'keyboard', param: img };
  if (/monitor|system unit/.test(low)) return { kind: 'parts', highlight: partsHighlight(low) };
  if (/→|->|\bthen\b/.test(scene.onScreen)) return { kind: 'steps' };
  return { kind: 'text' };
}

/** Workspace scenes in one lesson build on each other: each starts with what the earlier ones did. */
export function carryWorkspace(visuals) {
  const prior = {};
  for (const v of visuals) {
    if (v?.kind !== 'gws') continue;
    if (v.practice) continue; // "Your turn" shows the practice's starting data
    v.prior = prior[v.app] ?? '';
    if (!/crossed out|with a tick/i.test(v.text)) prior[v.app] = v.prior ? `${v.prior}, ${v.text}` : v.text;
  }
}
