// Drawing helpers for the everyday-life courses (AI for everyday life, Phones, money and safety,
// English Level 1). Each returns an HTML string that src/hub/web.jsx shows inside a phone or on a
// plain board. Plain data, no JSX, so node (scripts/hub/visuals.mjs) can read it too.
// No emoji anywhere: the video machines may not have an emoji font.

const F = 'font-family:Inter,sans-serif;color:#17140F;';
export const GOLD = '#E8A93C';
export const AMBER = '#C97A2B';
export const GREEN = '#3f8f5a';
export const RED = '#c0392b';
const LINE = '#eadcc3';
const MUTE = '#8d8576';

// ------------------------------------------------------------------ text marks
/** Gold highlight behind words. */
export const hl = (t) => `<span style="background:#fde3a7;border-radius:6px;padding:0 4px">${t}</span>`;
/** Amber words. */
export const g = (t) => `<span style="color:${AMBER}">${t}</span>`;
/** Wrong: red and struck through. */
export const no = (t) => `<span style="color:${RED};text-decoration:line-through;text-decoration-thickness:3px">${t}</span>`;
/** Right: green. */
export const ok = (t) => `<span style="color:${GREEN}">${t}</span>`;
/** Blurred private details. */
export const blur = (t) => `<span style="filter:blur(4px);background:#f3e2c2;border-radius:4px">${t}</span>`;
const glow = `box-shadow:0 0 0 4px ${GOLD};`;

// ------------------------------------------------------------------ small inline icons (SVG)
const ic = (d, size = 22, fill = 'none', stroke = '#17140F') => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block"><path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const I = {
  send: (s, c = '#fff') => ic('M4 12 L20 4 L14 20 L11 13 Z', s, c, c),
  mic: (s, c) => ic('M12 3 a3 3 0 0 1 3 3 v6 a3 3 0 0 1 -6 0 v-6 a3 3 0 0 1 3 -3 Z M6 11 a6 6 0 0 0 12 0 M12 17 v4', s, 'none', c),
  plus: (s, c) => ic('M12 5 v14 M5 12 h14', s, 'none', c),
  clip: (s, c) => ic('M16 7 l-7 7 a2.5 2.5 0 0 0 3.5 3.5 l7 -7 a4.5 4.5 0 0 0 -6.4 -6.4 l-7 7 a6.5 6.5 0 0 0 9.2 9.2 l5 -5', s, 'none', c),
  back: (s, c = '#fff') => ic('M15 5 L8 12 L15 19', s, 'none', c),
  lock: (s, c) => ic('M6 11 h12 v10 h-12 Z M8 11 v-3 a4 4 0 0 1 8 0 v3', s, 'none', c),
  search: (s, c) => ic('M11 4 a7 7 0 1 1 0 14 a7 7 0 1 1 0 -14 M16 16 l5 5', s, 'none', c),
  phone: (s, c) => ic('M5 4 h4 l2 5 l-3 2 a11 11 0 0 0 5 5 l2 -3 l5 2 v4 a2 2 0 0 1 -2 2 A16 16 0 0 1 3 6 a2 2 0 0 1 2 -2', s, 'none', c),
  video: (s, c) => ic('M3 7 h12 v10 h-12 Z M15 10 l6 -3 v10 l-6 -3', s, 'none', c),
};

// ------------------------------------------------------------------ the phone screen (250 x 378)
/** A whole phone screen: optional status bar, then the app. */
export const scr = (inner, bg = '#fff', status = true) =>
  `<div style="${F}height:378px;display:flex;flex-direction:column;background:${bg};font-size:15px;line-height:1.35;overflow:hidden">${status ? statusBar() : ''}${inner}</div>`;
export const statusBar = (net = '4G', dark = false) =>
  `<div style="display:flex;justify-content:space-between;padding:3px 12px;font-size:11px;font-weight:700;color:${dark ? '#fff' : '#17140F'};background:${dark ? '#17140F' : 'transparent'}"><span>10:15</span><span>${net} &nbsp;▮▮▮ &nbsp;84%</span></div>`;
/** An app's top bar. */
export const bar = (title, o = {}) =>
  `<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:${o.bg ?? '#fff'};color:${o.fg ?? '#17140F'};font-weight:700;font-size:16px;border-bottom:1px solid ${o.bg ? 'transparent' : '#eee'}">${o.back ? I.back(18, o.fg ?? '#17140F') : ''}<span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</span>${o.right ?? ''}</div>`;
const fill = (inner, st = '') => `<div style="flex:1;overflow:hidden;${st}">${inner}</div>`;
/** A tag that floats over the screen to name what matters. */
export const tag = (t, c = GOLD, fg = '#17140F') => `<div style="margin:8px auto 0;width:fit-content;max-width:92%;text-align:center;background:${c};color:${fg};font-weight:800;font-size:14px;border-radius:99px;padding:6px 12px">${t}</div>`;
export const warn = (t) => tag(t, '#fbe0c2', '#8a3d00');

// ---- AI chat app
const bubble = ([who, t, st = '']) =>
  who === 'me'
    ? `<div style="align-self:flex-end;background:#fdf0d8;border:2px solid #f1d39b;border-radius:14px 14px 4px 14px;padding:6px 10px;max-width:82%;${st}">${t}</div>`
    : who === 'note'
      ? `<div style="align-self:center">${t}</div>`
      : `<div style="align-self:flex-start;background:#f3f1ec;border-radius:14px 14px 14px 4px;padding:6px 10px;max-width:90%;${st}">${t}</div>`;
/** An AI assistant chat. msgs: [['me'|'ai'|'note', html, style?]]. o: { typed, hl: 'box'|'send'|'new'|'mic'|'plus', empty, top }. */
export const ai = (msgs = [], o = {}) =>
  scr(
    bar(`<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:20px;height:20px;border-radius:99px;background:${GOLD};display:inline-block"></span>AI assistant</span>`, { right: `<span style="font-size:12px;border:2px solid ${LINE};border-radius:99px;padding:3px 8px;${o.hl === 'new' ? glow : ''}">+ New chat</span>` }) +
      (o.top ?? '') +
      fill(
        msgs.length ? `<div style="height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:7px;padding:8px 10px;box-sizing:border-box">${msgs.map(bubble).join('')}</div>` : `<div style="height:100%;display:flex;align-items:center;justify-content:center;font:700 19px Fraunces,serif;color:${MUTE}">${o.empty ?? 'What can I help with?'}</div>`,
      ) +
      `<div style="display:flex;gap:6px;align-items:center;padding:8px;border-top:1px solid #eee"><span style="border-radius:99px;padding:3px;${o.hl === 'plus' ? glow : ''}">${I.plus(20)}</span><div style="flex:1;border:2px solid ${LINE};border-radius:99px;padding:6px 10px;font-size:13px;min-height:18px;${o.hl === 'box' ? glow : ''}">${o.typed ?? `<span style="color:#9a9282">Ask anything</span>`}</div><span style="border-radius:99px;padding:3px;${o.hl === 'mic' ? glow : ''}">${I.mic(20)}</span><span style="background:#17140F;border-radius:99px;padding:6px;${o.hl === 'send' ? glow : ''}">${I.send(14)}</span></div>`,
  );

// ---- messages (SMS)
/** An SMS conversation from one sender. o: { hlFrom, note } */
export const sms = (from, msgs, o = {}) =>
  scr(
    bar(`<span style="${o.hlFrom ? `background:#fde3a7;border-radius:6px;padding:0 4px` : ''}">${from}</span>`, { back: true }) +
      fill(`<div style="padding:10px;display:flex;flex-direction:column;gap:8px">${msgs.map((m) => `<div style="background:#f1efea;border-radius:14px 14px 14px 4px;padding:8px 10px;font-size:13.5px;max-width:92%">${m}</div>`).join('')}${o.note ?? ''}</div>`) +
      `<div style="padding:8px;border-top:1px solid #eee"><div style="border:2px solid ${LINE};border-radius:99px;padding:6px 10px;font-size:13px;color:#9a9282">Text message</div></div>`,
  );

// ---- WhatsApp-style chat
export const WA = '#075e54';
/** A chat in a green messaging app. msgs: [['me'|'them', html]]. o: { hl: 'mic'|'clip', sub, typed } */
export const wa = (title, msgs, o = {}) =>
  scr(
    bar(`${title}${o.sub ? `<div style="font-size:11px;font-weight:400;opacity:.8">${o.sub}</div>` : ''}`, { bg: WA, fg: '#fff', back: true }) +
      fill(
        `<div style="height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:7px;padding:8px 10px;box-sizing:border-box">${msgs
          .map(([who, t]) => `<div style="align-self:${who === 'me' ? 'flex-end' : 'flex-start'};background:${who === 'me' ? '#dcf8c6' : '#fff'};border-radius:10px;padding:6px 9px;font-size:13.5px;max-width:86%;box-shadow:0 1px 1px rgba(0,0,0,.1)">${t}</div>`)
          .join('')}</div>`,
        'background:#efe7de',
      ) +
      `<div style="display:flex;gap:6px;align-items:center;padding:7px;background:#efe7de"><div style="flex:1;display:flex;align-items:center;gap:6px;background:#fff;border-radius:99px;padding:6px 10px;font-size:13px;color:#9a9282"><span style="flex:1">${o.typed ?? 'Message'}</span><span style="border-radius:99px;${o.hl === 'clip' ? glow : ''}">${I.clip(18, MUTE)}</span></div><span style="background:#00a884;border-radius:99px;padding:8px;${o.hl === 'mic' ? glow : ''}">${o.typed ? I.send(16) : I.mic(16, '#fff')}</span></div>`,
  );
/** A voice-note bubble. */
export const voiceNote = (len = '0:07') => `<span style="display:inline-flex;align-items:center;gap:6px">▶ <span style="letter-spacing:-1px;color:${MUTE}">ılıllılıılllıılı</span> ${len}</span>`;

// ---- lists: settings, menus, the mobile money menu
const toggle = (on) => `<span style="display:inline-block;width:34px;height:20px;border-radius:99px;background:${on ? GREEN : '#cfc8ba'};position:relative;flex:none"><span style="position:absolute;top:2px;${on ? 'right' : 'left'}:2px;width:16px;height:16px;border-radius:99px;background:#fff"></span></span>`;
/**
 * A settings-style list. rows: [label, right?, lit?] where right is true/false (a switch), text, or ''.
 * o: { top: html above the list }
 */
export const list = (title, rows, o = {}) =>
  scr(
    bar(title, { back: o.back !== false }) +
      (o.top ?? '') +
      fill(
        rows
          .map(([label, right = '›', lit]) => `<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #f0ebe1;${lit ? `background:#fdf0d8;box-shadow:inset 4px 0 0 ${GOLD};font-weight:700` : ''}"><span style="flex:1">${label}</span>${typeof right === 'boolean' ? toggle(right) : `<span style="color:${MUTE};font-size:13px;text-align:right">${right}</span>`}</div>`)
          .join(''),
      ),
  );
/** The mobile money menu, a form step, or a confirmation, in the phone's money app. */
export const MM = '#1d7a46';
export const money = (title, body) => scr(bar(title, { bg: MM, fg: '#fff', back: true }) + fill(body, 'padding:10px 12px'));
export const menu = (items, lit = -1) =>
  money(
    'Mobile money',
    items.map((t, i) => `<div style="padding:9px 10px;border-radius:8px;margin-bottom:4px;${i === lit ? `background:#fdf0d8;box-shadow:0 0 0 3px ${GOLD};font-weight:700` : 'background:#f6f4ef'}">${i + 1}. ${t}</div>`).join(''),
  );
/** One question in the money app, e.g. field('Enter phone number', '0712 345 678'). */
export const field = (label, value = '', o = {}) =>
  `<div style="font-weight:700;margin:6px 0">${label}</div><div style="border:2px solid ${o.lit ? GOLD : '#cbbd9f'};border-radius:8px;padding:9px 10px;font-size:18px;letter-spacing:1px;min-height:22px;background:#fff;${o.lit ? glow : ''}">${value}</div>`;
export const btns = (a = 'Cancel', b = 'OK', lit = '') => `<div style="display:flex;gap:8px;margin-top:14px">${[a, b].map((x) => `<span style="flex:1;text-align:center;padding:9px;border-radius:8px;font-weight:700;${x === b ? `background:${MM};color:#fff` : 'background:#eee'};${x === lit ? glow : ''}">${x}</span>`).join('')}</div>`;
/** The PIN pad: n dots typed. */
export const pinPad = (n = 4, cover = false, len = 4) =>
  `<div style="text-align:center;font-weight:700;margin:4px 0 8px">Enter PIN</div><div style="display:flex;justify-content:center;gap:10px;margin-bottom:12px">${Array.from({ length: len }, (_, i) => `<span style="width:14px;height:14px;border-radius:99px;border:2px solid #17140F;background:${i < n ? '#17140F' : 'transparent'}"></span>`).join('')}</div><div style="position:relative"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => `<div style="background:#f1efea;border-radius:8px;text-align:center;padding:8px;font-weight:700;font-size:17px">${k}</div>`).join('')}</div>${cover ? `<div style="position:absolute;inset:-6px -14px -10px 40px;background:#8a5a34;border-radius:40px 20px 20px 60px;opacity:.93"></div>` : ''}</div>`;

// ---- home screen and notifications
const APPS = [
  ['Phone', '#3f8f5a', 'phone'],
  ['Messages', '#2f6fd6', 'sms'],
  ['Camera', '#555', 'cam'],
  ['Settings', '#8d8576', 'gear'],
  ['Play Store', '#ffffff', 'play'],
  ['WhatsApp', '#25d366', 'chat'],
  ['Money', MM, 'money'],
  ['Drive', '#ffffff', 'drive'],
  ['AI', GOLD, 'ai'],
  ['Maps', '#ffffff', 'map'],
  ['Old Game', '#b05cc0', 'game'],
  ['Videos', '#d93025', 'play2'],
];
const glyph = {
  phone: I.phone(20, '#fff'),
  sms: ic('M4 5 h16 v11 h-9 l-5 4 v-4 h-2 Z', 20, 'none', '#fff'),
  cam: ic('M4 8 h4 l2 -2 h4 l2 2 h4 v11 h-16 Z M12 10 a3.5 3.5 0 1 1 0 7 a3.5 3.5 0 1 1 0 -7', 20, 'none', '#fff'),
  gear: ic('M12 8 a4 4 0 1 1 0 8 a4 4 0 1 1 0 -8 M12 2 v3 M12 19 v3 M2 12 h3 M19 12 h3 M5 5 l2 2 M17 17 l2 2 M5 19 l2 -2 M17 7 l2 -2', 20, 'none', '#fff'),
  play: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 3 L19 12 L5 21 Z" fill="#34a853"/><path d="M5 3 L13 12 L5 21 Z" fill="#4285f4"/><path d="M5 3 L19 12 L13 12 Z" fill="#fbbc04"/></svg>`,
  chat: ic('M12 3 a9 9 0 0 1 0 18 a9 9 0 0 1 -4 -1 l-4 1 l1 -4 a9 9 0 0 1 7 -14', 20, 'none', '#fff'),
  money: `<span style="color:#fff;font-weight:900;font-size:13px">KSh</span>`,
  drive: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 3 h8 l6 11 h-8 Z" fill="#fbbc04"/><path d="M8 3 L2 14 l4 7 L12 10 Z" fill="#34a853"/><path d="M6 21 h12 l4 -7 h-12 Z" fill="#4285f4"/></svg>`,
  ai: `<span style="width:16px;height:16px;border-radius:99px;border:3px solid #17140F;display:block"></span>`,
  map: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2 a6 6 0 0 1 6 6 c0 5 -6 12 -6 12 s-6 -7 -6 -12 a6 6 0 0 1 6 -6" fill="#d93025"/><circle cx="12" cy="8" r="2.4" fill="#fff"/></svg>`,
  game: ic('M6 9 h12 a3 3 0 0 1 3 3 v2 a3 3 0 0 1 -5 2 l-1 -1 h-6 l-1 1 a3 3 0 0 1 -5 -2 v-2 a3 3 0 0 1 3 -3 M8 11 v3 M6.5 12.5 h3', 20, 'none', '#fff'),
  play2: `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 6 L18 12 L8 18 Z" fill="#fff"/></svg>`,
};
/** The home screen. o: { lit: app name, tap: app name (a finger ring), menu: app name (long-press menu), page: 1|2 } */
export const home = (o = {}) => {
  const apps = o.page === 2 ? APPS.slice(6).concat(APPS.slice(0, 2)) : APPS.slice(0, 12);
  return scr(
    `<div style="flex:1;background:linear-gradient(160deg,#f6e3bd,#e9b866 60%,#c97a2b);padding:16px 10px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px 4px;align-content:start;position:relative">${apps
      .map(([name, bg, k]) => {
        const lit = o.lit === name || o.tap === name || o.menu === name;
        return `<div style="text-align:center;position:relative"><div style="width:46px;height:46px;margin:0 auto;border-radius:14px;background:${bg};display:flex;align-items:center;justify-content:center;box-shadow:0 2px 4px rgba(0,0,0,.2);${lit ? `box-shadow:0 0 0 4px #fff,0 0 0 7px ${AMBER}` : ''}">${glyph[k]}</div><div style="font-size:10.5px;font-weight:600;margin-top:3px;white-space:nowrap">${name}</div>${o.tap === name ? `<span style="position:absolute;left:50%;top:23px;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:99px;border:4px solid rgba(255,255,255,.95);box-shadow:0 0 0 3px ${AMBER}"></span>` : ''}${o.menu === name ? `<div style="position:absolute;z-index:2;top:62px;left:-6px;width:120px;background:#fff;border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.25);text-align:left;font-size:13px">${['App info', 'Uninstall'].map((x) => `<div style="padding:8px 10px;${x === o.menuLit ? `background:#fdf0d8;font-weight:800` : ''}">${x}</div>`).join('')}</div>` : ''}</div>`;
      })
      .join('')}${o.swipe ? `<div style="position:absolute;bottom:20px;left:0;right:0;text-align:center;font-weight:800;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.4)">${o.swipe}</div>` : ''}<div style="position:absolute;bottom:8px;left:0;right:0;display:flex;justify-content:center;gap:6px">${[1, 2].map((p) => `<span style="width:7px;height:7px;border-radius:9px;background:${(o.page ?? 1) === p ? '#fff' : 'rgba(255,255,255,.5)'}"></span>`).join('')}</div></div>`,
    '#fff',
  );
};
/** The pulled-down shade: quick switches and notifications. tiles: [name, on, lit] */
export const shade = (tiles, notes = []) =>
  scr(
    `<div style="flex:1;background:#232019;color:#fff;padding:10px"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${tiles
      .map(([n, on, lit]) => `<div style="border-radius:12px;padding:10px 4px;text-align:center;font-size:12px;font-weight:700;background:${on ? GOLD : '#3b362c'};color:${on ? '#17140F' : '#fff'};${lit ? `box-shadow:0 0 0 3px #fff` : ''}">${n}<div style="font-weight:400;font-size:10px">${on ? 'On' : 'Off'}</div></div>`)
      .join('')}</div>${notes.map((n) => `<div style="background:#fff;color:#17140F;border-radius:12px;padding:8px 10px;margin-top:8px;font-size:13px">${n}</div>`).join('')}</div>`,
    '#232019',
    false,
  );
/** A call screen. */
export const call = (who, sub, bubbleText = '', o = {}) =>
  scr(
    `<div style="flex:1;background:#232019;color:#fff;text-align:center;padding:24px 14px;position:relative"><div style="width:70px;height:70px;border-radius:99px;background:#5a5346;margin:0 auto 10px;display:flex;align-items:center;justify-content:center">${I.phone(30, '#fff')}</div><div style="font-weight:800;font-size:19px">${who}</div><div style="opacity:.75;font-size:13px;margin-top:2px">${sub}</div>${bubbleText ? `<div style="margin:18px auto 0;background:#fff;color:#17140F;border-radius:14px;padding:9px 12px;font-size:14px;max-width:88%;${o.cross ? `text-decoration:line-through;text-decoration-color:${RED};text-decoration-thickness:3px` : ''}">${bubbleText}</div>` : ''}${o.warn ? warn(o.warn) : ''}<div style="position:absolute;bottom:22px;left:0;right:0;display:flex;justify-content:center;gap:50px"><span style="width:50px;height:50px;border-radius:99px;background:${RED};display:flex;align-items:center;justify-content:center;${o.hang ? `box-shadow:0 0 0 4px #fff` : ''}">${I.phone(22, '#fff')}</span></div></div>`,
    '#232019',
    false,
  );
/** An app store search result list. results: [name, maker, downloads, stars, lit] */
export const store = (query, results, o = {}) =>
  scr(
    `<div style="padding:8px 10px"><div style="display:flex;align-items:center;gap:6px;border-radius:99px;background:#f1efea;padding:7px 10px">${I.search(16, MUTE)}<span>${query}</span></div></div>` +
      fill(
        results
          .map(([name, maker, dl, stars, lit]) => `<div style="display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid #f0ebe1;align-items:center"><div style="width:44px;height:44px;border-radius:12px;background:${lit === 'fake' ? '#b05cc0' : '#5f6368'};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px">${lit === 'fake' ? '$' : '='}</div><div style="flex:1;font-size:13px"><div style="font-weight:700;font-size:14.5px">${name}</div><div style="${o.hl === 'maker' ? hlStyle(lit) : ''}">${maker}</div><div style="color:${MUTE};${o.hl === 'dl' ? hlStyle(lit) : ''}">${dl} downloads · ${stars}</div></div></div>`)
          .join('') + (o.after ?? ''),
      ),
  );
const hlStyle = (lit) => (lit === 'fake' ? `background:#fbe0c2;color:#8a3d00;font-weight:700;border-radius:4px;padding:0 3px` : `background:#d9eedf;color:${GREEN};font-weight:700;border-radius:4px;padding:0 3px`);
/** An email inbox: rows [from, subject, lit] */
export const inbox = (rows, o = {}) =>
  scr(
    bar(o.title ?? 'Inbox', { right: o.spam != null ? `<span style="font-size:12px;border-radius:99px;padding:3px 8px;background:${o.spamLit ? '#fde3a7' : '#f1efea'}">Spam (${o.spam})</span>` : '' }) +
      fill(rows.map(([from, sub, lit]) => `<div style="padding:9px 12px;border-bottom:1px solid #f0ebe1;${lit ? `background:#fbe0c2` : ''}"><div style="font-weight:700">${from}</div><div style="font-size:13px;color:#4d4639">${sub}</div></div>`).join('')),
  );
/** A simple page of text in an app (a document, a CV, a letter, an email). */
export const doc = (title, body, o = {}) => scr(bar(title, { back: true, right: o.right ?? '' }) + fill(`<div style="padding:10px 14px;font-size:13.5px">${body}</div>`) + (o.foot ?? ''));

// ------------------------------------------------------------------ plain boards (892 x 402)
/** A centred board of big lines. */
export const board = (inner, st = '') => `<div style="${F}text-align:center;padding:6px 30px;${st}">${inner}</div>`;
/** One big line of text. */
export const L = (t, size = 46, st = '') => `<div style="font:700 ${size}px/1.25 Fraunces,serif;margin:8px 0;${st}">${t}</div>`;
/** A small grey line. */
export const S = (t, size = 24, st = '') => `<div style="font:500 ${size}px/1.35 Inter,sans-serif;color:#5d5548;margin:6px 0;${st}">${t}</div>`;
/** Word chips; lit chips glow. */
export const chips = (items, lit = items.length, size = 26) =>
  `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:10px 0">${items.map((t, i) => `<span style="font:700 ${size}px Inter,sans-serif;padding:10px 18px;border-radius:14px;border:3px solid ${i < lit ? GOLD : LINE};background:${i < lit ? '#fdf0d8' : '#fff'};opacity:${i < lit ? 1 : 0.35}">${t}</span>`).join('')}</div>`;
/** A table. rows[0] is the header. lit: row indexes to highlight. */
export const table = (rows, lit = [], size = 24) =>
  `<table style="border-collapse:collapse;margin:0 auto;font:500 ${size}px Inter,sans-serif">${rows
    .map((r, i) => `<tr>${r.map((c) => (i ? `<td style="border:2px solid ${LINE};padding:7px 16px;${lit.includes(i) ? 'background:#fdf0d8;font-weight:800' : 'background:#fff'}">${c}</td>` : `<th style="border:2px solid ${LINE};padding:7px 16px;background:${GOLD};text-align:left">${c}</th>`)).join('')}</tr>`)
    .join('')}</table>`;
/** Two boxes side by side, e.g. a wrong and a right way, or before and after. */
export const pair = (a, b, o = {}) =>
  `<div style="${F}display:flex;gap:26px;justify-content:center;align-items:stretch;padding:0 20px">${[a, b]
    .map((x, i) => `<div style="flex:1;max-width:400px;background:#fff;border:4px solid ${o.colors?.[i] ?? LINE};border-radius:20px;padding:16px 18px;text-align:center"><div style="font:800 20px Inter,sans-serif;color:${o.colors?.[i] ?? AMBER};margin-bottom:8px">${o.heads?.[i] ?? ''}</div>${x}</div>`)
    .join('')}</div>`;
/** A list of things NOT to do: each with a red cross. */
export const nogo = (items, size = 30) =>
  `<div style="${F}display:flex;flex-direction:column;gap:14px;align-items:center">${items.map((t) => `<div style="display:flex;align-items:center;gap:16px;font:700 ${size}px Inter,sans-serif;background:#fff;border:3px solid #f0c9c4;border-radius:16px;padding:10px 22px;min-width:420px"><span style="width:38px;height:38px;border-radius:99px;background:${RED};color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;flex:none">✕</span>${t}</div>`).join('')}</div>`;
/** A list of good things: each with a green tick. */
export const yes = (items, size = 30) =>
  `<div style="${F}display:flex;flex-direction:column;gap:14px;align-items:center">${items.map((t) => `<div style="display:flex;align-items:center;gap:16px;font:700 ${size}px Inter,sans-serif;background:#fff;border:3px solid #c9e3d1;border-radius:16px;padding:10px 22px;min-width:420px"><span style="width:38px;height:38px;border-radius:99px;background:${GREEN};color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;flex:none">✓</span>${t}</div>`).join('')}</div>`;
/** Bars, e.g. data use: [label, 0..1, colour?] */
export const bars = (rows, o = {}) =>
  `<div style="${F}width:720px;margin:0 auto">${rows
    .map(([label, v, c]) => `<div style="display:flex;align-items:center;gap:16px;margin:16px 0"><div style="width:190px;text-align:right;font:700 25px Inter,sans-serif">${label}</div><div style="flex:1;height:44px;background:#f1ebe0;border-radius:12px;overflow:hidden"><div style="width:${Math.max(1.5, v * 100)}%;height:100%;background:${c ?? GOLD};border-radius:12px"></div></div>${o.vals ? `<div style="width:120px;font:800 24px Inter,sans-serif">${o.vals[rows.findIndex((r) => r[0] === label)] ?? ''}</div>` : ''}</div>`)
    .join('')}</div>`;
/** Big sums written out, one line at a time. */
export const sum = (lines, size = 44) => board(lines.map((l) => `<div style="font:800 ${size}px/1.35 Inter,sans-serif;margin:6px 0">${l}</div>`).join(''));

// ---- people (for English and the everyday scenes)
const SKIN = ['#8a5a34', '#6b4226', '#a0693f', '#5b3a22'];
/**
 * A simple drawn person. o: { skin 0-3, shirt, hair: 'short'|'long'|'none', glasses, beard, h (height in px), wave }
 */
export const fig = (o = {}) => {
  const h = o.h ?? 150;
  const skin = SKIN[o.skin ?? 0];
  const shirt = o.shirt ?? GOLD;
  const hair = o.hair ?? 'short';
  return `<svg viewBox="0 0 100 170" width="${(h * 100) / 170}" height="${h}" style="display:block;overflow:visible">${hair === 'long' ? `<path d="M26 40 Q26 8 50 8 Q74 8 74 40 L78 84 Q50 94 22 84 Z" fill="#2a1d12"/>` : ''}<path d="M18 168 Q18 96 50 96 Q82 96 82 168 Z" fill="${shirt}" stroke="#17140F" stroke-width="4"/>${o.wave ? `<path d="M80 112 L98 70" stroke="${skin}" stroke-width="12" stroke-linecap="round"/>` : ''}<circle cx="50" cy="46" r="27" fill="${skin}" stroke="#17140F" stroke-width="4"/>${hair === 'short' ? `<path d="M23 42 Q24 14 50 15 Q77 14 77 42 Q66 26 50 27 Q34 26 23 42 Z" fill="#2a1d12"/>` : ''}${hair === 'long' ? `<path d="M23 44 Q24 14 50 15 Q77 14 77 44 Q64 26 50 26 Q36 26 23 44 Z" fill="#2a1d12"/>` : ''}<circle cx="40" cy="47" r="3" fill="#17140F"/><circle cx="60" cy="47" r="3" fill="#17140F"/><path d="M41 59 Q50 66 59 59" stroke="#17140F" stroke-width="3.5" fill="none" stroke-linecap="round"/>${o.glasses ? `<circle cx="40" cy="47" r="8" fill="none" stroke="#17140F" stroke-width="3"/><circle cx="60" cy="47" r="8" fill="none" stroke="#17140F" stroke-width="3"/><path d="M48 47 h4" stroke="#17140F" stroke-width="3"/>` : ''}${o.beard ? `<path d="M26 54 Q30 80 50 82 Q70 80 74 54 Q66 70 50 70 Q34 70 26 54 Z" fill="#2a1d12"/>` : ''}</svg>`;
};
const say = (t, side, lit) =>
  `<div style="position:relative;background:#fff;border:3px solid ${lit ? GOLD : LINE};border-radius:20px;padding:12px 18px;font:700 27px/1.3 Inter,sans-serif;max-width:330px;text-align:left;${lit ? '' : 'opacity:.55'}">${t}<span style="position:absolute;bottom:-14px;${side === 'a' ? 'left:30px' : 'right:30px'};width:22px;height:22px;background:#fff;border-right:3px solid ${lit ? GOLD : LINE};border-bottom:3px solid ${lit ? GOLD : LINE};transform:rotate(${side === 'a' ? 45 : 45}deg)"></span></div>`;
/**
 * Two people talking. lines: [['a'|'b', text]] shown so far; the newest is lit.
 * o: { a: fig options, b: fig options, mid: html between them }
 */
export const talk = (lines, o = {}) => {
  const col = (side) =>
    `<div style="display:flex;flex-direction:column;align-items:${side === 'a' ? 'flex-start' : 'flex-end'};gap:16px;flex:1">${lines
      .map(([s, t], i) => (s === side ? say(t, s, i === lines.length - 1) : ''))
      .filter(Boolean)
      .join('')}</div>`;
  return `<div style="${F}display:flex;align-items:flex-end;gap:14px;padding:0 24px;height:390px;box-sizing:border-box"><div style="flex:none">${fig({ skin: 0, shirt: GOLD, ...(o.a ?? {}) })}</div><div style="flex:1;display:flex;gap:18px;align-self:stretch;padding-top:12px">${col('a')}${o.mid ? `<div style="align-self:center">${o.mid}</div>` : ''}${col('b')}</div><div style="flex:none">${fig({ skin: 1, shirt: '#8fbde8', hair: 'long', ...(o.b ?? {}) })}</div></div>`;
};
/** A dialogue as a scene: each line appears when it is spoken. lines: [['a'|'b', text, /word/]] */
export const dialog = (lines, o = {}) => ({ k: 'view', dev: 'plain', steps: lines.map((l, i) => ({ on: l[2], html: talk(lines.slice(0, i + 1), o) })) });

/** An analogue clock, hours and minutes. */
export const clock = (h, m, size = 230, label = '') => {
  const ha = ((h % 12) + m / 60) * 30;
  const ma = m * 6;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    return `<path d="M${100 + 78 * Math.sin(a)} ${100 - 78 * Math.cos(a)} L${100 + 88 * Math.sin(a)} ${100 - 88 * Math.cos(a)}" stroke="#17140F" stroke-width="${i % 3 ? 3 : 6}" stroke-linecap="round"/>`;
  }).join('');
  return `<div style="display:inline-block;text-align:center"><svg viewBox="0 0 200 200" width="${size}" height="${size}"><circle cx="100" cy="100" r="94" fill="#fff" stroke="#17140F" stroke-width="7"/>${ticks}<path d="M100 100 L${100 + 48 * Math.sin((ha * Math.PI) / 180)} ${100 - 48 * Math.cos((ha * Math.PI) / 180)}" stroke="#17140F" stroke-width="10" stroke-linecap="round"/><path d="M100 100 L${100 + 74 * Math.sin((ma * Math.PI) / 180)} ${100 - 74 * Math.cos((ma * Math.PI) / 180)}" stroke="${AMBER}" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="100" r="8" fill="#17140F"/></svg>${label ? `<div style="font:700 30px Fraunces,serif;margin-top:6px">${label}</div>` : ''}</div>`;
};
