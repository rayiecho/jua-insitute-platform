// Phones, money and safety online: what each video scene draws, keyed "<lesson id>.<scene number>".
import { board, L, S, g, hl, no, ok, chips, table, pair, nogo, yes, bars, sum, tag, warn, scr, bar, statusBar, home, shade, list, sms, wa, voiceNote, money, menu, field, btns, pinPad, call, store, doc, inbox, GOLD, AMBER, GREEN, RED, MM } from './lifekit.mjs';
import { ph, pl, cards, cmp, flow } from './life-common.mjs';

const MENU = ['Send money', 'Withdraw cash', 'Buy airtime', 'Pay bill', 'My account'];
const OFFICIAL = 'MPESA';
const sentSms = (lit = '') => {
  const p = (k, t) => (lit === k ? hl(t) : t);
  return sms(OFFICIAL, [`${p('code', 'QK7H2XR4PL')} Confirmed. ${p('amount', 'KSh500.00')} sent to ${p('name', 'ACHIENG OTIENO')} 0712345678 on 7/12/26 at 10:15 AM. ${p('balance', 'New M-PESA balance is KSh1,240.00')}.`]);
};
const sideButtons = (lit) =>
  board(`<svg viewBox="0 0 300 330" width="300" height="330"><rect x="90" y="10" width="130" height="300" rx="22" fill="#17140F"/><rect x="100" y="34" width="110" height="250" rx="10" fill="#f6e3bd"/><rect x="220" y="70" width="12" height="44" rx="4" fill="${lit === 'power' ? GOLD : '#5a5346'}" stroke="${lit === 'power' ? AMBER : 'none'}" stroke-width="4"/><rect x="220" y="130" width="12" height="70" rx="4" fill="${lit === 'volume' ? GOLD : '#5a5346'}" stroke="${lit === 'volume' ? AMBER : 'none'}" stroke-width="4"/>${lit === 'power' ? '<text x="244" y="98" font-family="Inter" font-weight="800" font-size="20" fill="#17140F">Power</text>' : ''}${lit === 'volume' ? '<text x="244" y="172" font-family="Inter" font-weight="800" font-size="20" fill="#17140F">Volume</text>' : ''}</svg>`);
const photo = (zoom = 1) => scr(bar('Photos', { back: true }) + `<div style="flex:1;background:#17140F;display:flex;align-items:center;justify-content:center;overflow:hidden"><svg viewBox="0 0 100 80" width="${200 * zoom}"><rect width="100" height="80" fill="#8fbde8"/><path d="M0 60 L30 36 L50 52 L70 30 L100 56 V80 H0Z" fill="#3f8f5a"/><circle cx="78" cy="18" r="9" fill="#E8A93C"/></svg></div>`);
const storage = (lit) =>
  list('Storage', [['Videos', '9.8 GB', lit === 'videos'], ['WhatsApp media', '5.0 GB'], ['Apps', '4.1 GB'], ['Photos', '3.2 GB'], ['Free', '0.4 GB']], {
    top: `<div style="padding:10px 12px"><div style="display:flex;height:18px;border-radius:6px;overflow:hidden">${[[9.8, AMBER], [5, GOLD], [4.1, '#8fbde8'], [3.2, '#6bab7e'], [0.4, '#eee']].map(([v, c]) => `<span style="flex:${v};background:${c}"></span>`).join('')}</div><div style="font-size:12px;margin-top:4px;color:#5d5548">22.1 GB of 22.5 GB used</div></div>`,
  });
const quick = (bt, loc, lit) => shade([['Wi-Fi', true], ['Bluetooth', bt, lit === 'bt'], ['Location', loc, lit === 'loc'], ['Torch', false], ['Data saver', false], ['Flight mode', false]], ['Missed call: Mum', 'Achieng: See you at the market']);
const REAL = ['Calculator', 'Google LLC', '1B+', '4.4 ★', 'real'];
const FAKE = ['Calculator Pro Cash', 'Win Cash 2026', '500+', '2.1 ★', 'fake'];
const record = (n, o = {}) => {
  const rows = [
    ['1 Dec', 'From John', '1,200', '', '2,700'],
    ['2 Dec', 'Rose shop', '', '400', '2,300'],
    ['3 Dec', 'From Mama', '800', '', '3,100'],
    ['4 Dec', 'Airtime', '', '100', '3,000'],
    ['5 Dec', 'To Peter', '', '400', '2,600'],
  ].slice(0, n);
  const all = [['Date', 'What', 'In', 'Out', 'Balance'], ...rows, ...(o.totals ? [['', 'Totals', hl('2,000'), hl('900'), '']] : [])];
  return board(table(all, [], 22));
};
const ministatement = money('Mini statement', ['1 Dec  Received from JOHN  +1,200', '2 Dec  Paid ROSE SHOP  −400', '3 Dec  Received from MAMA  +800', '4 Dec  Airtime  −100', '5 Dec  Sent to PETER  −400'].map((t) => `<div style="padding:7px 4px;border-bottom:1px solid #eee;font-size:13px">${t}</div>`).join(''));
const notebook = (lines, foot = '') => board(`<div style="display:inline-block;text-align:left;background:#fffdf6;border:3px solid #eadcc3;border-radius:14px;padding:14px 30px;background-image:repeating-linear-gradient(#fffdf6 0 43px,#eadcc3 43px 45px);font:600 28px/45px Inter,sans-serif;min-width:420px">${lines.join('<br>')}</div>${foot}`);
const shelf = (left) => board(`<div style="display:inline-flex;gap:8px;padding:14px 20px;border-bottom:10px solid #8a5a34;min-height:70px;min-width:520px;justify-content:center">${Array.from({ length: 10 }, (_, i) => `<svg viewBox="0 0 40 30" width="44" style="opacity:${i < left ? 1 : 0.12}"><path d="M3 26 Q0 6 20 5 Q40 6 37 26Z" fill="${AMBER}" stroke="#17140F" stroke-width="2"/></svg>`).join('')}</div>`);

export const PMS = {
  // ---------------------------------------------------------------- w01 l01 getting to know your phone
  'pms-w01-l01.2': ph(home()),
  'pms-w01-l01.3': pl(sideButtons(''), [/power/i, sideButtons('power')], [/volume/i, sideButtons('volume')]),
  'pms-w01-l01.4': ph(home({ tap: 'Camera' }), [/hold/i, home({ menu: 'Camera' })]),
  'pms-w01-l01.5': ph(home({ page: 1, swipe: '← swipe →' }), home({ page: 2 }), [/pinch/i, photo(1)], photo(1.8)),
  'pms-w01-l01.6': ph(quick(false, true), [/torch/i, shade([['Wi-Fi', true], ['Bluetooth', false], ['Location', true], ['Torch', true, true], ['Data saver', false], ['Flight mode', false]], ['Missed call: Mum', 'Achieng: See you at the market'])]),
  'pms-w01-l01.7': ph(photo(1), [/home/i, home({ swipe: '↑ swipe up from the bottom' })]),
  // ---------------------------------------------------------------- w01 l02 settings, storage, battery
  'pms-w01-l02.2': ph(home({ tap: 'Settings' }), [/controls/i, list('Settings', [['Network'], ['Storage'], ['Battery'], ['Security'], ['Apps'], ['Privacy']], { back: false })]),
  'pms-w01-l02.3': ph(storage(''), [/videos/i, storage('videos')]),
  'pms-w01-l02.4': ph(list('Videos', [['Wedding 2021.mp4', '☑ 1.2 GB', true], ['Funny clip.mp4', '☑ 400 MB', true], ['Old match.mp4', '☑ 2.1 GB', true], ['Graduation.mp4', '☐ 900 MB']], { top: tag('Delete 3 videos') }), [/uninstall/i, home({ menu: 'Old Game', menuLit: 'Uninstall' })]),
  'pms-w01-l02.5': ph(list('Battery', [['Battery saver', false, true], ['Brightness', '████████ high']]), [/brightness/i, list('Battery', [['Battery saver', true], ['Brightness', '██ low', true]])]),
  'pms-w01-l02.6': ph(quick(true, true), [/bluetooth/i, quick(false, true, 'bt')], [/location/i, quick(false, false, 'loc')]),
  'pms-w01-l02.7': ph(shade([['Wi-Fi', true, true], ['Bluetooth', false], ['Location', false]], ['<b>Update available</b><br>Security update · 450 MB<div style="margin-top:6px"><span style="background:#E8A93C;border-radius:8px;padding:4px 12px;font-weight:800">Install</span></div>'])),
  // ---------------------------------------------------------------- w01 l03 installing safe apps
  'pms-w01-l03.2': cmp(['Links from strangers', sms('0733 XXX 912', ['Get FREE money! Download our app: bit.ly/cash-app'])], ['The Play Store only', home({ lit: 'Play Store' })], 'phone'),
  'pms-w01-l03.3': ph(store('calculator', []), [/search/i, store('calculator', [REAL, FAKE])]),
  'pms-w01-l03.4': ph(store('calculator', [REAL, FAKE], { hl: 'maker' })),
  'pms-w01-l03.5': ph(store('calculator', [REAL, FAKE], { hl: 'dl' })),
  'pms-w01-l03.6': ph(list('Calculator Pro Cash wants', [['Contacts', '⚠', true], ['SMS messages', '⚠', true], ['Location', '⚠', true]], { top: warn('A calculator doesn’t need these') })),
  'pms-w01-l03.7': ph(store('calculator', [REAL], { after: `<div style="margin:10px 12px"><span style="display:block;text-align:center;background:#1a73e8;color:#fff;border-radius:99px;padding:9px;font-weight:800;box-shadow:0 0 0 4px ${GOLD}">Install</span></div>` }), [/never/i, store('calculator', [REAL], { after: `<div style="margin:10px 12px"><div style="height:10px;background:#eee;border-radius:9px"><div style="width:70%;height:100%;background:#1a73e8;border-radius:9px"></div></div><div style="font-size:12px;margin-top:4px">Installing…</div></div>` })]),
  // ---------------------------------------------------------------- w02 l04 WhatsApp well
  'pms-w02-l04.2': ph(wa('Mum', [['them', 'Are you coming on Sunday?']], { hl: 'mic' }), [/go/i, wa('Mum', [['them', 'Are you coming on Sunday?'], ['me', voiceNote('0:07')]])]),
  'pms-w02-l04.3': ph(list('New group', [['Achieng', '☐'], ['Chama Treasurer', '☑', true], ['Otieno', '☑'], ['Wanjiru', '☑']]), [/name/i, list('New group', [['Group name', 'Chama 2027', true], ['Members', '3']])]),
  'pms-w02-l04.4': ph(list('Mute notifications', [['8 hours', '◉', true], ['1 week', '○'], ['Always', '○']], { top: tag('Chama 2027') })),
  'pms-w02-l04.5': ph(scr(bar('My status', { bg: '#17140F', fg: '#fff', back: true }) + `<div style="flex:1;background:#2a2620;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff"><svg viewBox="0 0 120 80" width="200">${[[30, 45], [60, 40], [90, 47], [45, 60], [75, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#d93025"/><path d="M${x - 4} ${y - 17} l4 -5 l4 5" stroke="#3f8f5a" stroke-width="4" fill="none"/>`).join('')}</svg><div style="font-weight:800;font-size:18px;margin-top:10px">Fresh tomatoes today!</div><div style="font-size:12px;opacity:.7;margin-top:6px">Disappears in 24 hours</div></div>`, '#17140F', false)),
  'pms-w02-l04.6': ph(list('Privacy', [['Last seen', 'Everyone'], ['Profile photo', 'Everyone'], ['Groups', 'Everyone', true]]), [/contacts/i, list('Groups: who can add me', [['Everyone', '○'], ['My contacts', '◉', true], ['Nobody', '○']])]),
  'pms-w02-l04.7': ph(wa('Family group', [['them', '<i style="color:#8d8576">Forwarded many times</i><br>Drinking hot water cures malaria! Share with everyone!!']]), [/sure/i, wa('Family group', [['them', '<i style="color:#8d8576">Forwarded many times</i><br>Drinking hot water cures malaria! Share with everyone!!'], ['me', warn('Not sure it’s true? Don’t forward.')]])]),
  // ---------------------------------------------------------------- w02 l05 photos and documents
  'pms-w02-l05.2': ph(scr(`<div style="flex:1;background:#17140F;display:flex;align-items:center;justify-content:center"><div style="width:180px;height:230px;background:#fff;filter:blur(5px)"></div></div>`, '#17140F', false), [/focus/i, scr(`<div style="flex:1;background:#17140F;display:flex;align-items:center;justify-content:center;position:relative"><div style="width:180px;height:230px;background:#fff;padding:16px;box-sizing:border-box;font:700 13px Fraunces,serif;color:#17140F">CERTIFICATE<div style="font:400 10px Inter;margin-top:8px">This is to certify that…</div></div><span style="position:absolute;width:70px;height:70px;border:3px solid ${GOLD};border-radius:6px"></span></div>`, '#17140F', false)]),
  'pms-w02-l05.3': ph(list('Drive', [['+ New', '', true], ['Scan', '▣'], ['Upload'], ['Folder']], { back: false }), [/paper/i, doc('Scan', `<div style="background:#fff;border:2px solid #17140F;padding:14px;height:220px;font:700 13px Fraunces,serif">CERTIFICATE<div style="font:400 10px Inter;margin-top:8px">This is to certify that Achieng Otieno…</div></div>`, { right: '<span style="background:#E8A93C;border-radius:8px;padding:3px 10px;font-size:13px">Save</span>' })]),
  'pms-w02-l05.4': ph(list('Share', [['WhatsApp', '›', true], ['Gmail'], ['Drive'], ['Bluetooth']], { top: tag('certificate.pdf') })),
  'pms-w02-l05.5': ph(wa('Hub coordinator', [], { hl: 'clip' }), [/document/i, wa('Hub coordinator', [['me', '<b>certificate.pdf</b><br><span style="font-size:12px;color:#5d5548">1 page · PDF</span>']])]),
  'pms-w02-l05.6': pl(board(`<div style="display:inline-flex;align-items:center;gap:24px;background:#fff;border:4px solid #eadcc3;border-radius:22px;padding:22px 34px"><svg viewBox="0 0 120 80" width="200"><rect x="2" y="2" width="116" height="76" rx="10" fill="#fdf0d8" stroke="#17140F" stroke-width="4"/><circle cx="32" cy="36" r="13" fill="#8a5a34"/><path d="M60 26 h44 M60 40 h44 M60 54 h30" stroke="#b9ad98" stroke-width="6" stroke-linecap="round"/></svg><svg viewBox="0 0 24 24" width="70"><path d="M6 11 h12 v10 h-12 Z M8 11 v-3 a4 4 0 0 1 8 0 v3" fill="#E8A93C" stroke="#17140F" stroke-width="2"/></svg></div>` + S('Only to people you trust, for a clear reason', 28))),
  'pms-w02-l05.7': cmp(['A dark room', board(`<div style="height:220px;background:#6d665b;border-radius:8px;filter:blur(1px)"></div>`)], ['Near a window', board(`<div style="height:220px;background:#fff;border:2px solid #eadcc3;border-radius:8px;padding:12px;font:700 16px Fraunces,serif;text-align:left">CERTIFICATE<div style="font:400 12px Inter;margin-top:8px">This is to certify that…</div></div>`)]),
  // ---------------------------------------------------------------- w02 l06 saving data
  'pms-w02-l06.2': pl(board(S('Data used', 26) + bars([['Video', 0.95, AMBER], ['WhatsApp', 0.3], ['Text', 0.02, GREEN]]))),
  'pms-w02-l06.3': ph(list('Data usage', [['Video app', '820 MB'], ['WhatsApp', '210 MB'], ['Browser', '95 MB'], ['Messages', '2 MB']]), [/820/i, list('Data usage', [['Video app', '820 MB', true], ['WhatsApp', '210 MB'], ['Browser', '95 MB'], ['Messages', '2 MB']])]),
  'pms-w02-l06.4': ph(list('Data saver', [['Use Data saver', false, true]]), [/stops/i, list('Data saver', [['Use Data saver', true, true]])]),
  'pms-w02-l06.5': ph(list('Storage and data', [['Photos on mobile data', true], ['Audio on mobile data', true], ['Videos on mobile data', true, true]]), [/choose/i, list('Storage and data', [['Photos on mobile data', true], ['Audio on mobile data', true], ['Videos on mobile data', false, true]])]),
  'pms-w02-l06.6': ph(list('Auto-update apps', [['Over any network', '○'], ['Over Wi-Fi only', '◉', true], ['Don’t auto-update', '○']])),
  'pms-w02-l06.7': ph(list('Quality', [['Auto', '○'], ['720p HD', '◉'], ['480p', '○'], ['360p', '○']], { top: `<div style="height:110px;background:#17140F"></div>` }), [/360p/i, list('Quality', [['Auto', '○'], ['720p HD', '○'], ['480p', '○'], ['360p', '◉', true]], { top: `<div style="height:110px;background:#17140F"></div>` })]),
  // ---------------------------------------------------------------- w03 l07 send, receive and pay
  'pms-w03-l07.2': cards([['coin', 'Send', /send/i], ['phone', 'Receive', /receive/i], ['shop', 'Pay', /pay/i]]),
  'pms-w03-l07.3': ph(menu(MENU), [/send/i, menu(MENU, 0)], [/phone/i, money('Send money', field('Enter phone number', '0712 345 678', { lit: true }))], [/amount/i, money('Send money', field('Enter amount', '500', { lit: true }))]),
  'pms-w03-l07.4': ph(money('Confirm', `<div style="font-size:16px">Send KSh 500 to<div style="margin:6px 0">${hl('<b>ACHIENG OTIENO</b>')}</div>0712 345 678?</div>` + btns('Cancel', 'OK'))),
  'pms-w03-l07.5': ph(money('Send money', pinPad(2, true)), money('Send money', pinPad(4, true))),
  'pms-w03-l07.6': ph(sentSms(), [/code/i, sentSms('code')], [/amount/i, sentSms('amount')], [/name/i, sentSms('name')], [/balance/i, sentSms('balance')]),
  'pms-w03-l07.7': pl(board(table([['Amount sent', 'Cost'], ['Small amount', 'Low cost'], ['Bigger amount', 'Higher cost']], [], 28) + S('Check your provider’s price list before you send', 26))),
  // ---------------------------------------------------------------- w03 l08 agents
  'pms-w03-l08.2': flow([['coin', 'Cash'], ['phone', 'Mobile money']], ['deposit'], { both: true }),
  'pms-w03-l08.3': ph(sms(OFFICIAL, ['RL2B7Q Confirmed. You have received KSh1,000.00 from AGENT 123456 MAMA PENDO SHOP. New M-PESA balance is KSh2,240.00.']), [/official/i, sms(OFFICIAL, ['RL2B7Q Confirmed. You have received KSh1,000.00 from AGENT 123456 MAMA PENDO SHOP. New M-PESA balance is KSh2,240.00.'], { hlFrom: true })]),
  'pms-w03-l08.4': ph(menu(MENU, 1), [/agent/i, money('Withdraw cash', field('Enter agent number', '123456', { lit: true }))], [/pin/i, money('Withdraw cash', pinPad(4, true))]),
  'pms-w03-l08.5': pl(board(`<div style="display:flex;gap:10px;justify-content:center">${Array.from({ length: 5 }, () => `<div style="width:120px;height:62px;border-radius:8px;background:#b8d9c2;border:3px solid #3f8f5a;font:800 24px Inter,sans-serif;display:flex;align-items:center;justify-content:center">200</div>`).join('')}</div>` + L('5 × 200 = 1,000 ✓', 44))),
  'pms-w03-l08.6': cmp(['A normal number', sms('0712 XXX 455', ['Confirmed. You have received KSh2,500.00 from JOHN…'], { hlFrom: true })], ['The official name', sms(OFFICIAL, ['Confirmed. You have received KSh1,000.00 from AGENT…'], { hlFrom: true })], 'phone'),
  'pms-w03-l08.7': ph(menu(MENU, 4), [/balance/i, money('My account', `<div style="font-size:16px">Your balance is</div><div style="font:800 30px Inter,sans-serif;margin:6px 0">${hl('KSh 1,240.00')}</div>${tag('Unchanged: the message was fake')}`)]),
  // ---------------------------------------------------------------- w03 l09 money records
  'pms-w03-l09.2': ph(menu(MENU, 4), [/mini/i, ministatement]),
  'pms-w03-l09.3': pl(record(0)),
  'pms-w03-l09.4': pl(record(1), record(3), [/paid/i, record(5)]),
  'pms-w03-l09.5': pl(record(5, { totals: true })),
  'pms-w03-l09.6': pl(sum(['1,500']), [/plus/i, sum(['1,500 + 2,000'])], [/minus/i, sum(['1,500 + 2,000 − 900'])], [/closing/i, sum(['1,500 + 2,000 − 900', `= ${hl('2,600')}`])]),
  'pms-w03-l09.7': cards([['shop', 'Business money', /business/i], ['house', 'Personal money', /personal/i]]),
  // ---------------------------------------------------------------- w04 l10 getting paid
  'pms-w04-l10.2': cards([['shop', 'Till (Kenya)', /till/i], ['page', 'Paybill (Kenya)', /paybill/i], ['phone', 'MoMo Pay (Rwanda)', /momo/i]]),
  'pms-w04-l10.3': cmp(['Change problems', board(L('Change? I have none…', 28))], ['Every payment recorded', board(table([['Time', 'From', 'KSh'], ['9:10', 'Jane W.', '450'], ['9:42', 'Peter O.', '120'], ['10:05', 'Mary A.', '300']], [], 18))]),
  'pms-w04-l10.4': cards([['id', 'Your ID', /id/i], ['shop', 'Business details', /details/i], ['phone', 'Provider shop or app', /apply/i]]),
  'pms-w04-l10.5': cmp(['A screenshot is not proof', sms(OFFICIAL, ['Confirmed. KSh450.00 paid to MAMA GRACE SHOP.'])], ['Check YOUR phone', sms(OFFICIAL, ['No new message yet'])], 'phone'),
  'pms-w04-l10.6': ph(sms(OFFICIAL, ['RL5K9T Confirmed. You have received KSh450.00 from JANE W. New balance KSh3,890.00.']), [/hand/i, sms(OFFICIAL, ['RL5K9T Confirmed. You have received KSh450.00 from JANE W. New balance KSh3,890.00.'], { note: tag('Real payment: hand over the goods', '#d9eedf', GREEN) })]),
  'pms-w04-l10.7': cards([['house', 'Personal number', /personal/i], ['shop', 'Business number', /business/i]]),
  // ---------------------------------------------------------------- w04 l11 closing the day
  'pms-w04-l11.2': cards([['page', 'What you sold', /sold/i], ['coin', 'Cash in the box', /cash/i], ['phone', 'Mobile money', /mobile/i]]),
  'pms-w04-l11.3': pl(notebook(['Bread 600']), [/sugar/i, notebook(['Bread 600', 'Sugar 540'])], [/soap/i, notebook(['Bread 600', 'Sugar 540', 'Soap 280'])], [/total/i, notebook(['Bread 600', 'Sugar 540', 'Soap 280', `<b>Total ${hl('1,420')}</b>`])]),
  'pms-w04-l11.4': pl(sum(['Cash in the box: 720']), [/messages/i, sum(['Cash in the box: 720', 'Mobile money: 300 + 400 = 700'], 40)]),
  'pms-w04-l11.5': pl(sum(['720 + 700 = 1,420']), [/matches/i, sum(['720 + 700 = 1,420', ok('= sales 1,420 ✓')])]),
  'pms-w04-l11.6': pl(sum(['Sales: 1,420', 'Money: 1,220', `<span style="color:${AMBER}">Short by 200 ?</span>`])),
  'pms-w04-l11.7': pl(shelf(10), [/sold/i, shelf(0)]),
  // ---------------------------------------------------------------- w04 l12 saving and chama
  'pms-w04-l12.2': pl(board(L('School fees, January: 4,000', 36) + bars([['Week 1', 0.05]])), [/goal/i, board(L('School fees, January: 4,000', 36) + bars([['Week 1', 0.05], ['Week 8', 0.4], ['Week 16', 0.8], ['Week 20', 1, GREEN]]))]),
  'pms-w04-l12.3': pl(board(chips(['Achieng', 'Otieno', 'Wanjiru', 'Mary', 'Peter'], 5, 24) + L('↓', 40) + `<div style="display:inline-block;background:#fff;border:4px solid ${GOLD};border-radius:18px;padding:12px 30px;font:800 30px Inter,sans-serif">Chama 2027 group number</div>`)),
  'pms-w04-l12.4': ph(wa('Chama 2027', [['me', `<b>December payments</b><br>Achieng 500 ✓<br>Otieno 500 ✓<br>Wanjiru 300 (owes 200)<br>Mary 500 ✓<br>Peter 0 (owes 500)<br><b>Total: 1,800</b>`]], { sub: '5 members' })),
  'pms-w04-l12.5': cards([['people', 'Two people check', /two/i], ['page', 'The records', /records/i], ['lock', 'Protects everyone', /protects/i]]),
  'pms-w04-l12.6': pl(sum(['Borrow 1,000']), [/repay/i, sum(['Borrow 1,000', `Repay 1,100`, `<span style="color:${AMBER}">Cost: 100</span>`])]),
  'pms-w04-l12.7': cmp(['A loan to repay a loan', board(L('Loan → loan → loan', 30))], ['A loan for stock that earns', board(L('Stock for the shop', 30))]),
  // ---------------------------------------------------------------- w05 l13 mobile money scams
  'pms-w05-l13.2': ph(sms('0712 XXX 455', ['Confirmed. You have received KSh2,500 from JOHN. Please send it back, it was a mistake!'], { hlFrom: true }), [/balance/i, money('My account', `<div style="font-size:16px">Your balance is</div><div style="font:800 30px Inter,sans-serif;margin:6px 0">KSh 1,240.00</div>${warn('Nothing arrived')}`)]),
  'pms-w05-l13.3': ph(call('+254 7XX XXX 901', '“Customer care”', 'Please give me your PIN so I can fix your account.'), [/never/i, call('+254 7XX XXX 901', '“Customer care”', 'Please give me your PIN so I can fix your account.', { cross: true, hang: true, warn: 'Real staff never ask. Hang up.' })]),
  'pms-w05-l13.4': ph(sms('0798 XXX 120', ['CONGRATULATIONS! You won a TV! Pay KSh 500 delivery fee to claim.']), [/never/i, sms('0798 XXX 120', [`${no('CONGRATULATIONS! You won a TV! Pay KSh 500 delivery fee to claim.')}`], { note: warn('Real prizes never ask you to pay') })]),
  'pms-w05-l13.5': ph(scr(statusBar('No service') + `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div style="font:800 26px Inter,sans-serif">No service</div><div style="color:#5d5548">for 3 hours…</div>${warn('Others have network? Call your network now.')}</div>`, '#fff', false)),
  'pms-w05-l13.6': ph(call('+254 7XX XXX 334', 'Unknown number', 'Type *334*0000*1# to fix your account.', { cross: true, warn: 'Don’t type codes for a caller' })),
  'pms-w05-l13.7': pl(board(`<svg viewBox="0 0 24 24" width="140"><path d="M6 11 h12 v10 h-12 Z M8 11 v-3 a4 4 0 0 1 8 0 v3" fill="#E8A93C" stroke="#17140F" stroke-width="1.6"/></svg>` + L('Never share your PIN or codes.', 40) + S('With anyone. Ever.', 30))),
  // ---------------------------------------------------------------- w05 l14 fake offers
  'pms-w05-l14.2': pl(board(`<div style="display:inline-block;background:#fff;border:4px solid #eadcc3;border-radius:20px;padding:18px 30px;text-align:left"><div style="font:800 34px Inter,sans-serif">JOBS ABROAD!</div><div style="font:600 24px Inter,sans-serif">Salary: 150,000 a month</div><div style="font:800 26px Inter,sans-serif;color:${RED};margin-top:8px">${no('Registration fee: KSh 5,000')}</div></div>` + S('Real employers don’t charge you', 26))),
  'pms-w05-l14.3': ph(sms('0745 XXX 008', ['You have WON a new smartphone! Pay KSh 800 for delivery today.'], { note: warn('Didn’t enter? Didn’t win.') })),
  'pms-w05-l14.4': ph(list('QuickCash Loan wants', [['Your contacts', '⚠', true], ['Your photos', '⚠', true], ['Your SMS', '⚠', true]], { top: warn('It may shame you to your contacts') })),
  'pms-w05-l14.5': ph(wa('Investment Club', [['them', 'Double your money in 7 days, GUARANTEED! Send 2,000 now, get 4,000 next week!']]), [/collapse/i, wa('Investment Club', [['them', no('Double your money in 7 days, GUARANTEED! Send 2,000 now, get 4,000 next week!')], ['me', warn('A trap: it pays old members with new members’ money')]])]),
  'pms-w05-l14.6': ph(wa('Facilitator Grace', [['me', 'Is this job real? They want 5,000 first.'], ['them', 'No! Real employers don’t charge you. Don’t pay.']])),
  'pms-w05-l14.7': ph(inbox([['Kisumu Hardware Ltd', 'Invitation to an interview: Monday 10:00', true]]), [/interview/i, doc('Invitation', `Dear Otieno,<br><br>Thank you for applying. Please come for an interview on Monday at 10:00 at our Kisumu office.<br><br>${ok('<b>There is no fee.</b>')}<br><br>Kisumu Hardware Ltd`)]),
  // ---------------------------------------------------------------- w05 l15 if you're scammed
  'pms-w05-l15.2': cards([['clock', 'Act fast', /fast/i], ['phone', 'Report', /report/i], ['lock', 'Stop the money', /stop/i]]),
  'pms-w05-l15.3': ph(call('100', 'Customer care · calling…'), [/kenya/i, call('100', 'Customer care · calling…', 'Kenya, Safaricom: 100<br>Rwanda, MTN: 100')]),
  'pms-w05-l15.4': ph(sms(OFFICIAL, ['QK8L1M Confirmed. KSh1,500.00 sent to WRONG NUMBER 0711XXX222…']), [/forward/i, scr(bar('Forward to', { back: true }) + `<div style="flex:1;padding:12px">${field('To', '456', { lit: true })}<div style="margin-top:10px;background:#f1efea;border-radius:12px;padding:8px;font-size:13px">QK8L1M Confirmed. KSh1,500.00 sent to WRONG NUMBER…</div>${tag('Ask for a reversal quickly')}</div>`)]),
  'pms-w05-l15.5': ph(menu(['Change PIN', 'Language', 'Mini statement', 'Balance'], 0), [/change/i, money('Change PIN', pinPad(4, false))]),
  'pms-w05-l15.6': ph(sms('0712 XXX 455', ['Please send it back, it was a mistake!'], { note: tag('Screenshot saved ✓', '#d9eedf', GREEN) }), [/report/i, list('Report it', [['Your provider', '100'], ['Police', 'nearest station'], ['Rwanda: RIB', '166', true]])]),
  'pms-w05-l15.7': ph(wa('Family group', [['me', 'Warning: a caller pretending to be customer care asked for my PIN. Never share yours!'], ['them', 'Thank you for telling us!']])),
  // ---------------------------------------------------------------- w06 l16 PINs and passwords
  'pms-w06-l16.2': cards([['key', 'Your PIN', /pin/i], ['key', 'Your passwords', /passwords/i], ['coin', 'Your money', /money/i]]),
  'pms-w06-l16.3': pl(board(nogo(['1234', '0000', 'Your birthday: 1998', 'Digits from your phone or ID'], 30))),
  'pms-w06-l16.4': pl(board(L('MyGoat', 60) + bars([['Strength', 0.2, RED]])), [/mangoes/i, board(L('MyGoatEats3Mangoes!', 60) + bars([['Strength', 0.95, GREEN]]))]),
  'pms-w06-l16.5': ph(list('Settings', [['Network'], ['Security', '›', true], ['Battery']], { back: false }), [/screen/i, list('Screen lock', [['None', '○'], ['Pattern', '○'], ['PIN', '◉', true], ['Fingerprint', '○']])]),
  'pms-w06-l16.6': cards([['lock', 'Phone lock PIN', /phone/i], ['lock', 'Money PIN', /money/i]]),
  'pms-w06-l16.7': ph(money('Send money', pinPad(3, true)), [/change/i, menu(['Change PIN', 'Language', 'Mini statement', 'Balance'], 0)]),
  // ---------------------------------------------------------------- w06 l17 two-step verification
  'pms-w06-l17.2': flow([['key', 'Password'], ['phone', 'Code or PIN'], ['check', 'Account opens']], ['', '']),
  'pms-w06-l17.3': ph(list('Settings', [['Account', '›', true], ['Privacy'], ['Chats']]), [/two-step/i, list('Account', [['Security'], ['Two-step verification', '›', true], ['Change number']])], [/turn/i, scr(bar('Two-step verification', { back: true }) + `<div style="flex:1;padding:16px;text-align:center"><div style="font-size:14px;margin:20px 0">Add extra security with a PIN.</div><span style="display:inline-block;background:#00a884;color:#fff;border-radius:99px;padding:9px 26px;font-weight:800;box-shadow:0 0 0 4px ${GOLD}">Turn on</span></div>`)]),
  'pms-w06-l17.4': ph(money('Create a 6-digit PIN', pinPad(6, false, 6)).replace(MM, '#00a884'), [/email/i, scr(bar('Recovery email', { back: true }) + `<div style="flex:1;padding:14px">${field('Email', 'achieng.otieno@gmail.com', { lit: true })}</div>`)]),
  'pms-w06-l17.5': ph(list('Google Account · Security', [['Password', 'Last changed March'], ['2-Step Verification', 'Off › Get started', true]])),
  'pms-w06-l17.6': ph(sms('WhatsApp', [`Your WhatsApp code: ${hl('482-913')}. Don’t share this code.`]), [/asks/i, wa('“Friend”', [['them', 'I sent you a code by mistake, please send it to me!'], ['me', warn('A trick: never share login codes')]])]),
  'pms-w06-l17.7': ph(list('Recovery', [['Recovery email', 'achieng.otieno@gmail.com ✓', true], ['Recovery phone', '+254 7XX XXX 678 ✓']])),
  // ---------------------------------------------------------------- w06 l18 privacy
  'pms-w06-l18.2': cards([['id', 'ID number', /id/i], ['key', 'PIN', /pin/i], ['lock', 'Passwords', /passwords/i], ['chat', 'Codes', /codes/i]]),
  'pms-w06-l18.3': cmp(['While you’re away', wa('My status', [['me', 'We’re in Mombasa for 2 weeks! House empty lol']])], ['After you return', wa('My status', [['me', 'Back home: photos from our trip!']])], 'phone'),
  'pms-w06-l18.4': pl(board(yes(['Ask before posting other people', 'Hide children’s names and schools'], 30))),
  'pms-w06-l18.5': ph(list('Privacy', [['Last seen', 'Everyone', true], ['Profile photo', 'Everyone', true]]), [/contacts/i, list('Privacy', [['Last seen', 'My contacts ✓', true], ['Profile photo', 'My contacts ✓', true]])]),
  'pms-w06-l18.6': ph(list('Wi-Fi', [['Free_Cafe_WiFi', 'Open, no password', true], ['Hub_WiFi', '🔒'.replace('🔒', 'Password')]], { top: warn('Public Wi-Fi: don’t open money or bank apps') })),
  'pms-w06-l18.7': cards([['people', 'Ask first', /respect/i], ['check', 'They agree', /privacy/i], ['camera', 'Then take the photo', /want/i]]),
  // ---------------------------------------------------------------- w07 l19 wrap-up
  'pms-w07-l19.2': cards([['phone', 'Phone', /phone/i], ['chat', 'WhatsApp', /whatsapp/i], ['coin', 'Money', /money/i], ['shop', 'Business', /business/i], ['warn', 'Scams', /scammers/i], ['lock', 'Security', /lock/i]]),
  'pms-w07-l19.3': pl(board(['Make the phone safe', 'Send money carefully', 'Keep a record', 'Spot scams'].map((t, i) => `<div style="display:flex;align-items:center;gap:16px;margin:12px auto;max-width:560px;font:700 28px Inter,sans-serif;text-align:left"><span style="width:46px;height:46px;border-radius:99px;background:${GOLD};display:flex;align-items:center;justify-content:center;flex:none">${i + 1}</span>${t}</div>`).join(''))),
  'pms-w07-l19.5': ph(wa('Mum', [['me', 'Mum, look: real money messages come from MPESA, not from a normal number.'], ['them', 'Thank you! I will check every time.']])),
};
