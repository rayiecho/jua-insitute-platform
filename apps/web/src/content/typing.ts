/**
 * The Jua typing course: required for every learner. Ten short stages, from the home row to real
 * messages, then a 1-minute typing test. Each stage passes at its speed with 90% of letters right.
 * Examples are from daily life in Kenya and Rwanda (towns, M-Pesa and MoMo, CVs, emails).
 */
export type TypingStage = { n: number; title: string; keys: string; tip: string; wpm: number; drills: string[] };

export const ACCURACY_TO_PASS = 90;
export const FINAL_WPM = 25;
export const FINAL_SECONDS = 60;

export const TYPING_STAGES: TypingStage[] = [
  {
    n: 1,
    title: 'The home row',
    keys: 'a s d f   j k l ;',
    tip: 'Put your left fingers on A S D F and your right fingers on J K L ;. Feel the small bumps on F and J: they keep your hands in place without looking.',
    wpm: 8,
    drills: ['asdf jkl; asdf jkl; asdf jkl;', 'aa ss dd ff jj kk ll ;; aa ss dd ff', 'fj dk sl a; fj dk sl a; fj dk sl a;'],
  },
  {
    n: 2,
    title: 'Home row words',
    keys: 'a s d f g h j k l',
    tip: 'G and H are pressed by your pointing fingers. Use your thumb for the space bar, and keep your eyes on the screen.',
    wpm: 10,
    drills: ['as sad dad lad fall ask flask hall', 'a lad has a glass; dad asks; all glad', 'flag half shall gash dash lash hash'],
  },
  {
    n: 3,
    title: 'The top row',
    keys: 'q w e r t y u i o p',
    tip: 'Reach up from the home row, then come straight back. Each finger presses the key above its home key.',
    wpm: 12,
    drills: ['we are here to type with our fingers', 'the tree is tall; your tea is hot', 'quiet power; write your story; try it'],
  },
  {
    n: 4,
    title: 'The bottom row',
    keys: 'z x c v b n m , .',
    tip: 'Reach down from the home row. The comma and the full stop are pressed by your right middle and ring fingers.',
    wpm: 12,
    drills: ['come back next month, bring the van.', 'my mum can buy maize and beans.', 'six boxes of bananas came by bus.'],
  },
  {
    n: 5,
    title: 'Capital letters',
    keys: 'Shift',
    tip: 'Hold Shift with the little finger of the OTHER hand, then press the letter. For K, hold the left Shift; for A, the right Shift.',
    wpm: 12,
    drills: ['Kisumu Nairobi Kigali Huye Migori Ogwedhi', 'Amina Juma Kevin Grace Eric Aline', 'Jua Institute in Kenya and Rwanda'],
  },
  {
    n: 6,
    title: 'Numbers',
    keys: '1 2 3 4 5 6 7 8 9 0',
    tip: 'Reach up two rows from the home row. Phone numbers and amounts must be exactly right: check them before you press Enter.',
    wpm: 10,
    drills: ['0712 345 678 and 0788 123 456', 'KSh 1500 for 3 kg of sugar', 'Class 2 starts at 10 on 15 January 2027'],
  },
  {
    n: 7,
    title: 'Punctuation and email addresses',
    keys: ', . ? ! \' @ ( ) -',
    tip: 'The @ in an email address is Shift + 2 on most keyboards. A question ends with ? and needs Shift too.',
    wpm: 10,
    drills: ["Hello, how are you? I'm fine, thank you!", 'Email: amina.otieno@gmail.com (work)', 'Can we meet on Friday - at 2 pm?'],
  },
  {
    n: 8,
    title: 'Common words',
    keys: 'all keys',
    tip: 'These are the words you type most. Type them smoothly, without stopping between letters.',
    wpm: 18,
    drills: ['the and to of in is you that it for was on', 'are with as his they be at one have this from', 'had by word but not what all were we when your can'],
  },
  {
    n: 9,
    title: 'Sentences',
    keys: 'all keys',
    tip: 'Keep a steady rhythm. If you make a mistake, keep going: accuracy counts more than racing.',
    wpm: 20,
    drills: ['I would like to apply for the job of shop assistant.', 'Please send the money by M-Pesa before Friday evening.', 'Our group meets every Saturday at the hub in Ogwedhi.'],
  },
  {
    n: 10,
    title: 'Real messages',
    keys: 'all keys',
    tip: 'Real work mixes letters, numbers and punctuation. Copy exactly, like you would for a customer or an employer.',
    wpm: 22,
    drills: [
      'Dear Mr Otieno, thank you for the interview on Monday. I look forward to hearing from you.',
      'QWE4R5T6Y7 Confirmed. Ksh500.00 sent to JANE AKINYI 0712345678 on 14/1/27 at 3:45 PM.',
      'Skills: typing 25 words a minute, Google Docs and Sheets, customer service, English and Kiswahili.',
    ],
  },
];

/** The 1-minute typing test: these passages, one after the other, for one minute. */
export const FINAL_TEST = [
  'Good morning, Madam Wanjiru. My name is Peter and I am writing to ask about the job of shop assistant at your store in Kisumu.',
  'I finished secondary school in 2024. Since then I have helped my mother run her shop, where I keep the sales book and serve customers every day.',
  'I can type, use Google Docs and Sheets, and send and receive money by M-Pesa. I am honest, I come on time, and I learn fast.',
  'I am free for an interview any day next week. You can call me on 0712 345 678 or write to peter.ochieng@gmail.com. Thank you.',
];

/** Words a minute and % of letters right, from what was typed against the target. */
export function typingScore(target: string, typed: string, seconds: number) {
  const len = Math.min(target.length, typed.length);
  let right = 0;
  for (let i = 0; i < len; i++) if (typed[i] === target[i]) right++;
  const accuracy = typed.length ? Math.round((right / Math.max(typed.length, 1)) * 100) : 0;
  const wpm = seconds > 0 ? Math.round(right / 5 / (seconds / 60)) : 0;
  return { wpm, accuracy };
}
