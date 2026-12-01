/**
 * One shared practice "Google account" for the Workspace simulators: Drive, Docs, Sheets, Slides,
 * Calendar, Forms and Gmail all read and change this state, so a sheet made in Sheets shows in
 * Drive and can be shared or attached in Gmail. `check()` answers each task's check string
 * (content/courses/google-workspace/NEW_CHECKS.md and the lesson brief).
 */
import { display, rangeCells, type Grid } from './formula';

export type AppId = 'drive' | 'docs' | 'sheets' | 'slides' | 'calendar' | 'forms' | 'gmail';
export type Role = 'viewer' | 'commenter' | 'editor';
export type Kind = 'folder' | 'doc' | 'sheet' | 'slides' | 'form' | 'file';

export type Item = { id: string; name: string; kind: Kind; parent: string | null; shares: { email: string; role: Role }[]; access: 'restricted' | 'anyone' };
export type Line = { id: string; text: string; style: 'normal' | 'h1' | 'h2' | 'bullet'; bold: boolean; size: number; image?: string; chart?: boolean };
export type Suggestion = { line: string; from: string; to: string; accepted: boolean };
export type Slide = { id: string; title: string; body: string; image?: string; notes: string };
export type CalEvent = { id: string; title: string; date: string; start: string; end: string; location: string; description: string; guests: string[]; reminder: string; repeat: string; attachments: string[] };
export type Question = { id: string; text: string; type: 'short_answer' | 'multiple_choice' | 'checkboxes'; options: string[]; required: boolean };
export type Mail = { id: string; from: string; to: string[]; subject: string; text: string; labels: string[]; attachments: { name: string; fromDrive: boolean }[]; sent?: boolean; replyAll?: boolean };
export type Chart = { type: 'column' | 'pie' | 'line'; title: string };

export type WS = {
  account: { email: string; signedIn: boolean; signedOut: boolean; passwordChoice: '' | 'save' | 'never'; apps: string[] };
  drive: { items: Item[]; computer: string[]; search: { q: string; found: string[] } };
  doc: { exists: boolean; title: string; lines: Line[]; mode: 'editing' | 'suggesting'; comments: { line: string; text: string }[]; suggestions: Suggestion[]; table: { cols: number; rows: number; cells: string[][]; bold: boolean[][] } | null; downloaded: string; autosaveSeen: boolean; imagesAvailable: string[] };
  sheet: { title: string; grid: Grid; bold: Record<string, boolean>; fmt: Record<string, 'KES'>; frozen: number; fitted: string[]; sortedBy: string; filter: { col: string; value: string } | null; charts: Chart[]; cond: string[]; pivot: { rows: string; values: string; columns: string } | null; history: { version: string; note: string; rows?: (string | number)[][] }[]; historyOpened: boolean; restored: boolean; selected: string };
  slides: { title: string; list: Slide[]; theme: string; presenter: boolean; showDone: boolean; imagesAvailable: string[] };
  cal: { today: string; events: CalEvent[]; guestListViewed: boolean };
  form: { title: string; questions: Question[]; previewed: boolean; linkCopied: boolean; responsesViewed: boolean; linked: boolean; responses: string[][] };
  mail: { inbox: Mail[]; sent: Mail[]; search: { q: string; count: number }; replyAll: boolean };
  answers: Record<string, string>;
};

let n = 0;
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(n++).toString(36)}`;
const kindOf = (name: string): Kind => (/\.(docx?|txt)$/i.test(name) ? 'file' : /\.(jpe?g|png)$/i.test(name) ? 'file' : 'doc');
const item = (name: string, kind: Kind, parent: string | null = null): Item => ({ id: uid('i'), name, kind, parent, shares: [], access: 'restricted' });
export const grid2 = (rows: (string | number)[][] = []): Grid => {
  const g: Grid = {};
  rows.forEach((r, ri) => r.forEach((v, ci) => {
    if (v !== '' && v !== null && v !== undefined) g[`${String.fromCharCode(65 + ci)}${ri + 1}`] = String(v);
  }));
  return g;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Start = Record<string, any>;

/** The starting state for a practice block (its `start:` values, by simulator and mode). */
export function initialState(sim: string, start: Start = {}, tasks: { check?: string; uses?: string }[] = []): WS {
  const ws: WS = {
    account: { email: start.account ?? 'learner@example.com', signedIn: start.signed_in ?? true, signedOut: false, passwordChoice: '', apps: [] },
    drive: { items: [], computer: start.computer_files ?? [], search: { q: '', found: [] } },
    doc: { exists: false, title: '', lines: [], mode: 'editing', comments: [], suggestions: [], table: null, downloaded: '', autosaveSeen: false, imagesAvailable: start.images_available ?? [] },
    sheet: { title: '', grid: {}, bold: {}, fmt: {}, frozen: 0, fitted: [], sortedBy: '', filter: null, charts: [], cond: [], pivot: null, history: [], historyOpened: false, restored: false, selected: '' },
    slides: { title: '', list: [], theme: '', presenter: false, showDone: false, imagesAvailable: start.images_available ?? [] },
    cal: { today: start.today ?? '2026-12-01', events: [], guestListViewed: false },
    form: { title: '', questions: [], previewed: false, linkCopied: false, responsesViewed: false, linked: false, responses: start.responses ?? [] },
    mail: { inbox: [], sent: [], search: { q: '', count: 0 }, replyAll: false },
    answers: {},
  };

  // Drive contents.
  for (const f of start.folders ?? []) {
    if (typeof f === 'string') ws.drive.items.push(item(f, 'folder'));
    else {
      const folder = item(f.name, 'folder');
      ws.drive.items.push(folder);
      for (const file of f.files ?? []) ws.drive.items.push(item(file, kindOf(file), folder.id));
    }
  }
  for (const f of start.drive_files ?? []) ws.drive.items.push(item(f, /contributions|budget|sales|marks/i.test(f) ? 'sheet' : 'doc'));
  if (start.drive_folder && !ws.drive.items.some((i) => i.name === start.drive_folder)) ws.drive.items.push(item(start.drive_folder, 'folder'));
  for (const s of start.shared ?? []) {
    const it = ws.drive.items.find((i) => i.name === s.file);
    if (it) it.access = s.access === 'anyone_with_link' ? 'anyone' : 'restricted';
  }

  // A document to work on.
  if (start.document) {
    ws.doc.exists = true;
    ws.doc.title = start.document;
    const text: string[] = start.text ?? [''];
    ws.doc.lines = text.map((t, i) => ({ id: uid('l'), text: t, style: 'normal', bold: false, size: i === 0 && sim === 'docs-sim' && text.length > 1 ? 11 : 11 }));
    if (!ws.drive.items.some((i) => i.name === start.document)) ws.drive.items.push(item(start.document, 'doc'));
  }
  if (start.document === null) ws.doc.exists = false;

  // A spreadsheet.
  if (start.title || start.rows) {
    ws.sheet.title = start.rows && start.rows.length > 1 ? start.title ?? '' : '';
    ws.sheet.grid = grid2(start.rows);
    ws.sheet.history = (start.history ?? []).map((h: Start) => ({ version: h.version, note: h.note }));
    if (ws.sheet.history.length) ws.sheet.history[0].rows = [...(start.rows ?? []), ['Halima Said', 9000]];
    if (ws.sheet.title) ws.drive.items.push(item(ws.sheet.title, 'sheet'));
  }
  if (start.spreadsheet && start.pivot) {
    ws.sheet.title = start.spreadsheet;
    ws.sheet.grid = grid2([['Item', 'Total (KSh)'], ...Object.entries(start.pivot as Record<string, number>)]);
    ws.drive.items.push(item(start.spreadsheet, 'sheet'));
  }

  // A presentation.
  if (start.presentation) {
    ws.slides.title = start.presentation;
    ws.slides.list = (start.slides ?? [start.presentation]).map((t: string) => ({ id: uid('s'), title: t, body: '', notes: '' }));
    ws.drive.items.push(item(start.presentation, 'slides'));
  }

  // A form with answers.
  if (start.form) {
    ws.form.title = start.form;
    ws.form.questions = [
      { id: uid('q'), text: 'Your first name', type: 'short_answer', options: [], required: false },
      { id: uid('q'), text: 'Which activity do you like most?', type: 'multiple_choice', options: ['Football', 'Tree planting', 'Drama', 'Clean-up days'], required: true },
      { id: uid('q'), text: 'Which day suits you best?', type: 'multiple_choice', options: ['Saturday', 'Sunday'], required: false },
    ];
    ws.drive.items.push(item(start.form, 'form'));
  }

  // Gmail.
  for (const m of start.inbox ?? []) ws.mail.inbox.push({ id: uid('m'), from: m.from, to: m.to ?? ['you'], subject: m.subject, text: m.text ?? '', labels: [], attachments: [] });

  // A blank sign-in screen only for the account lesson.
  if (sim === 'drive-sim' && start.signed_in === false) ws.account.signedIn = false;
  void tasks;
  return ws;
}

/** Which app a task (or a whole practice) starts in. */
export function appFor(sim: string, mode?: string, uses?: string, check?: string): AppId {
  const s = uses || sim;
  if (s.startsWith('drive')) return 'drive';
  if (s.startsWith('docs')) return 'docs';
  if (s.startsWith('sheets')) return 'sheets';
  if (s.startsWith('slides')) return 'slides';
  if (s.startsWith('calendar')) return 'calendar';
  if (s.startsWith('forms')) return 'forms';
  if (s.startsWith('email')) return 'gmail';
  if (check?.startsWith('folder_exists') || check?.startsWith('shared_with')) return 'drive';
  void mode;
  return 'drive';
}

// ---------------------------------------------------------------- checks

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
const docText = (ws: WS) => [...ws.doc.lines.map((l) => l.text), ...(ws.doc.table?.cells.flat() ?? [])].join('\n');
/** Common misspellings the Docs practice underlines in red. */
export const MISSPELT: Record<string, string> = { writting: 'writing', asistant: 'assistant', recieve: 'receive', adress: 'address', sincerly: 'sincerely', faithfuly: 'faithfully', experiance: 'experience', responsable: 'responsible', untill: 'until', comunity: 'community', bussiness: 'business', definately: 'definitely', thier: 'their', seperate: 'separate', occured: 'occurred' };
export const misspelt = (t: string) => words(t.toLowerCase().replace(/[^a-z\s']/g, ' ')).filter((w) => MISSPELT[w]);

function cmp(a: number, op: string, b: number) {
  return op === '>=' ? a >= b : op === '<=' ? a <= b : op === '>' ? a > b : op === '<' ? a < b : a === b;
}
function sameValue(actual: string | number, want: string) {
  const a = String(actual).replace(/,/g, '').trim();
  const w = want.replace(/,/g, '').trim();
  if (a !== '' && !isNaN(Number(a)) && !isNaN(Number(w))) return Math.abs(Number(a) - Number(w)) < 0.01;
  return a.toLowerCase() === w.toLowerCase();
}
export const visibleRows = (ws: WS) => {
  const rows = dataRows(ws);
  return ws.sheet.filter ? rows.filter((r) => String(display(ws.sheet.grid, `${ws.sheet.filter!.col}${r}`).value).toLowerCase() === ws.sheet.filter!.value.toLowerCase()) : rows;
};
/** Row numbers 2..last that have any data. */
export function dataRows(ws: WS) {
  const max = Math.max(1, ...Object.keys(ws.sheet.grid).map((a) => Number(a.slice(1))));
  const out: number[] = [];
  for (let r = 2; r <= max; r++) if (Object.keys(ws.sheet.grid).some((a) => a.slice(1) === String(r) && ws.sheet.grid[a] !== '')) out.push(r);
  return out;
}
export function pivotTable(ws: WS) {
  const p = ws.sheet.pivot;
  if (!p || !p.rows || !p.values) return null;
  const header = ['A', 'B', 'C', 'D', 'E'].map((c) => String(display(ws.sheet.grid, `${c}1`).value));
  const col = (name: string) => String.fromCharCode(65 + header.findIndex((h) => h.toLowerCase().startsWith(name.toLowerCase())));
  const rc = col(p.rows), vc = col(p.values), cc = p.columns ? col(p.columns) : '';
  const totals: Record<string, Record<string, number>> = {};
  const colsSeen: string[] = [];
  for (const r of dataRows(ws)) {
    const key = String(display(ws.sheet.grid, `${rc}${r}`).value);
    const sub = cc ? String(display(ws.sheet.grid, `${cc}${r}`).value) : 'Total';
    if (!colsSeen.includes(sub)) colsSeen.push(sub);
    totals[key] ??= {};
    totals[key][sub] = (totals[key][sub] ?? 0) + Number(display(ws.sheet.grid, `${vc}${r}`).value || 0);
  }
  return { rows: Object.keys(totals), cols: colsSeen, totals, grand: (k: string) => Object.values(totals[k] ?? {}).reduce((a, b) => a + b, 0) };
}

/** Is this check true now? */
export function check(ws: WS, raw: string): boolean {
  const c = raw.trim().replace(/^"|"$/g, '');
  const m = /^([a-z_]+)(?::(.*?))?(?:(>=|<=|=)(.*))?$/.exec(c);
  if (!m) return false;
  const [, name, argRaw = '', op = '', valRaw = ''] = m;
  const arg = argRaw.trim();
  const val = valRaw.trim();
  const num = Number(val);
  const findItem = (nm: string) => ws.drive.items.find((i) => i.name.toLowerCase() === nm.toLowerCase());

  switch (name) {
    // Account
    case 'signed_in':
      return ws.account.signedIn;
    case 'signed_out':
      return ws.account.signedOut;
    case 'password_not_saved':
      return ws.account.passwordChoice === 'never';
    case 'app_opened':
      return ws.account.apps.includes(arg);
    // Drive
    case 'folder_exists':
      return ws.drive.items.some((i) => i.kind === 'folder' && i.name.toLowerCase() === arg.toLowerCase());
    case 'file_exists':
      return Boolean(findItem(arg));
    case 'file_in_folder': {
      const [file, folder] = arg.split('>').map((s) => s.trim());
      const f = findItem(folder);
      return Boolean(f && ws.drive.items.some((i) => i.name === file && i.parent === f.id));
    }
    case 'shared_with': {
      const [email, role] = `${arg}=${val}`.split('=');
      return ws.drive.items.some((i) => i.shares.some((s) => s.email.toLowerCase() === email.toLowerCase() && s.role === role));
    }
    case 'general_access':
      return findItem(arg)?.access === (val === 'restricted' ? 'restricted' : 'anyone');
    case 'search_found':
      return ws.drive.search.found.includes(arg);
    // Docs
    case 'doc_exists':
      return ws.doc.exists;
    case 'doc_title':
      return ws.doc.exists && ws.doc.title.trim().toLowerCase() === arg.toLowerCase();
    case 'line_count':
      return cmp(ws.doc.lines.filter((l) => l.text.trim()).length, op, num);
    case 'word_count':
      return cmp(words(docText(ws)).length, op, num);
    case 'paragraph_count':
      return cmp(ws.doc.lines.filter((l) => l.text.trim()).length, op, num);
    case 'sentence_count':
      return cmp(ws.doc.lines.map((l) => l.text).join(' ').split(/[.!?]+/).filter((s) => words(s).length >= 3).length, op, num);
    case 'autosave_seen':
      return ws.doc.autosaveSeen;
    case 'has_heading':
      return ws.doc.lines.some((l) => l.style !== 'normal' && l.style !== 'bullet' && l.text.trim().toLowerCase() === arg.toLowerCase());
    case 'heading_count':
      return cmp(ws.doc.lines.filter((l) => (l.style === 'h1' || l.style === 'h2') && l.text.trim()).length, op, num);
    case 'bullet_count':
      return cmp(ws.doc.lines.filter((l) => l.style === 'bullet' && l.text.trim()).length, op, num);
    case 'has_bold':
      return ws.doc.lines.some((l) => l.bold && l.text.toLowerCase().includes(arg.toLowerCase())) || Boolean(ws.doc.table?.cells.some((row, r) => row.some((cell, k) => ws.doc.table!.bold[r][k] && cell.toLowerCase().includes(arg.toLowerCase()))));
    case 'font_size_at_least':
      return ws.doc.lines.some((l) => l.text.trim().toLowerCase() === arg.toLowerCase() && l.size >= num);
    case 'no_spelling_errors':
      return misspelt(docText(ws)).length === 0;
    case 'contains':
      return docText(ws).toLowerCase().includes(arg.toLowerCase());
    case 'contains_number':
      return /\d/.test(ws.doc.lines.filter((l) => !l.chart).map((l) => l.text).join(' ').replace(ws.doc.title, ''));
    case 'mode':
      return ws.doc.mode === arg;
    case 'comment_count':
      return cmp(ws.doc.comments.length, op, num);
    case 'suggestion_count':
      return cmp(ws.doc.suggestions.length, op, num);
    case 'suggestion_accepted':
      return ws.doc.suggestions.some((s) => s.accepted);
    case 'table_exists': {
      const [cols, rows] = arg.split('x').map(Number);
      return ws.doc.table?.cols === cols && ws.doc.table?.rows === rows;
    }
    case 'table_filled_rows':
      return cmp(ws.doc.table?.cells.filter((r) => r.every((x) => x.trim())).length ?? 0, op, num);
    case 'image_count':
      return cmp(ws.doc.lines.filter((l) => l.image).length, op, num);
    case 'downloaded_as':
      return ws.doc.downloaded === arg;
    case 'doc_contains_chart':
      return ws.doc.lines.some((l) => l.chart);
    // Sheets
    case 'sheet_title':
      return ws.sheet.title.trim().toLowerCase() === arg.toLowerCase();
    case 'cell_equals': {
      const [cell, want] = [arg || '', val];
      return sameValue(display(ws.sheet.grid, cell.toUpperCase()).value, want);
    }
    case 'formula_contains':
      return (ws.sheet.grid[arg.toUpperCase()] ?? '').toUpperCase().startsWith('=') && (ws.sheet.grid[arg.toUpperCase()] ?? '').toUpperCase().includes(val.toUpperCase());
    case 'selected':
      return ws.sheet.selected === arg.toUpperCase();
    case 'number_format':
      return rangeCells(arg).every((a) => ws.sheet.fmt[a] === 'KES');
    case 'bold_row':
      return Object.keys(ws.sheet.grid).filter((a) => a.slice(1) === arg).every((a) => ws.sheet.bold[a]) && Object.keys(ws.sheet.grid).some((a) => a.slice(1) === arg);
    case 'column_fits':
      return ws.sheet.fitted.includes(arg.toUpperCase());
    case 'frozen_rows':
      return ws.sheet.frozen === Number(arg || val);
    case 'sorted_by': {
      const [col, dir] = arg.split(/\s+/);
      if (ws.sheet.sortedBy !== `${col} ${dir}`) return false;
      const vals = dataRows(ws).map((r) => display(ws.sheet.grid, `${col}${r}`).value);
      return vals.every((v, i) => i === 0 || (typeof v === 'number' && typeof vals[i - 1] === 'number' ? (dir === 'desc' ? (vals[i - 1] as number) >= v : (vals[i - 1] as number) <= v) : dir === 'desc' ? String(vals[i - 1]).localeCompare(String(v)) >= 0 : String(vals[i - 1]).localeCompare(String(v)) <= 0));
    }
    case 'filter_on':
      return ws.sheet.filter?.col === arg.toUpperCase() && ws.sheet.filter.value.toLowerCase() === val.toLowerCase();
    case 'visible_rows':
      return visibleRows(ws).length === Number(arg || val);
    case 'chart_exists':
      return ws.sheet.charts.some((ch) => ch.type === arg);
    case 'chart_title':
      return ws.sheet.charts.some((ch) => ch.title.trim().toLowerCase() === arg.toLowerCase());
    case 'conditional_format':
      return ws.sheet.cond.includes(arg.toUpperCase());
    case 'version_history_opened':
      return ws.sheet.historyOpened;
    case 'version_restored':
      return ws.sheet.restored;
    case 'pivot_exists':
      return Boolean(ws.sheet.pivot);
    case 'pivot_value': {
      const t = pivotTable(ws);
      return Boolean(t && Math.abs(t.grand(arg) - num) < 0.01);
    }
    case 'pivot_columns':
      return ws.sheet.pivot?.columns.toLowerCase() === arg.toLowerCase();
    // Slides
    case 'presentation_title':
      return ws.slides.title.trim().toLowerCase() === arg.toLowerCase();
    case 'slide_title':
      return ws.slides.list[Number(arg) - 1]?.title.trim().toLowerCase() === val.toLowerCase();
    case 'slide_count':
      return cmp(ws.slides.list.length, op, num);
    case 'slide_bullets': {
      const s = ws.slides.list[Number(arg) - 1];
      return cmp(s ? s.body.split('\n').filter((x) => x.trim()).length : 0, op, num);
    }
    case 'slide_has_image':
      return Boolean(ws.slides.list[Number(arg) - 1]?.image);
    case 'theme_applied':
      return Boolean(ws.slides.theme);
    case 'speaker_notes_count':
      return cmp(ws.slides.list.filter((s) => s.notes.trim()).length, op, num);
    case 'speaker_notes_contains':
      return (ws.slides.list[Number(arg) - 1]?.notes ?? '').toLowerCase().includes(val.toLowerCase());
    case 'presenter_view_opened':
      return ws.slides.presenter;
    case 'slideshow_completed':
      return ws.slides.showDone;
    // Calendar
    case 'event_exists':
      return ws.cal.events.some((e) => e.title.trim().toLowerCase() === arg.toLowerCase());
    case 'event_time': {
      const e = ws.cal.events.find((x) => x.title.toLowerCase() === arg.toLowerCase());
      return Boolean(e && `${e.date}T${e.start}` === val);
    }
    case 'event_location':
      return ws.cal.events.some((e) => e.title.toLowerCase() === arg.toLowerCase() && e.location.trim().toLowerCase() === val.toLowerCase());
    case 'event_repeats':
      return ws.cal.events.some((e) => e.title.toLowerCase() === arg.toLowerCase() && e.repeat === val);
    case 'event_description_contains':
      return ws.cal.events.some((e) => e.title.toLowerCase() === arg.toLowerCase() && e.description.toLowerCase().includes(val.toLowerCase()));
    case 'reminder_set':
      return ws.cal.events.some((e) => e.reminder && e.reminder !== 'none');
    case 'guest_invited':
      return ws.cal.events.some((e) => e.guests.map((g) => g.toLowerCase()).includes(arg.toLowerCase()));
    case 'event_attachment':
      return ws.cal.events.some((e) => e.attachments.includes(arg));
    case 'guest_list_viewed':
      return ws.cal.guestListViewed;
    // Forms
    case 'form_title':
      return ws.form.title.trim().toLowerCase() === arg.toLowerCase();
    case 'has_type':
      return ws.form.questions.some((q) => q.type === arg && q.text.trim());
    case 'question_count':
      return cmp(ws.form.questions.filter((q) => q.text.trim()).length, op, num);
    case 'required_count':
      return cmp(ws.form.questions.filter((q) => q.required).length, op, num);
    case 'form_previewed':
      return ws.form.previewed;
    case 'link_copied':
      return ws.form.linkCopied;
    case 'responses_viewed':
      return ws.form.responsesViewed;
    case 'responses_linked_to_sheet':
      return ws.form.linked;
    // Gmail
    case 'search_results':
      return cmp(ws.mail.search.count, op, num);
    case 'label_count':
      return cmp(ws.mail.inbox.filter((x) => x.labels.includes(arg)).length, op, num);
    case 'reply_all_used':
      return ws.mail.replyAll;
    case 'attachment_from_drive':
      return ws.mail.sent.some((x) => x.attachments.some((a) => a.fromDrive && a.name.toLowerCase() === arg.toLowerCase()));
    case 'email_to':
      return ws.mail.sent.some((x) => x.to.some((t) => t.toLowerCase() === arg.toLowerCase()));
    case 'attachment_name':
      return ws.mail.sent.some((x) => x.attachments.some((a) => a.name.toLowerCase() === arg.toLowerCase()));
    case 'email_sent_valid':
      return ws.mail.sent.some((x) => mailIsGood(x));
    // Anywhere
    case 'answer_given': {
      const want = arg.split(',').map((s) => s.trim().toLowerCase());
      const given = Object.values(ws.answers).join(' ').toLowerCase();
      return want.every((w) => given.includes(w));
    }
    default:
      return false;
  }
}

/** A polite email: valid address, a subject, a greeting, a real sentence and a sign-off. */
export function mailIsGood(m: Mail) {
  const t = m.text.trim();
  return (
    m.to.every((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) &&
    m.to.length > 0 &&
    m.subject.trim().length > 2 &&
    /^(dear|hello|hi|good (morning|afternoon))\b/i.test(t) &&
    t.split(/[.!?]/).some((s) => words(s).length >= 4) &&
    /(regards|faithfully|sincerely|thank you|thanks|blessings)/i.test(t)
  );
}
