// English Level 1: what each video scene draws, keyed "<lesson id>.<scene number>".
import { board, L, S, g, hl, no, ok, chips, table, pair, nogo, yes, bars, sum, tag, talk, dialog, fig, clock, scr, bar, doc, wa, call, GOLD, AMBER, GREEN, RED } from './lifekit.mjs';
import { ph, pl, cards, cmp } from './life-common.mjs';

const big = (lines, size = 52) => board(lines.map((t) => L(t, size)).join(''));
const word = (t) => hl(t);
const rows = (items, size = 30) => board(items.map(([a, b]) => `<div style="display:flex;justify-content:center;gap:24px;align-items:baseline;margin:8px 0"><span style="font:800 ${size + 6}px Inter,sans-serif;min-width:210px;text-align:right">${a}</span><span style="font:600 ${size}px Inter,sans-serif;color:#5d5548;min-width:330px;text-align:left">${b}</span></div>`).join(''));
const be = (n, short = false) => table([['', short ? 'Short form' : 'to be'], ...[['I', 'am', 'I’m'], ['You', 'are', 'You’re'], ['He / She', 'is', 'He’s / She’s'], ['We', 'are', 'We’re'], ['They', 'are', 'They’re']].slice(0, n).map(([p, v, s]) => [p, short ? hl(s) : `${p} ${g(v)}`])], [], 26);
const email = (parts, lit) =>
  doc(
    'New email',
    `<div style="border-bottom:1px solid #eee;padding-bottom:4px;margin-bottom:8px;${lit === 'subject' ? 'background:#fde3a7' : ''}"><b>Subject:</b> ${parts.subject ?? ''}</div>${parts.greet ? `<div style="${lit === 'greet' ? 'background:#fde3a7' : ''}">${parts.greet}</div><br>` : ''}${parts.body ? `<div style="${lit === 'body' ? 'background:#fde3a7' : ''}">${parts.body}</div><br>` : ''}${parts.close ? `<div style="${lit === 'close' ? 'background:#fde3a7' : ''}">${parts.close}</div>` : ''}`,
  );
const tree = (o = {}) => {
  const box = (t, lit, dim) => `<span style="display:inline-block;font:700 20px Inter,sans-serif;padding:8px 14px;border-radius:12px;border:3px solid ${lit ? GOLD : '#eadcc3'};background:${lit ? '#fdf0d8' : '#fff'};opacity:${dim ? 0.3 : 1}">${t}</span>`;
  const row = (items) => `<div style="display:flex;justify-content:center;gap:12px;margin:10px 0">${items.join('')}</div>`;
  const w = o.wide;
  return board(
    (w ? row([box('grandmother', o.lit === 'g'), box('grandfather', o.lit === 'g')]) : '') +
      row([...(w ? [box('aunt', o.lit === 'au'), box('uncle', o.lit === 'au' || o.lit === 'cousin')] : []), box('mother'), box('father')]) +
      row([...(w ? [box(o.lit === 'cousin' ? `${hl('cousin')} (not brother)` : 'cousin', o.lit === 'cousin' || o.lit === 'c')] : []), box('brother'), box('sister'), box('me', true)]),
  );
};
const town = (lit = [], o = {}) => {
  const B = [['Market', 0, 0], ['Bank', 1, 0], ['Hospital', 2, 0], ['School', 3, 0], ['Church', 0, 1], ['Mosque', 1, 1], ['Bus station', 2, 1], ['School', 3, 1, 'School2'], ['Restaurant', 0, 2], ['Health centre', 1, 2], ['', 2, 2, 'cinema'], ['', 3, 2, 'hotel']];
  return board(
    `<div style="display:grid;grid-template-columns:repeat(4,170px);gap:14px;justify-content:center;background:#e9e2d2;padding:14px;border-radius:18px;width:fit-content;margin:0 auto">${B.map(([n, , , id]) => {
      const key = id ?? n;
      const on = lit.includes(key);
      if (!n) return `<div style="height:66px;border:3px dashed #b9ad98;border-radius:10px;display:flex;align-items:center;justify-content:center;font:700 18px Inter,sans-serif;color:${RED}">${o.empty ? `✕ no ${key}` : ''}</div>`;
      return `<div style="height:66px;border-radius:10px;background:${on ? GOLD : '#fff'};border:3px solid ${on ? AMBER : '#d8ccb4'};display:flex;align-items:center;justify-content:center;font:700 20px Inter,sans-serif;opacity:${lit.length && !on ? 0.5 : 1}">${n}</div>`;
    }).join('')}</div>` + (o.say ? L(o.say, 40) : ''),
  );
};
const streets = (o = {}) =>
  board(`<svg viewBox="0 0 700 300" width="700"><rect width="700" height="300" rx="18" fill="#eef0e6"/><path d="M350 300 V20" stroke="#fff" stroke-width="40"/><path d="M350 210 H40 M350 110 H40" stroke="#fff" stroke-width="34"/><text x="70" y="218" font-family="Inter" font-weight="800" font-size="22" fill="#5d5548">1</text><text x="70" y="118" font-family="Inter" font-weight="800" font-size="22" fill="#5d5548">2</text>${o.route ? `<path d="M350 290 V110 H150" stroke="${GOLD}" stroke-width="12" fill="none" stroke-linejoin="round" stroke-dasharray="2 18" stroke-linecap="round"/>` : ''}<rect x="120" y="40" width="90" height="50" rx="8" fill="${o.route ? GOLD : '#fff'}" stroke="#17140F" stroke-width="3"/><text x="165" y="72" text-anchor="middle" font-family="Inter" font-weight="800" font-size="16">Market</text><circle cx="350" cy="285" r="12" fill="#2f6fd6"/><text x="380" y="292" font-family="Inter" font-weight="700" font-size="18">You</text></svg>` + (o.say ? L(o.say, 36) : ''));
const places = (step) => {
  const b = (t, lit) => `<div style="width:150px;height:74px;border-radius:12px;border:3px solid ${lit ? AMBER : '#d8ccb4'};background:${lit ? GOLD : '#fff'};display:flex;align-items:center;justify-content:center;font:700 19px Inter,sans-serif">${t}</div>`;
  const sets = [
    [['Post office', 1], ['Bank', 1]],
    [['Church', 1], ['road', 0], ['Pharmacy', 1]],
    [['Bank', 1], ['Shop', 1], ['Hotel', 1]],
  ];
  const says = ['The bank is next to the post office.', 'The pharmacy is opposite the church.', 'The shop is between the bank and the hotel.'];
  return board(`<div style="display:flex;gap:12px;justify-content:center;align-items:center">${sets[step].map(([t, lit]) => (t === 'road' ? `<div style="width:90px;height:74px;background:#d8ccb4"></div>` : b(t, lit))).join('')}</div>` + L(says[step].replace(/(next to|opposite|between)/, (m) => g(m)), 36));
};

export const EN1 = {
  // ---------------------------------------------------------------- w01 l01 greetings
  'en1-w01-l01.2': dialog([['a', 'Hello!', /hello/i], ['b', 'Hi!', /^hi/i]], { a: { wave: true } }),
  'en1-w01-l01.3': cards([['sun', 'Good morning', /morning/i], ['sun', 'Good afternoon', /afternoon/i], ['moon', 'Good evening', /evening/i]]),
  'en1-w01-l01.4': dialog([['a', 'How are you?', /how/i], ['b', 'I’m fine, thank you. And you?', /fine/i]]),
  'en1-w01-l01.5': pl(board(chips(['I’m very well, thanks.', 'Not bad.', 'I’m good.'], 1, 32)), [/not/i, board(chips(['I’m very well, thanks.', 'Not bad.', 'I’m good.'], 2, 32))], [/good/i, board(chips(['I’m very well, thanks.', 'Not bad.', 'I’m good.'], 3, 32))]),
  'en1-w01-l01.6': pl(board(chips(['Goodbye.', 'Bye.', 'See you later.', 'See you tomorrow.', 'Have a nice day!'], 2, 30)), [/later/i, board(chips(['Goodbye.', 'Bye.', 'See you later.', 'See you tomorrow.', 'Have a nice day!'], 4, 30))], [/nice/i, board(chips(['Goodbye.', 'Bye.', 'See you later.', 'See you tomorrow.', 'Have a nice day!'], 5, 30))]),
  'en1-w01-l01.7': cmp(['Not for hello', board(L('8 p.m., you arrive: “Good night!”', 26))], ['Goodbye at night', board(L('10 p.m., going to bed: “Good night!”', 26))]),
  // ---------------------------------------------------------------- w01 l02 introductions
  'en1-w01-l02.2': pl(board(be(1)), [/you/i, board(be(2))], [/he/i, board(be(3))], [/we/i, board(be(5))]),
  'en1-w01-l02.3': pl(board(be(5, true))),
  'en1-w01-l02.4': dialog([['a', 'My name is Eric.', /name/i], ['a', 'I’m Eric.', /simply/i]], { a: { skin: 2 }, b: { hair: 'long' } }),
  'en1-w01-l02.5': pl(big([`I’m ${g('from')} Rwanda.`]), [/live/i, big([`I’m ${g('from')} Rwanda.`, `I ${g('live in')} Kigali.`])]),
  'en1-w01-l02.6': cmp(['Never say this', board(L('I have 21 years.', 34))], ['Say this', board(L('I’m 21 years old.', 34))]),
  'en1-w01-l02.7': dialog([['a', 'What’s your name?', /what/i], ['b', 'I’m Keza.', /where/i], ['a', 'Where are you from?', /live/i], ['b', 'I’m from Kenya. Nice to meet you!', /nice/i]]),
  // ---------------------------------------------------------------- w01 l03 alphabet and spelling
  'en1-w01-l03.2': pl(rows([['A', '“ay”'], ['E', '“ee”'], ['I', '“eye”']], 34)),
  'en1-w01-l03.3': pl(rows([['G', '“jee”'], ['J', '“jay”']], 32), [/r/i, rows([['G', '“jee”'], ['J', '“jay”'], ['R', '“ar”']], 32)], [/double/i, rows([['G', '“jee”'], ['J', '“jay”'], ['R', '“ar”'], ['W', '“double-you”'], ['Y', '“why”']], 30)]),
  'en1-w01-l03.4': dialog([['a', 'How do you spell your name?', /spell/i], ['b', 'K – E – Z – A', /say/i]]),
  'en1-w01-l03.5': pl(big(['L – I – double L – Y']), [/double/i, big([`L – I – ${hl('double L')} – Y`, 'LILLY'])]),
  'en1-w01-l03.6': pl(big(['aline']), [/at/i, big([`aline.uwase ${hl('@')}`])], [/full/i, big([`aline${hl('.')}uwase@example${hl('.')}com`]) + board(S('@ = at · . = dot', 30))]),
  'en1-w01-l03.7': pl(big([`eric${hl('_')}21@example.com`]) + board(S('_ = underscore', 32))),
  // ---------------------------------------------------------------- w02 l04 numbers
  'en1-w02-l04.2': pl(pair(L(`thir-${hl('TEEN')}`, 48) + S('13', 34), L(`${hl('THIR')}-ty`, 48) + S('30', 34), { heads: ['13', '30'] })),
  'en1-w02-l04.3': pl(rows([['14', 'fourteen · 40 forty']], 32), [/fifteen/i, rows([['14', 'fourteen · 40 forty'], ['15', 'fifteen · 50 fifty']], 32)], [/sixteen/i, rows([['14', 'fourteen · 40 forty'], ['15', 'fifteen · 50 fifty'], ['16', 'sixteen · 60 sixty']], 32)], [/^u/i, rows([['14', 'fourteen · 40 forty'], ['15', 'fifteen · 50 fifty'], ['16', 'sixteen · 60 sixty']], 32) + board(L(`forty, not ${no('fourty')}`, 34))]),
  'en1-w02-l04.4': pl(big(['250']), [/two/i, big(['250', `two hundred ${hl('and')} fifty`], 46)]),
  'en1-w02-l04.5': pl(big(['4,500', 'four thousand five hundred'], 42), [/million/i, big(['1,000,000', 'one million'], 46)]),
  'en1-w02-l04.6': dialog([['a', `How much ${hl('is')} this bag?`, /bag/i], ['a', `How much ${hl('are')} the tomatoes?`, /tomatoes/i]]),
  'en1-w02-l04.7': dialog([['b', 'It’s 3,000 francs.', /francs/i], ['b', 'They’re 50 shillings a kilo.', /shillings/i], ['a', 'Can you reduce it?', /reduce/i]]),
  // ---------------------------------------------------------------- w02 l05 time
  'en1-w02-l05.2': pl(board(clock(7, 0, 250, 'seven o’clock'))),
  'en1-w02-l05.3': pl(board(clock(7, 0, 250, '7:00')), [/half/i, board(clock(7, 30, 250, 'half past seven'))]),
  'en1-w02-l05.4': pl(board(clock(7, 15, 250, 'quarter past seven')), [/forty/i, board(clock(7, 45, 250, 'quarter to eight'))]),
  'en1-w02-l05.5': pl(board(`<div style="display:flex;gap:60px;justify-content:center">${clock(7, 10, 220, `ten ${g('past')} seven`)}${clock(7, 50, 220, `ten ${g('to')} eight`)}</div>`)),
  'en1-w02-l05.6': pl(big(['7:15 · seven fifteen'], 50), [/forty/i, big(['7:15 · seven fifteen', '7:45 · seven forty-five'], 50)]),
  'en1-w02-l05.7': pl(big([`Saa moja asubuhi = ${hl('7 a.m.')}`], 48) + board(S('Swahili time counts from 6 a.m.', 30))),
  // ---------------------------------------------------------------- w02 l06 days, months, dates
  'en1-w02-l06.2': pl(board(chips(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], 7, 27) + S('Always a capital letter', 28))),
  'en1-w02-l06.3': pl(big(['Wednesday']), [/wenz/i, big([`We${'<span style="opacity:.2">d</span>'}nesday`, hl('WENZ-day')])]),
  'en1-w02-l06.4': pl(board(chips(['January', 'February', 'March', 'April', 'May', 'June'], 6, 24)), [/july/i, board(chips(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], 12, 24))]),
  'en1-w02-l06.5': pl(rows([['1st', 'first'], ['2nd', 'second'], ['3rd', 'third'], ['4th', 'fourth']], 30), [/july/i, big([`the ${hl('fourth')} of July`])]),
  'en1-w02-l06.6': pl(pair(L(`${hl('at')} 9:00`, 40), L(`${hl('on')} Monday`, 40), { heads: ['Clock times', 'Days and dates'] }), [/months/i, pair(L(`${hl('on')} Monday`, 40), L(`${hl('in')} March`, 40), { heads: ['Days and dates', 'Months, years'] })]),
  'en1-w02-l06.7': dialog([['a', 'When is your birthday?', /birthday/i], ['b', 'It’s on the twelfth of March.', /twelfth/i]]),
  // ---------------------------------------------------------------- w03 l07 family
  'en1-w03-l07.2': pl(tree()),
  'en1-w03-l07.3': pl(tree({ wide: true, lit: 'g' }), [/aunt/i, tree({ wide: true, lit: 'au' })], [/cousin/i, tree({ wide: true, lit: 'c' })]),
  'en1-w03-l07.4': pl(big([`I ${hl('have')} two sisters.`], 46), [/she/i, big([`I ${hl('have')} two sisters.`, `She ${hl('has')} one brother.`], 46)]),
  'en1-w03-l07.5': dialog([['a', 'Do you have any brothers or sisters?', /ask/i], ['b', 'Yes, I do.', /yes/i], ['b', 'No, I don’t.', /no/i]]),
  'en1-w03-l07.6': pl(board(chips(['my mother', 'your book', 'his car', 'her name', 'our house', 'their house'], 6, 30))),
  'en1-w03-l07.7': pl(tree({ wide: true, lit: 'cousin' })),
  // ---------------------------------------------------------------- w03 l08 describing people
  'en1-w03-l08.2': pl(board(`<div style="display:flex;gap:40px;justify-content:center;align-items:flex-end">${[[{ h: 200, skin: 0 }, 'tall'], [{ h: 140, skin: 1, hair: 'long' }, 'long hair'], [{ h: 170, skin: 2, glasses: true }, 'glasses'], [{ h: 175, skin: 3, beard: true }, 'a beard']].map(([o, t]) => `<div style="text-align:center">${fig(o)}<div style="font:700 26px Inter,sans-serif;margin-top:6px">${t}</div></div>`).join('')}</div>`)),
  'en1-w03-l08.3': cards([['heart', 'kind', /kind/i], ['people', 'friendly', /friendly/i], ['smile', 'funny', /funny/i], ['hush', 'quiet', /quiet/i], ['bulb', 'clever', /clever/i], ['leaf', 'hard-working', /hard/i]]),
  'en1-w03-l08.4': pl(big([`a ${no('woman kind')}`]), [/kind/i, big([`a ${hl('kind')} woman`, `a ${hl('tall')} man`])]),
  'en1-w03-l08.5': cmp(['Not this', board(L('two talls men', 36))], ['This', board(L('two tall men', 36))]),
  'en1-w03-l08.6': pl(board(`<div style="display:flex;gap:40px;align-items:center;justify-content:center">${fig({ h: 220, hair: 'long', skin: 1, shirt: '#8fbde8' })}<div style="text-align:left">${L(`She ${hl('is')} tall.`, 46)}${L(`She ${hl('has')} long hair.`, 46)}</div></div>`)),
  'en1-w03-l08.7': pl(pair(L('What does she look like?', 30) + S('She’s tall, with glasses.', 24), L('What is she like?', 30) + S('She’s kind and funny.', 24), { heads: ['Looks', 'Personality'] })),
  // ---------------------------------------------------------------- w03 l09 jobs
  'en1-w03-l09.2': cards([['leaf', 'farmer', /farmer/i], ['book', 'teacher', /teacher/i], ['heart', 'nurse', /nurse/i], ['bus', 'driver', /driver/i], ['pen', 'tailor', /tailor/i]]),
  'en1-w03-l09.3': cards([['coin', 'accountant', /accountant/i], ['plate', 'chef', /chef/i], ['person', 'police officer', /police/i], ['code', 'software developer', /software/i], ['book', 'student', /student/i]]),
  'en1-w03-l09.4': pl(pair(L(`${hl('a')} teacher`, 44) + S('t: a consonant sound', 22), L(`${hl('an')} engineer`, 44) + S('e: a vowel sound', 22))),
  'en1-w03-l09.5': dialog([['a', 'What do you do?', /ask/i], ['b', 'I’m a nurse.', /answer/i]]),
  'en1-w03-l09.6': pl(big([`I work ${hl('at')} a hospital.`], 42), [/shop/i, big([`I work ${hl('at')} a hospital.`, `I work ${hl('in')} a shop.`], 42)], [/home/i, big([`I work ${hl('at')} a hospital.`, `I work ${hl('in')} a shop.`, `I work ${hl('from')} home.`], 42)]),
  'en1-w03-l09.7': dialog([['b', 'I’m looking for a job.', /looking/i], ['b', 'I run my own business.', /run/i]]),
  // ---------------------------------------------------------------- w04 l10 my day
  'en1-w04-l10.2': cards([['sun', 'Every morning', /habits/i], ['clock', 'Every day', /routines/i], ['moon', 'Every night', /regularly/i]]),
  'en1-w04-l10.3': pl(board(`<div style="display:flex;gap:40px;align-items:center;justify-content:center">${clock(6, 0, 200)}<div style="text-align:left">${L('I wake up at six.', 42)}</div></div>`), [/lunch/i, big(['I wake up at six.', 'We eat lunch at one.', 'They go to school by bus.'], 40)]),
  'en1-w04-l10.4': pl(big([`I ${hl('don’t')} watch TV in the morning.`], 42) + board(S('don’t = do not', 30))),
  'en1-w04-l10.5': pl(board(chips(['get up', 'take a shower', 'have breakfast', 'go to work', 'have lunch', 'cook dinner', 'go to bed'], 3, 26)), [/lunch/i, board(chips(['get up', 'take a shower', 'have breakfast', 'go to work', 'have lunch', 'cook dinner', 'go to bed'], 7, 26))]),
  'en1-w04-l10.6': pl(board(bars([['always', 1, GREEN], ['usually', 0.85], ['often', 0.7], ['sometimes', 0.45], ['rarely', 0.15, AMBER], ['never', 0.01, RED]]))),
  'en1-w04-l10.7': pl(big([`I ${hl('always')} have tea.`], 46), [/be/i, big([`I ${hl('always')} have tea.`, `I’m ${hl('always')} tired.`], 46)]),
  // ---------------------------------------------------------------- w04 l11 he/she + -s
  'en1-w04-l11.2': pl(big([`He work${hl('s')}.`, `She play${hl('s')}.`, `It open${hl('s')} at eight.`], 44)),
  'en1-w04-l11.3': pl(rows([['watch', `watch${hl('es')}`]], 32), [/go/i, rows([['watch', `watch${hl('es')}`], ['go', `go${hl('es')}`]], 32)], [/study/i, rows([['watch', `watch${hl('es')}`], ['go', `go${hl('es')}`], ['study', `stud${hl('ies')}`]], 32)], [/have/i, rows([['watch', `watch${hl('es')}`], ['go', `go${hl('es')}`], ['study', `stud${hl('ies')}`], ['have', hl('has')]], 32)]),
  'en1-w04-l11.4': pl(big([`He ${hl('doesn’t')} work on Sunday.`], 44) + board(S(`doesn’t + work, not ${no('works')}`, 30))),
  'en1-w04-l11.5': dialog([['a', `${hl('Do')} you live in Kigali?`, /do/i], ['a', `${hl('Does')} she work at the hospital?`, /does/i]]),
  'en1-w04-l11.6': pl(board(yes(['Yes, she does.'], 36)), [/doesn/i, board(yes(['Yes, she does.'], 36) + '<div style="height:14px"></div>' + nogo(['No, she doesn’t.'], 36))]),
  'en1-w04-l11.7': pl(big([`What time ${hl('does')} he start work?`], 42), [/where/i, big([`What time ${hl('does')} he start work?`, `Where ${hl('do')} they live?`], 42)]),
  // ---------------------------------------------------------------- w04 l12 food and shopping
  'en1-w04-l12.2': pl(board(chips(['rice', 'beans', 'bananas', 'plantain', 'potatoes'], 5, 28)), [/eggs/i, board(chips(['rice', 'beans', 'bananas', 'plantain', 'potatoes', 'eggs', 'milk', 'tea', 'tomatoes', 'avocados'], 10, 28))]),
  'en1-w04-l12.3': pl(big([`${hl('an')} egg`]), [/two/i, big([`${hl('an')} egg`, `two egg${hl('s')}`, `three tomato${hl('es')}`], 44)]),
  'en1-w04-l12.4': cmp(['Not this', board(L('two rices', 36))], ['This', board(L('rice, milk, water, bread', 28))]),
  'en1-w04-l12.5': pl(big([`a kilo ${hl('of')} rice`], 42), [/litre/i, big([`a kilo ${hl('of')} rice`, `a litre ${hl('of')} milk`], 42)], [/loaf/i, big([`a kilo ${hl('of')} rice`, `a litre ${hl('of')} milk`, `a loaf ${hl('of')} bread`, `a cup ${hl('of')} tea`], 38)]),
  'en1-w04-l12.6': pl(big([`I need ${hl('some')} tomatoes.`], 44), [/any/i, big([`I need ${hl('some')} tomatoes.`, `Do you have ${hl('any')} milk?`], 44)]),
  'en1-w04-l12.7': dialog([['a', 'I’d like two kilos of rice, please.', /like/i], ['a', 'Can I have a bottle of water?', /bottle/i], ['a', 'How much is that altogether?', /altogether/i]], { b: { hair: 'short', skin: 3, shirt: '#6bab7e' } }),
  // ---------------------------------------------------------------- w05 l13 my town
  'en1-w05-l13.2': pl(town()),
  'en1-w05-l13.3': pl(town(['Bank'], { say: `${hl('There’s')} a bank.` })),
  'en1-w05-l13.4': pl(town(['School', 'School2'], { say: `${hl('There are')} two schools.` })),
  'en1-w05-l13.5': pl(town([], { empty: true, say: `There ${hl('isn’t')} a cinema. There ${hl('aren’t')} any hotels.` })),
  'en1-w05-l13.6': dialog([['a', 'Is there a hospital near here?', /hospital/i], ['b', 'Yes, there is.', /questions/i], ['a', 'Are there any restaurants?', /restaurants/i]]),
  'en1-w05-l13.7': pl(board(chips(['small', 'busy', 'quiet', 'clean', 'beautiful'], 5, 30) + L('It’s near Lake Kivu.', 42))),
  // ---------------------------------------------------------------- w05 l14 directions
  'en1-w05-l14.2': dialog([['a', 'Excuse me, where’s the bus station?', /excuse/i], ['a', 'How do I get to the market?', /market/i]]),
  'en1-w05-l14.3': pl(big(['↑ Go straight on']), [/left/i, big(['↑ Go straight on', '← Turn left'])], [/right/i, big(['↑ Go straight on', '← Turn left', 'Turn right →'])]),
  'en1-w05-l14.4': pl(streets(), [/second/i, streets({ route: true, say: 'Take the second road on the left.' })]),
  'en1-w05-l14.5': pl(places(0), [/pharmacy/i, places(1)], [/between/i, places(2)]),
  'en1-w05-l14.6': dialog([['a', 'Is it far?', /far/i], ['b', 'No, it’s about five minutes on foot.', /minutes/i], ['b', 'Or take a moto.', /moto/i]]),
  'en1-w05-l14.7': dialog([['b', 'Go straight on, then turn left.', /repeat/i], ['a', 'So, straight on, then left?', /check/i]]),
  // ---------------------------------------------------------------- w05 l15 transport
  'en1-w05-l15.2': cards([['bus', 'bus', /bus/i], ['bike', 'moto', /moto/i], ['car', 'taxi', /taxi/i], ['bike', 'bicycle', /bicycle/i], ['bus', 'train', /train/i]]),
  'en1-w05-l15.3': pl(rows([['minibus', `= ${hl('matatu')}`], ['moto', `= ${hl('boda boda')}`]], 34) + board(S('in Kenya', 28))),
  'en1-w05-l15.4': pl(big([`I go to work ${hl('by')} bus.`], 44), [/walk/i, big([`I go to work ${hl('by')} bus.`, `I go ${hl('on')} foot.`], 44)]),
  'en1-w05-l15.5': dialog([['a', 'A ticket to Huye, please.', /ticket/i]], { b: { hair: 'short', skin: 2, shirt: '#6bab7e' } }),
  'en1-w05-l15.6': dialog([['a', 'What time does the next bus leave?', /leave/i], ['b', 'It leaves at 10:15.', /arrive/i]], { mid: clock(10, 15, 120) }),
  'en1-w05-l15.7': dialog([['a', 'How long does it take?', /long/i], ['b', 'About two hours.', /about/i], ['a', 'How much is it?', /much/i], ['b', 'It’s 3,200 francs.', /thousand/i]]),
  // ---------------------------------------------------------------- w06 l16 can and can't
  'en1-w06-l16.2': pl(big([`I ${hl('can')} speak Kinyarwanda and English.`], 40), [/excel/i, big([`I ${hl('can')} speak Kinyarwanda and English.`, `She ${hl('can')} use Excel.`], 40)]),
  'en1-w06-l16.3': pl(big([`He ${hl('can’t')} swim.`], 56) + board(S('can’t = cannot', 30))),
  'en1-w06-l16.4': cmp(['Not this', board(L('She cans speak.<br>She can to speak.', 30))], ['This', board(L('She can speak.', 36))]),
  'en1-w06-l16.5': pl(pair(L('I can speak.', 34) + S('can: short and weak', 24), L('I CAN’T swim.', 40) + S('can’t: long and strong', 24))),
  'en1-w06-l16.6': ph(wa('Achieng', [['me', 'Can you help me, please?']]), [/could/i, email({ subject: 'The file', greet: 'Dear Mr Habimana,', body: `${hl('Could you')} send me the file, please?` })]),
  'en1-w06-l16.7': pl(board(chips(['Sure!', 'Of course.', 'No problem.', 'Sorry, I can’t right now.'], 3, 30)), [/sorry/i, board(chips(['Sure!', 'Of course.', 'No problem.', 'Sorry, I can’t right now.'], 4, 30))]),
  // ---------------------------------------------------------------- w06 l17 short emails
  'en1-w06-l17.2': pl(board(chips(['Subject', 'Greeting', 'Message', 'Closing', 'Your name'], 1, 30)), [/greeting/i, board(chips(['Subject', 'Greeting', 'Message', 'Closing', 'Your name'], 2, 30))], [/message/i, board(chips(['Subject', 'Greeting', 'Message', 'Closing', 'Your name'], 3, 30))], [/closing/i, board(chips(['Subject', 'Greeting', 'Message', 'Closing', 'Your name'], 5, 30))]),
  'en1-w06-l17.3': ph(email({ subject: 'Question about Monday’s class' }, 'subject')),
  'en1-w06-l17.4': pl(pair(L('Dear Ms Uwase,', 36), L('Hi Eric,', 36), { heads: ['Formal', 'Friendly'] })),
  'en1-w06-l17.5': ph(email({ subject: 'Question about Monday’s class', greet: 'Dear Ms Uwase,', body: 'I’m writing to ask about the homework. I missed Monday’s class. Could you send me the page numbers, please?' }, 'body')),
  'en1-w06-l17.6': ph(email({ subject: 'Question about Monday’s class', greet: 'Dear Ms Uwase,', body: 'I’m writing to ask about the homework. Could you send me the page numbers, please?', close: 'Thank you.<br>Kind regards,<br>Eric Mugisha' }, 'close')),
  'en1-w06-l17.7': cmp(['Shouting, text speak', board(L('PLEASE SEND HOMEWORK. pls reply u know', 24))], ['Calm and clear', board(L('Could you send me the homework, please?', 26))]),
  // ---------------------------------------------------------------- w06 l18 calls
  'en1-w06-l18.2': dialog([['a', 'Hello, this is Aline.', /hello/i], ['a', 'Can I speak to Mr Habimana, please?', /speak/i]], { a: { hair: 'long', skin: 1 }, b: { hair: 'short', skin: 3, shirt: '#6bab7e' } }),
  'en1-w06-l18.3': dialog([['a', 'Is this a good time to talk?', /good/i]], { a: { hair: 'long', skin: 1 }, b: { hair: 'short', skin: 3, shirt: '#6bab7e' } }),
  'en1-w06-l18.4': dialog([['a', 'Sorry, could you repeat that, please?', /repeat/i]], { a: { hair: 'long', skin: 1 }, b: { hair: 'short', skin: 3, shirt: '#6bab7e' } }),
  'en1-w06-l18.5': dialog([['a', 'Could you speak more slowly, please?', /slowly/i], ['a', 'Sorry, what does that word mean?', /mean/i]], { a: { hair: 'long', skin: 1 }, b: { hair: 'short', skin: 3, shirt: '#6bab7e' } }),
  'en1-w06-l18.6': ph(scr(`<div style="flex:1;background:#232019;color:#fff;padding:12px;display:flex;flex-direction:column;gap:8px"><div style="flex:1;border-radius:12px;background:#3b362c;display:flex;align-items:center;justify-content:center;font-weight:700">Mr Habimana</div><div style="height:90px;border-radius:12px;background:#5a5346;display:flex;align-items:center;justify-content:center;font-weight:700;position:relative">You<span style="position:absolute;right:8px;bottom:8px;background:${RED};border-radius:99px;padding:4px 8px;font-size:11px">mic off</span></div>${['Can you hear me?', 'You’re on mute.', 'You’re breaking up.'].map((t) => `<div style="background:#fff;color:#17140F;border-radius:10px;padding:5px 9px;font-size:13px;font-weight:700">${t}</div>`).join('')}</div>`, '#232019', false)),
  'en1-w06-l18.7': dialog([['a', 'Thank you for your time.', /thank/i], ['b', 'Talk to you soon. Bye!', /soon/i]], { a: { hair: 'long', skin: 1 }, b: { hair: 'short', skin: 3, shirt: '#6bab7e', wave: true } }),
  // ---------------------------------------------------------------- w07 l19 wrap-up
  'en1-w07-l19.2': cards([['chat', 'Hello', /greet/i], ['clock', 'Numbers', /numbers/i], ['people', 'Family', /family/i], ['sun', 'Daily life', /daily/i], ['map', 'Places', /places/i], ['globe', 'Online', /online/i]]),
  'en1-w07-l19.3': cards([['camera', 'One-minute video', /video/i], ['mail', 'Email to a study partner', /email/i]]),
  'en1-w07-l19.4': pl(board(`<div style="display:inline-block;text-align:left;background:#fffdf6;border:3px solid #eadcc3;border-radius:14px;padding:12px 30px;font:600 24px/40px Inter,sans-serif;min-width:440px">1. Hello, my name is…<br>2. I’m from…<br>3. I live in…<br>4. I’m a…<br>5. I can…<br>6. Nice to meet you!</div>`), [/record/i, board(`<div style="display:inline-flex;align-items:center;gap:18px;font:800 34px Inter,sans-serif"><span style="width:80px;height:80px;border-radius:99px;background:${RED};box-shadow:0 0 0 8px #f6d3cf"></span>Record</div>`)]),
};
