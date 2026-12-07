// AI for everyday life: what each video scene draws, keyed "<lesson id>.<scene number>".
import { ai, board, L, S, g, hl, no, ok, blur, chips, table, pair, nogo, yes, bars, sum, tag, warn, scr, bar, home, list, inbox, doc, wa, money, field, btns, call, GOLD, AMBER, GREEN, RED } from './lifekit.mjs';
import { ph, pl, cards, cmp, flow } from './life-common.mjs';

const Q1 = 'How do I keep tomatoes fresh?';
const A1 = ['Keep them in a cool, shady place, not in the sun.', 'Keep them in a cool, shady place, not in the sun. Don’t wash them until you use them.', 'Keep them in a cool, shady place, not in the sun. Don’t wash them until you use them. Sell or eat the ripest ones first.'];
const signIn = scr(`<div style="flex:1;padding:26px 18px;text-align:center"><div style="width:54px;height:54px;border-radius:99px;background:${GOLD};margin:10px auto 14px"></div><div style="font:700 21px Fraunces,serif;margin-bottom:18px">Welcome to the AI assistant</div>${['Continue with Google', 'Continue with email'].map((x) => `<div style="border:2px solid #cbbd9f;border-radius:99px;padding:9px;margin:10px 0;font-weight:700">${x}</div>`).join('')}</div>`);
const keyboard = (typed, sugg, lit = -1) =>
  scr(
    bar('Mum', { back: true }) +
      `<div style="flex:1;background:#f6f4ef;padding:10px;display:flex;flex-direction:column;justify-content:flex-end"><div style="align-self:flex-start;background:#fff;border-radius:12px;padding:6px 10px;font-size:13.5px">When are you coming home?</div></div>` +
      `<div style="padding:6px 8px;border-top:1px solid #eee;font-size:14px">${typed}<span style="border-left:2px solid ${AMBER}"></span></div>` +
      `<div style="display:flex;background:#ece8df;font-size:14px;font-weight:700">${sugg.map((s, i) => `<span style="flex:1;text-align:center;padding:7px 2px;${i === lit ? `background:#fde3a7` : ''}">${s}</span>`).join('')}</div>` +
      `<div style="background:#ece8df;padding:4px 4px 8px;display:grid;grid-template-columns:repeat(10,1fr);gap:3px">${'qwertyuiopasdfghjkl;zxcvbnm,.?'.split('').map((k) => `<span style="background:#fff;border-radius:4px;text-align:center;font-size:12px;padding:5px 0">${k}</span>`).join('')}</div>`,
  );
const mapScreen = (lit) =>
  scr(
    `<div style="flex:1;position:relative;background:#eef0e6"><svg viewBox="0 0 250 300" width="250" height="300" style="position:absolute;inset:0"><path d="M0 70 H250 M0 200 H250 M60 0 V300 M180 0 V300" stroke="#fff" stroke-width="16"/><path d="M0 70 H250" stroke="${RED}" stroke-width="6" opacity="${lit ? 1 : 0.2}"/><path d="M60 0 V300" stroke="${GREEN}" stroke-width="6" opacity="${lit ? 1 : 0.2}"/><path d="M180 70 V200" stroke="#f2a33a" stroke-width="6" opacity="${lit ? 1 : 0.2}"/><path d="M60 290 V200 H180 V30" stroke="${GOLD}" stroke-width="9" fill="none" stroke-linejoin="round" opacity="${lit ? 1 : 0}"/><circle cx="60" cy="290" r="9" fill="#2f6fd6"/><circle cx="180" cy="30" r="9" fill="${RED}"/></svg>${lit ? `<div style="position:absolute;left:10px;right:10px;bottom:10px;background:#fff;border-radius:12px;padding:8px 10px;font-weight:800">12 min · fastest route<div style="font-weight:400;font-size:12px;color:#5d5548">Avoids heavy traffic on the main road</div></div>` : ''}</div>`,
  );
const translate = (rw) =>
  scr(bar('Translate') + `<div style="flex:1;padding:12px">${[['English', 'Good morning'], ['Kiswahili', 'Habari ya asubuhi'], ...(rw ? [['Kinyarwanda', 'Mwaramutse']] : [])].map(([l, t], i) => `<div style="border:2px solid ${i ? GOLD : '#e6dfd1'};border-radius:12px;padding:10px;margin-bottom:10px"><div style="font-size:12px;color:#5d5548;font-weight:700">${l}</div><div style="font:700 20px Fraunces,serif">${t}</div></div>`).join('')}</div>`);
const feed = (autoOff) =>
  scr(
    bar('Videos') +
      `<div style="flex:1;padding:8px;display:flex;flex-direction:column;gap:8px;overflow:hidden">${['#c97a2b', '#2f6fd6', '#3f8f5a'].map((c, i) => `<div style="height:92px;border-radius:12px;background:${c};opacity:${1 - i * 0.2};position:relative">${i === 0 ? `<div style="position:absolute;bottom:6px;left:8px;color:#fff;font-weight:700;font-size:12px">${autoOff ? 'Autoplay is off' : 'Up next in 3…'}</div>` : ''}</div>`).join('')}</div>`,
  );
const plan = (rows, o = {}) => doc(o.title ?? 'My plan', table(rows, o.lit ?? [], 13).replace('margin:0 auto', 'margin:0 auto;width:100%'));
const tcf = (n) =>
  board(
    [
      ['T', 'Task', 'Write a WhatsApp advert'],
      ['C', 'Context', 'for my tomato stall in Ogwedhi, 50 shillings a kilo, fresh every morning.'],
      ['F', 'Format', 'Three short lines, friendly, one emoji.'],
    ]
      .slice(0, n)
      .map(([k, name, t], i) => `<div style="display:flex;gap:16px;align-items:center;text-align:left;margin:12px auto;max-width:760px;opacity:${i === n - 1 ? 1 : 0.55}"><span style="flex:none;width:64px;height:64px;border-radius:16px;background:${i === n - 1 ? GOLD : '#f1ebe0'};font:800 34px Inter,sans-serif;display:flex;align-items:center;justify-content:center">${k}</span><div><div style="font:800 18px Inter,sans-serif;color:${AMBER}">${name}</div><div style="font:600 26px/1.3 Inter,sans-serif">${t}</div></div></div>`)
      .join(''),
  );
const cv = (o = {}) =>
  doc(
    'Otieno_CV',
    `<div style="font:700 18px Fraunces,serif">Otieno Ouma</div><div style="font-size:12px;color:#5d5548;${o.hlPhone ? `background:#fde3a7;border-radius:4px` : ''}">Ogwedhi · 07XX XXX 678</div><div style="font-weight:800;margin-top:8px;font-size:12px;color:${AMBER}">EDUCATION</div><div>KCSE, Ogwedhi Secondary, 2023</div>${o.fake ? `<div style="${o.fake === 'cross' ? `color:${RED};text-decoration:line-through;text-decoration-thickness:2px` : ''}">Diploma in Accounting, University of Nairobi</div>` : ''}<div style="font-weight:800;margin-top:8px;font-size:12px;color:${AMBER}">EXPERIENCE</div><div>Shop assistant, Mama Grace’s duka, 2024</div><div>Choir secretary, volunteer</div><div style="font-weight:800;margin-top:8px;font-size:12px;color:${AMBER}">SKILLS</div><div>${o.fancy ? (o.fancy === 'fixed' ? hl('I work well with people') : 'I possess exceptional interpersonal proficiencies') : 'Mobile money, record keeping, typing'}</div>`,
  );

export const AIE = {
  // ---------------------------------------------------------------- w01 l01 what is AI
  'aie-w01-l01.2': pl(board(L('AI', 150)), [/artificial/i, board(L(`${g('A')}rtificial ${g('I')}ntelligence`, 64))], [/understand/i, board(L(`${g('A')}rtificial ${g('I')}ntelligence`, 50) + chips(['understand questions', 'write', 'translate', 'recognise pictures and voices'], 4, 22))]),
  'aie-w01-l01.3': cards([['chat', 'ChatGPT', /chatgpt/i], ['chat', 'Gemini', /gemini/i], ['chat', 'Claude', /claude/i], ['chat', 'Copilot', /copilot/i], ['chat', 'Meta AI', /meta/i]]),
  'aie-w01-l01.4': pl(board(`<div style="display:flex;justify-content:center;gap:6px;align-items:flex-end;height:170px">${['#c97a2b', '#e8a93c', '#8fbde8', '#3f8f5a', '#e0705f', '#c97a2b', '#f1c777', '#2f6fd6', '#8a5a34', '#e8a93c', '#6bab7e', '#c97a2b'].map((c, i) => `<span style="width:34px;height:${110 + ((i * 37) % 60)}px;background:${c};border-radius:5px"></span>`).join('')}</div>` + S('Books, websites, articles: huge amounts of text', 28)), [/guessing/i, board(L('Good ___', 56) + bars([['morning', 0.62], ['night', 0.2], ['luck', 0.09]]))]),
  'aie-w01-l01.5': cards([['bulb', 'Explain', /explain/i], ['pen', 'Write', /writing/i], ['chat', 'Translate', /translat/i], ['page', 'Summarise', /summar/i]]),
  'aie-w01-l01.6': ph(ai([['me', 'Are you a person?'], ['ai', 'No. I am a computer program. I don’t have feelings.']]), [/right/i, ai([['me', 'How many legs does a spider have?'], ['ai', `A spider has ${hl('6 legs')}.`], ['note', warn('Wrong: a spider has 8 legs')]])], [/invent/i, ai([['me', 'Where can I read more?'], ['ai', `See ${no('www.kenya-spider-facts.example/study')}`], ['note', warn('This page does not exist')]])]),
  'aie-w01-l01.7': cards([['bulb', 'A fast helper', /helper/i], ['book', 'Has read a lot', /read/i], ['person', 'You decide', /boss/i]]),
  // ---------------------------------------------------------------- w01 l02 first chat
  'aie-w01-l02.2': ph(home({ tap: 'AI' }), [/sign/i, signIn]),
  'aie-w01-l02.3': ph(ai([], { hl: 'box' })),
  'aie-w01-l02.4': ph(ai([], { typed: 'How do I keep' , hl: 'box' }), ai([], { typed: Q1, hl: 'box' }), [/send/i, ai([], { typed: Q1, hl: 'send' })]),
  'aie-w01-l02.5': ph(ai([['me', Q1], ['ai', A1[0]]]), ai([['me', Q1], ['ai', A1[1]]]), [/carefully/i, ai([['me', Q1], ['ai', A1[2]]])]),
  'aie-w01-l02.6': ph(ai([['me', Q1], ['ai', A1[2]]]), [/tap/i, ai([['me', Q1], ['ai', A1[2]]], { hl: 'new' })], [/mix/i, ai([])]),
  'aie-w01-l02.7': pl(board(tag('Most assistants have a free version') + bars([['Text chat', 0.03, GREEN]])), [/voice/i, board(tag('Most assistants have a free version') + bars([['Text chat', 0.03, GREEN], ['Voice', 0.45], ['Photos', 0.8, AMBER]]) + S('Data used', 22))]),
  // ---------------------------------------------------------------- w01 l03 AI around you
  'aie-w01-l03.2': ph(keyboard('See you', ['tomorrow', 'later', 'soon']), [/guessing/i, keyboard('See you', ['tomorrow', 'later', 'soon'], 0)]),
  'aie-w01-l03.3': ph(mapScreen(false), [/fastest/i, mapScreen(true)]),
  'aie-w01-l03.4': ph(translate(false), [/kinyarwanda/i, translate(true)]),
  'aie-w01-l03.5': ph(inbox([['Jua Institute', 'Your class starts on Monday'], ['PRIZE TEAM', 'You won 1,000,000! Click now', true], ['Mum', 'Photos from the farm']], { spam: 0 }), [/spam/i, inbox([['Jua Institute', 'Your class starts on Monday'], ['Mum', 'Photos from the farm']], { spam: 1, spamLit: true })]),
  'aie-w01-l03.6': ph(feed(false)),
  'aie-w01-l03.7': ph(list('Settings', [['Autoplay next video', true, true], ['Daily time reminder', false]]), [/timer/i, list('Settings', [['Autoplay next video', false], ['Daily time reminder', '30 min', true]])]),
  // ---------------------------------------------------------------- w02 l04 asking clear questions
  'aie-w02-l04.2': ph(ai([], { typed: 'Write a WhatsApp advert for my tomatoes', hl: 'box', top: tag('This is a prompt') })),
  'aie-w02-l04.3': ph(ai([], { typed: 'advert', hl: 'send' }), [/guess/i, ai([['me', 'advert'], ['ai', 'An advert is a message that tells people about a product or service. Adverts can be on radio, TV, posters or online. A good advert should be clear and…'], ['note', warn('Boring and general')]])]),
  'aie-w02-l04.4': pl(tcf(1)),
  'aie-w02-l04.5': pl(tcf(2)),
  'aie-w02-l04.6': pl(tcf(3)),
  'aie-w02-l04.7': ph(ai([['me', 'Write a WhatsApp advert for my tomato stall in Ogwedhi, 50 shillings a kilo, fresh every morning. 3 short lines, friendly.'], ['ai', 'Fresh tomatoes every morning in Ogwedhi!<br>Only 50 shillings a kilo.<br>Come early, they go fast!'], ['note', tag('Fits exactly', '#d9eedf', GREEN)]])),
  // ---------------------------------------------------------------- w02 l05 follow-ups
  'aie-w02-l05.2': ph(ai([['me', 'What is a chama?'], ['ai', 'A chama is an informal savings group, common in Kenya, where members meet regularly, contribute money to a shared pool, and take turns receiving it, invest together, or lend to each other at agreed interest…']]), [/shorter/i, ai([['me', 'Make it shorter'], ['ai', 'A chama is a savings group.<br>Members pay in every month.<br>Each takes a turn to receive the money.']])]),
  'aie-w02-l05.3': ph(ai([['me', 'What is loan interest?'], ['ai', 'Interest is the remuneration accruing to a lender, computed on the outstanding principal…']]), [/simply/i, ai([['me', 'Explain it more simply'], ['ai', 'Interest is the extra money you pay for borrowing money.']])]),
  'aie-w02-l05.4': ph(ai([['me', 'Give me an example from a Kenyan village'], ['ai', 'Akinyi borrows 1,000 shillings for her chapati stall. She pays back 1,100. The extra 100 is the interest.']])),
  'aie-w02-l05.5': ph(ai([['me', 'Put it in a table'], ['ai', table([['Borrowed', '1,000'], ['Paid back', '1,100'], ['Interest', '100']], [3], 14)]])),
  'aie-w02-l05.6': ph(ai([['ai', 'A chapati costs 50 shillings.'], ['me', 'The price is 60. Fix it.']]), [/fix/i, ai([['ai', 'A chapati costs 50 shillings.'], ['me', 'The price is 60. Fix it.'], ['ai', `Sorry! A chapati costs ${hl('60')} shillings.`]])]),
  'aie-w02-l05.7': ph(ai([['me', 'I sell chapati at the market.'], ['ai', 'Great! How can I help?'], ['me', 'Write an advert for it.'], ['ai', 'Hot, soft chapati at the market, every day!'], ['note', tag('It remembers: chapati')]])),
  // ---------------------------------------------------------------- w02 l06 Swahili, voice, photos
  'aie-w02-l06.2': ph(ai([['me', 'Ninawezaje kuhifadhi maziwa bila friji?'], ['ai', 'Chemsha maziwa, kisha yaweke mahali pa baridi na uyafunike vizuri.']])),
  'aie-w02-l06.3': pl(pair(S('Chemsha maziwa, kisha yaweke mahali pa baridi.', 24), S('Boil the milk, then keep it in a cool place, covered.', 24), { heads: ['Kiswahili', 'English'] }) + board(tag('Important? Compare both'))),
  'aie-w02-l06.4': ph(ai([], { hl: 'mic' }), [/speak/i, ai([], { hl: 'mic', typed: `<span style="color:${AMBER};font-weight:800;letter-spacing:-1px">ılıllılıılllıılı</span> Listening…` })]),
  'aie-w02-l06.5': ph(ai([], { hl: 'plus' }), [/maths/i, ai([['me', `<div style="background:#fff;border:1px solid #ddd;border-radius:6px;padding:8px;font:700 20px Fraunces,serif;text-align:center">3x + 5 = 20</div>Explain step by step`]])], [/step/i, ai([['me', `<div style="background:#fff;border:1px solid #ddd;border-radius:6px;padding:4px;font:700 16px Fraunces,serif;text-align:center">3x + 5 = 20</div>`], ['ai', '1. Take away 5: 3x = 15<br>2. Divide by 3: x = 5']])]),
  'aie-w02-l06.6': pl(board(nogo(['Photos of ID cards', 'Photos of bank cards', 'People who haven’t agreed']))),
  'aie-w02-l06.7': pl(board(bars([['Text', 0.03, GREEN], ['Voice', 0.45], ['Photos', 0.8, AMBER]])), [/wi-fi/i, board(bars([['Text', 0.03, GREEN], ['Voice', 0.45], ['Photos', 0.8, AMBER]]) + tag('Use Wi-Fi at the hub', '#d9eedf', GREEN))]),
  // ---------------------------------------------------------------- w03 l07 learning with AI
  'aie-w03-l07.2': ph(ai([['me', 'Can you explain fractions again?'], ['ai', 'Of course! Think of a chapati cut into 4 equal pieces. One piece is one quarter.'], ['me', 'Once more, please'], ['ai', 'No problem! Let’s try with 2 pieces…']], { top: tag('11:40 pm') })),
  'aie-w03-l07.3': ph(ai([['me', 'Explain long division step by step, with an example'], ['ai', '84 ÷ 4<br>1. 8 ÷ 4 = 2<br>2. 4 ÷ 4 = 1<br>Answer: 21']])),
  'aie-w03-l07.4': ph(ai([['me', 'Quiz me with 5 questions, and wait for my answers'], ['ai', 'Question 1: What is 3/4 of 20?']]), ai([['ai', 'Question 1: What is 3/4 of 20?'], ['me', '15'], ['ai', 'Correct! Question 2: What is 1/2 of 18?']])),
  'aie-w03-l07.5': ph(ai([['me', 'My answer: 7 × 8 = 54. What did I get wrong? Don’t rewrite it.'], ['ai', 'Check 7 × 8 again. Count in 8s: 8, 16, 24… What do you get?']])),
  'aie-w03-l07.6': cmp(['Copying AI’s work', board(L('Homework', 30) + S(`${no('An answer pasted from AI')}`, 24))], ['Your own work', board(L('Homework', 30) + S('My answer, in my words', 24))]),
  'aie-w03-l07.7': cards([['book', 'School rules', /rules/i], ['person', 'Ask your teacher', /teacher/i]]),
  // ---------------------------------------------------------------- w03 l08 health and farming
  'aie-w03-l08.2': cards([['chat', 'Explains words', /understand/i], ['heart', 'Can’t examine you', /examine/i], ['leaf', 'or your crops', /crops/i]]),
  'aie-w03-l08.3': ph(ai([['me', 'What does blood pressure mean?'], ['ai', 'Blood pressure is how hard your blood pushes on the walls of your blood vessels. A nurse measures it with a cuff on your arm.']])),
  'aie-w03-l08.4': ph(ai([['me', 'I’m going to the clinic about headaches. What should I ask the doctor?'], ['ai', '1. What might be causing them?<br>2. Do I need a test?<br>3. When should I come back?']])),
  'aie-w03-l08.5': ph(ai([['me', 'How do farmers prevent armyworm in maize?'], ['ai', 'Check the leaves often, plant early, and remove eggs by hand. Ask your extension officer which treatment is approved.']]), [/extension/i, ai([['me', 'How do farmers prevent armyworm in maize?'], ['ai', 'Check the leaves often, plant early, and remove eggs by hand.'], ['note', warn('Sick crops or animals? See an extension officer or a vet.')]])]),
  'aie-w03-l08.6': cmp(['Never: “AI said stop it”', board(L('AI: “You can stop your tablets.”', 26))], ['Ask a health worker', board(L('Health worker or pharmacist', 28) + S('They know your body and your medicine.', 22))]),
  'aie-w03-l08.7': pl(board(L('Emergency? Don’t chat with AI.', 40) + `<div style="display:flex;gap:24px;justify-content:center;margin-top:16px">${[['Kenya', '999 or 112'], ['Rwanda', '912']].map(([c, n]) => `<div style="background:#fff;border:4px solid ${RED};border-radius:20px;padding:14px 30px"><div style="font:700 22px Inter,sans-serif;color:#5d5548">${c}</div><div style="font:800 46px Inter,sans-serif;color:${RED}">${n}</div></div>`).join('')}</div>` + S('Or go to the nearest health facility.', 24))),
  // ---------------------------------------------------------------- w03 l09 planning
  'aie-w03-l09.2': ph(plan([['Day', 'Plan'], ['Mon', 'Study 7–8 pm'], ['Tue', 'Market'], ['Wed', 'Study 7–8 pm']], { title: 'AI’s first draft' }), [/final/i, plan([['Day', 'Plan'], ['Mon', 'Study 5–6 am'], ['Tue', 'Market'], ['Wed', 'Study 5–6 am']], { title: 'My plan', lit: [1, 3] })]),
  'aie-w03-l09.3': ph(ai([], { typed: 'I earn 6,000 a week. Rent 1,500, food 2,000, transport 800. Make a budget table.', hl: 'box' }), [/table/i, ai([['ai', table([['Rent', '1,500'], ['Food', '2,000'], ['Transport', '800'], ['Savings', '700'], ['Other', '1,000'], ['Total', '6,000']], [5], 13)]])]),
  'aie-w03-l09.4': pl(board(table([['Time', 'Mon–Fri'], ['6–9 am', 'Farm work'], ['9 am–3 pm', 'School'], ['4–5 pm', 'Chores'], ['7–8 pm', 'Study']], [4], 26))),
  'aie-w03-l09.5': cards([['plate', 'Sukuma wiki and ugali', /local/i], ['plate', 'Beans and rice', /cheap/i], ['plate', 'Eggs with omena', /healthy/i]]),
  'aie-w03-l09.6': pl(sum(['1,500 + 2,000 + 800', '+ 700 + 1,000'], 40), [/calculator/i, sum(['1,500 + 2,000 + 800', '+ 700 + 1,000', ok('= 6,000 ✓')], 40)]),
  'aie-w03-l09.7': ph(plan([['Day', 'Plan'], ['Sat', 'Study 2–4 pm'], ['Sun', 'Church, rest']], { title: 'My plan' }), [/change/i, plan([['Day', 'Plan'], ['Sat', `${no('Study 2–4 pm')} Study 7–9 am`], ['Sun', 'Church, rest']], { title: 'My plan', lit: [1] })]),
  // ---------------------------------------------------------------- w04 l10 CVs and letters
  'aie-w04-l10.2': ph(doc('Draft', `<div style="color:#9a9282">otieno… school 2023… worked at shop… good with people…</div>`), [/final/i, cv()]),
  'aie-w04-l10.3': pl(board(`<div style="text-align:left;display:inline-block;background:#fff;border:3px solid #eadcc3;border-radius:18px;padding:16px 26px;font:600 24px/1.6 Inter,sans-serif">School: Ogwedhi Secondary, 2023<br>Job: shop assistant, 2024<br>Volunteer: choir secretary<br>Skills: mobile money, record keeping</div>` + S('My real facts → a one-page CV', 24))),
  'aie-w04-l10.4': ph(doc('Letter', `To: Chief Owino<br><br>Dear Chief Owino,<br><br>I am writing to ask for permission to use the community hall for a youth meeting on Saturday afternoon. We will leave it clean.<br><br>Yours faithfully,<br>Otieno Ouma`)),
  'aie-w04-l10.5': ph(cv({ fake: true }), [/delete/i, cv({ fake: 'cross' })]),
  'aie-w04-l10.6': ph(cv({ fancy: true }), [/change/i, cv({ fancy: 'fixed' })]),
  'aie-w04-l10.7': ph(cv({ hlPhone: true })),
  // ---------------------------------------------------------------- w04 l11 small business
  'aie-w04-l11.2': ph(ai([['me', 'I have 3,000 shillings and live near Ogwedhi matatu stage. Give me 5 business ideas.'], ['ai', '1. Tea and mandazi for travellers<br>2. Phone charging point<br>3. Boiled eggs<br>4. Fruit stand<br>5. Shoe shining']])),
  'aie-w04-l11.3': pl(board(chips(['Tea and mandazi', 'Phone charging', 'Fruit stand'], 3, 28)), [/judge/i, board(`<div style="display:flex;gap:14px;justify-content:center">${['Tea and mandazi', 'Phone charging', 'Fruit stand'].map((t, i) => `<span style="font:700 28px Inter,sans-serif;padding:12px 20px;border-radius:14px;border:3px solid ${i ? '#eadcc3' : GOLD};background:${i ? '#fff' : '#fdf0d8'};opacity:${i ? 0.35 : 1}">${t}</span>`).join('')}</div>` + S('You know your customers best', 26))]),
  'aie-w04-l11.4': ph(wa('My status', [['me', '<b>Akinyi Tailoring</b><br>School uniforms ready in 3 days. Repairs from 50 shillings. Next to the market.']], { sub: 'Just now' }), [/swahili/i, wa('My status', [['me', '<b>Akinyi Tailoring</b><br>Sare za shule tayari kwa siku 3. Marekebisho kuanzia shilingi 50.']], { sub: 'Just now' })]),
  'aie-w04-l11.5': pl(board(['Uniforms ready in 3 days!', 'Your repairs, done with care.', 'Near the market, open every day.'].map((t, i) => `<div style="font:600 26px Inter,sans-serif;background:#fff;border:3px solid #eadcc3;border-radius:14px;padding:10px 18px;margin:10px auto;max-width:640px">Advert ${i + 1}: ${t}</div>`).join('')), [/pick/i, board(['Uniforms ready in 3 days!', 'Your repairs, done with care.', 'Near the market, open every day.'].map((t, i) => `<div style="font:600 26px Inter,sans-serif;background:#fff;border:3px solid ${i === 1 ? '#eadcc3' : GOLD};border-radius:14px;padding:10px 18px;margin:10px auto;max-width:640px">Advert ${i + 1}: ${i === 1 ? t : hl(t)}</div>`).join(''))]),
  'aie-w04-l11.6': ph(wa('Mama Atieno', [['them', 'My dress was not ready on Friday!'], ['me', 'I’m so sorry, Mama Atieno. Your dress is ready now, and your next repair is free. Thank you for your patience.']])),
  'aie-w04-l11.7': cards([['people', 'Talk to customers', /talk/i], ['shop', 'Test small', /real/i], ['coin', 'Then spend', /spend/i]]),
  // ---------------------------------------------------------------- w04 l12 numbers
  'aie-w04-l12.2': pl(board(L('Profit = selling − buying', 52) + S('e.g. a tray of eggs', 26))),
  'aie-w04-l12.3': pl(board(table([['Date', 'Item', 'Qty', 'Price', 'Total'], ['3 Mar', 'Eggs', '12', '15', '180'], ['3 Mar', 'Bread', '4', '60', '240'], ['3 Mar', 'Soap', '2', '50', '100']], [], 25))),
  'aie-w04-l12.4': ph(ai([['me', 'I sold 90 eggs at 70 each. I paid 4,500. What is my profit?'], ['ai', `90 × 70 = ${hl(no('6,400'))}<br>Profit: 6,400 − 4,500 = 1,900`], ['note', warn('Look again: 90 × 70?')]])),
  'aie-w04-l12.5': pl(sum(['90 × 70 = ' + ok('6,300 ✓')]), [/profit/i, sum(['90 × 70 = ' + ok('6,300 ✓'), '6,300 − 4,500 = ' + ok('1,800'), S(`not ${no('1,900')}`, 30)])]),
  'aie-w04-l12.6': ph(ai([['me', 'Show your working'], ['ai', `1. 90 × 70 = ${hl('6,300')}<br>2. 6,300 − 4,500 = 1,800`]])),
  'aie-w04-l12.7': ph(money('Send money', field('Amount', '6,300') + btns('Cancel', 'Send')), [/check/i, money('Send money', field('Amount', '6,300') + tag('Check first') + btns('Cancel', 'Send'))]),
  // ---------------------------------------------------------------- w05 l13 checking facts
  'aie-w05-l13.2': ph(ai([['me', 'When did Kenya become independent?'], ['ai', `Kenya became independent in ${hl('1965')}.`]]), [/wrong/i, ai([['me', 'When did Kenya become independent?'], ['ai', `Kenya became independent in ${hl(no('1965'))}.`], ['note', warn('Sounds sure. It’s wrong: 1963.')]])]),
  'aie-w05-l13.3': ph(ai([['me', 'Is there a study about this?'], ['ai', 'Yes: read www.kenya-farm-report.example/maize-2019']]), [/hallucination/i, ai([['ai', `Yes: read ${no('www.kenya-farm-report.example/maize-2019')}`], ['note', warn('Invented. This is a hallucination.')]])]),
  'aie-w05-l13.4': cards([['calendar', 'Dates', /dates/i], ['coin', 'Numbers', /numbers/i], ['person', 'Names', /names/i], ['news', 'Recent news', /news/i]]),
  'aie-w05-l13.5': ph(ai([['me', 'Where does this information come from?'], ['ai', 'From the Kenya National Bureau of Statistics: knbs.or.ke']]), [/check/i, ai([['me', 'Where does this information come from?'], ['ai', 'From the Kenya National Bureau of Statistics: knbs.or.ke'], ['note', tag('Now check it yourself')]])]),
  'aie-w05-l13.6': pl(board(chips(['.go.ke government', '.gov.rw government', '.ac.ke schools', 'known news'], 4, 28))),
  'aie-w05-l13.7': cards([['book', 'Teacher', /teacher/i], ['heart', 'Health worker', /knows/i], ['people', 'Chief', /chief|agree/i]]),
  // ---------------------------------------------------------------- w05 l14 fakes
  'aie-w05-l14.2': pl(pair(board(`<div style="display:flex;justify-content:center">${'<svg viewBox="0 0 100 100" width="150"><circle cx="50" cy="40" r="26" fill="#8a5a34"/><path d="M14 100 Q14 70 50 70 Q86 70 86 100Z" fill="#E8A93C"/></svg>'}</div>`), board(`<div style="display:flex;justify-content:center">${'<svg viewBox="0 0 100 100" width="150"><circle cx="50" cy="40" r="26" fill="#8a5a34"/><path d="M14 100 Q14 70 50 70 Q86 70 86 100Z" fill="#E8A93C"/></svg>'}</div>`), { heads: ['Real photo', 'Made by AI'], colors: [GREEN, RED] })),
  'aie-w05-l14.3': ph(scr(bar('Videos') + `<div style="flex:1;padding:10px"><div style="height:150px;border-radius:12px;background:#2a2620;position:relative;overflow:hidden"><div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.06) 0 3px,transparent 3px 7px)"></div><div style="position:absolute;bottom:8px;left:8px;right:8px;color:#fff;font-weight:800;font-size:13px">BREAKING: leader says shocking things</div></div>${warn('Real, or made by AI?')}</div>`)),
  'aie-w05-l14.4': ph(call('+254 7XX XXX 210', 'Unknown number', '“Mum, it’s me! I’m in trouble. Send 5,000 now!”', { warn: 'A cloned voice?' })),
  'aie-w05-l14.5': cards([['eye', 'Strange hands', /hands/i], ['photo', 'Blurry background', /blurry/i], ['chat', 'Lips don’t match', /lips/i], ['heart', 'Very angry or scared?', /angry/i]]),
  'aie-w05-l14.6': ph(wa('Family group', [['them', 'SHOCKING video! Share before they delete it!!']], { typed: 'Share' }), [/check/i, scr(bar('Trusted news') + `<div style="flex:1;padding:12px;font-size:14px"><div style="font:700 18px Fraunces,serif">No, the leader did not say this</div><div style="color:#5d5548;margin-top:6px">The video was made with AI, say fact-checkers.</div></div>`)]),
  'aie-w05-l14.7': ph(call('Mum', 'Calling saved number…', '', {}), [/know/i, call('Mum', 'Calling saved number…', '“Hello? I’m fine, I’m at home!”')]),
  // ---------------------------------------------------------------- w05 l15 bias
  'aie-w05-l15.2': pl(board(S('Where AI’s text comes from', 26) + bars([['English', 0.9], ['Kiswahili', 0.05, AMBER], ['Kinyarwanda', 0.02, AMBER], ['Dholuo', 0.01, AMBER]]))),
  'aie-w05-l15.3': pl(board(L('“Show me a doctor”', 40) + `<div style="display:flex;gap:14px;justify-content:center">${[0, 1, 2, 3].map(() => '<svg viewBox="0 0 100 120" width="90"><circle cx="50" cy="34" r="22" fill="#8a5a34"/><path d="M28 30 Q30 10 50 11 Q70 10 72 30 Q62 20 50 21 Q38 20 28 30Z" fill="#2a1d12"/><path d="M12 120 Q12 64 50 64 Q88 64 88 120Z" fill="#fff" stroke="#17140F" stroke-width="4"/></svg>').join('')}</div>` + S('Only men', 24)), [/doctor/i, board(L('“Show me a doctor”', 40) + `<div style="display:flex;gap:14px;justify-content:center">${[0, 1, 2, 3].map((i) => `<svg viewBox="0 0 100 120" width="90">${i % 2 ? '<path d="M26 40 Q26 8 50 8 Q74 8 74 40 L76 70 Q50 76 24 70Z" fill="#2a1d12"/>' : ''}<circle cx="50" cy="34" r="22" fill="${['#8a5a34', '#6b4226', '#a0693f', '#5b3a22'][i]}"/>${i % 2 ? '' : '<path d="M28 30 Q30 10 50 11 Q70 10 72 30 Q62 20 50 21 Q38 20 28 30Z" fill="#2a1d12"/>'}<path d="M12 120 Q12 64 50 64 Q88 64 88 120Z" fill="#fff" stroke="#17140F" stroke-width="4"/></svg>`).join('')}</div>` + S('Women and men', 24, `color:${GREEN}`))]),
  'aie-w05-l15.4': ph(ai([['me', 'How can I save money?'], ['ai', `Drive your ${hl('car')} less, cancel ${hl('subscriptions')}, and use your ${hl('bank app')}.`], ['note', warn('Does this fit you?')]])),
  'aie-w05-l15.5': pl(board(L('Is this fair?', 56) + L('Does it fit people like me?', 46))),
  'aie-w05-l15.6': ph(ai([['me', 'Give examples from rural Kenya. Include women and men.'], ['ai', 'Join a chama with neighbours. Save a little on mobile money every market day. Mama Achieng saves 50 a day; Baba Otieno sells extra maize.']])),
  'aie-w05-l15.7': cards([['people', 'People decide', /people/i], ['briefcase', 'Who to hire', /hire/i], ['coin', 'Who gets a loan', /loan/i]]),
  // ---------------------------------------------------------------- w06 l16 privacy
  'aie-w06-l16.2': flow([['phone', 'Your message'], ['server', 'The company’s computers']], ['sent and stored']),
  'aie-w06-l16.3': cards([['key', 'PINs and passwords', /pins/i], ['chat', 'Codes', /codes/i], ['id', 'ID numbers', /id/i], ['card', 'Bank and card numbers', /bank/i]]),
  'aie-w06-l16.4': ph(ai([], { typed: `My friend ${hl('Akinyi, 0712 345 678')}, has ${hl('HIV')}. How can I help her?`, hl: 'box' }), [/private/i, ai([], { typed: `My friend ${blur('Akinyi, 0712 345 678')}, has ${blur('HIV')}. How can I help her?`, hl: 'box' })]),
  'aie-w06-l16.5': ph(ai([], { typed: `My friend ${blur('Akinyi, 0712 345 678')}, has ${blur('HIV')}. How can I help her?` }), [/general/i, ai([], { typed: 'How can I support a friend with a long-term illness?', hl: 'box' })]),
  'aie-w06-l16.6': ph(list('Data controls', [['Chat history', true, true], ['Use my chats to improve the AI', true]]), [/training/i, list('Data controls', [['Chat history', false], ['Use my chats to improve the AI', false, true]])]),
  'aie-w06-l16.7': ph(ai([], { typed: 'Here is my bank PIN so you can check…', hl: 'send', top: warn('Okay if a stranger read this?') })),
  // ---------------------------------------------------------------- w06 l17 honesty
  'aie-w06-l17.2': cards([['book', 'School', /school/i], ['briefcase', 'Job', /job/i], ['star', 'Competition', /competition/i]]),
  'aie-w06-l17.3': ph(doc('My essay', `<div style="color:#5d5548">…and that is why our village needs a clean water point.</div><div style="margin-top:16px;padding:8px;border-left:4px solid ${GOLD};background:#fdf0d8;font-size:13px">Note: I used AI to help organise my ideas. The writing is mine.</div>`)),
  'aie-w06-l17.4': ph(wa('Youth group', [['me', 'Meeting moved to Sunday 3 pm!<div style="font-size:11px;color:#5d5548;margin-top:4px">Sent by: you</div>']]), [/responsible/i, wa('Youth group', [['me', 'Meeting moved to Sunday 3 pm!<div style="font-size:11px;color:#5d5548;margin-top:4px">Sent by: you</div>'], ['them', tag('You’re responsible, even if AI wrote it')]])]),
  'aie-w06-l17.5': pl(board(nogo(['Fake photos of other people', 'Fake 5-star reviews']))),
  'aie-w06-l17.6': cmp(['An AI copy, signed as yours', board(L('“My painting”', 30) + S('copied from an artist', 22))], ['Your own work, or credit them', board(L('“Style inspired by Mary W.”', 28) + S('and your own ideas', 22))]),
  'aie-w06-l17.7': ph(doc('My plan', `<div style="color:#9a9282">AI ideas: clean-up day, posters…</div><div style="margin-top:12px;font-weight:700;color:${AMBER}">My idea: ask the chief to speak at the start, and use our choir to bring people.</div>`)),
  // ---------------------------------------------------------------- w06 l18 your future
  'aie-w06-l18.2': cards([['leaf', 'Farmer', /changing/i], ['shop', 'Shopkeeper', /faster/i], ['heart', 'Nurse', /tasks/i], ['star', 'New jobs', /new/i]]),
  'aie-w06-l18.3': cards([['pen', 'Tailor: better adverts', /tailor/i], ['leaf', 'Farmer: new methods', /farmer/i], ['book', 'Student: smarter study', /student/i]]),
  'aie-w06-l18.4': cards([['chat', 'Ask good questions', /asking/i], ['check', 'Check answers', /checking/i]]),
  'aie-w06-l18.5': cards([['bulb', 'Creativity', /creativity/i], ['people', 'Teamwork', /teamwork/i], ['heart', 'Care', /caring/i]]),
  'aie-w06-l18.6': pl(board(`<svg viewBox="0 0 600 260" width="600"><rect x="0" y="0" width="600" height="260" rx="20" fill="#eef0e6"/><path d="M0 130 H600 M300 0 V260" stroke="#fff" stroke-width="18"/>${[[120, 70, 1], [470, 60, 1], [180, 200, 0], [430, 190, 1]].map(([x, y, w]) => `<g transform="translate(${x} ${y})"><path d="M0 -26 C14 -8 18 2 18 10 a18 18 0 0 1 -36 0 c0 -8 4 -18 18 -36Z" fill="${w ? '#4a90d9' : '#b9ad98'}" stroke="#17140F" stroke-width="3"/>${w ? '' : `<path d="M-14 -14 L14 18 M14 -14 L-14 18" stroke="${RED}" stroke-width="5"/>`}</g>`).join('')}</svg>` + S('Water points: 3 working, 1 broken', 26))),
  'aie-w06-l18.7': cards([['chat', 'English', /english/i], ['globe', 'Web basics', /web/i], ['code', 'Python basics', /python/i]]),
  // ---------------------------------------------------------------- w07 l19 wrap-up
  'aie-w07-l19.2': cards([['bulb', 'Meet AI', /what/i], ['chat', 'Ask well', /ask/i], ['shop', 'Use it', /life/i], ['eye', 'Think', /critically/i], ['lock', 'Stay safe', /safe/i]]),
  'aie-w07-l19.3': cards([['shop', 'Business', /project/i], ['book', 'Exam', /choose/i], ['calendar', 'Event', /real/i], ['star', 'Your own idea', /help/i]]),
  'aie-w07-l19.4': cards([['chat', 'Clear', /clear/i], ['check', 'Checked', /check/i], ['lock', 'Private', /privacy/i], ['pen', 'Honest', /voice/i]], { fix: true }),
};
