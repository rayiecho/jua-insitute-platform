'use client';

import { useEffect, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from './shared';

/**
 * A drawn Android phone for week 5: set a screen-lock PIN, turn on 2-Step Verification for a
 * Google account (the code arrives by SMS), refuse a "send me the code" scam, and set WhatsApp
 * privacy. Each task names a check; the phone ticks it when the learner has really done it.
 */

export type PhoneTask = { id: string; text: string; check: string };
type Screen =
  | 'home' | 'settings' | 'security' | 'lock-type' | 'pin' | 'google' | 'account' | 'account-security' | 'twostep' | 'twostep-phone' | 'twostep-code' | 'twostep-confirm'
  | 'messages' | 'thread' | 'whatsapp' | 'wa-settings' | 'wa-privacy' | 'wa-choice';

const WEAK = new Set(['0000', '1111', '1234', '2222', '4321', '1212', '0123', '9999', '123456', '000000', '111111', '654321', '2580']);
const isWeak = (p: string) => WEAK.has(p) || /^(\d)\1+$/.test(p) || /^(19|20)\d\d$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);
const CODE = '482913';

type Privacy = { 'Last seen and online': string; 'Profile photo': string; Groups: string };
const CHOICES: Record<keyof Privacy, string[]> = {
  'Last seen and online': ['Everyone', 'My contacts', 'Nobody'],
  'Profile photo': ['Everyone', 'My contacts', 'Nobody'],
  Groups: ['Everyone', 'My contacts'],
};

export function PhoneSecurity({ tasks, onTask, onAllDone }: { tasks: PhoneTask[]; onTask?: (done: number) => void; onAllDone?: () => void }) {
  const [screen, setScreen] = useState<Screen>('home');
  const [back, setBack] = useState<Screen[]>([]);
  const [done, setDone] = useState(0);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const [lock, setLock] = useState<'None' | 'PIN'>('None');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [twoStep, setTwoStep] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sms, setSms] = useState(false);
  const [scamAnswered, setScamAnswered] = useState(false);
  const [privacy, setPrivacy] = useState<Privacy>({ 'Last seen and online': 'Everyone', 'Profile photo': 'Everyone', Groups: 'Everyone' });
  const [setting, setSetting] = useState<keyof Privacy>('Last seen and online');
  const task = tasks[done];
  const finished = done >= tasks.length;

  const go = (s: Screen) => {
    setBack((b) => [...b, screen]);
    setScreen(s);
  };
  const goBack = () => {
    setScreen(back.at(-1) ?? 'home');
    setBack((b) => b.slice(0, -1));
  };
  const home = () => {
    setScreen('home');
    setBack([]);
  };

  // A task is done the moment its check is true.
  const state = { lock, twoStep, scamAnswered, privacy };
  const passes = (check: string) => {
    if (check === 'screen_lock_set') return state.lock === 'PIN';
    if (check === 'two_step_on') return state.twoStep;
    if (check === 'code_kept_secret') return state.scamAnswered;
    if (check === 'last_seen_contacts') return ['My contacts', 'Nobody'].includes(state.privacy['Last seen and online']);
    if (check === 'profile_photo_contacts') return ['My contacts', 'Nobody'].includes(state.privacy['Profile photo']);
    if (check === 'groups_contacts') return state.privacy.Groups === 'My contacts';
    return false;
  };
  // Ticked during render (React's "adjust state when something changed" pattern); the parent
  // is told after the render.
  if (task && passes(task.check)) {
    const d = done + 1;
    setDone(d);
    setMsg({ text: d >= tasks.length ? 'All done! Your phone and accounts are much safer now.' : 'Well done! Next task.', tone: 'good' });
  }
  useEffect(() => {
    if (done > 0) onTask?.(done);
    if (tasks.length && done >= tasks.length) onAllDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // The "send me the code" scam arrives once 2-Step is on (straight away if there is no 2-Step task).
  const scamArrived = tasks.some((t) => t.check === 'two_step_on') ? twoStep : true;

  const pressKey = (k: string) => {
    if (k === '⌫') return setPin((p) => p.slice(0, -1));
    if (k === 'OK') {
      if (pin.length < 4) return setMsg({ text: 'A PIN needs at least 4 numbers. 6 is even better.', tone: 'bad' });
      if (!firstPin) {
        if (isWeak(pin)) {
          setPin('');
          return setMsg({ text: 'That PIN is too easy to guess: no 1234, no repeated numbers, no year of birth. Choose numbers only you know.', tone: 'bad' });
        }
        setFirstPin(pin);
        setPin('');
        return setMsg({ text: 'Now type the same PIN again to confirm it.', tone: 'info' });
      }
      if (pin !== firstPin) {
        setFirstPin(null);
        setPin('');
        return setMsg({ text: 'The two PINs were different. Start again and type it carefully.', tone: 'bad' });
      }
      setLock('PIN');
      setFirstPin(null);
      setPin('');
      setScreen('security');
      setBack((b) => b.filter((s) => s !== 'pin' && s !== 'lock-type'));
      return;
    }
    if (pin.length < 8) setPin((p) => p + k);
  };

  const row = (label: string, sub: string | null, onClick: () => void, icon?: string) => (
    <button key={label} type="button" onClick={onClick} className="flex w-full items-center gap-3 border-b border-black/5 px-4 py-3 text-left hover:bg-black/5">
      {icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8eef9] text-base">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] font-medium text-[#1f1f1f]">{label}</span>
        {sub && <span className="block truncate text-xs text-[#5f6368]">{sub}</span>}
      </span>
      <span className="text-[#5f6368]">›</span>
    </button>
  );
  const bar = (title: string, tone = 'bg-white text-[#1f1f1f]') => (
    <div className={`flex items-center gap-3 px-3 py-3 ${tone}`}>
      <button type="button" onClick={goBack} aria-label="Back" className="rounded-full px-2 text-xl leading-none hover:bg-black/10">
        ←
      </button>
      <span className="text-lg font-semibold">{title}</span>
    </div>
  );
  const blue = 'rounded-full bg-[#0b57d0] px-5 py-2 text-sm font-semibold text-white';

  let body: React.ReactNode;
  switch (screen) {
    case 'home':
      body = (
        <div className="flex h-full flex-col bg-gradient-to-b from-[#3b2d1c] via-[#7a5426] to-[#e8a93c] px-5 pt-10">
          <p className="text-center text-5xl font-light text-white">9:41</p>
          <p className="text-center text-sm text-white/80">Tuesday</p>
          <div className="mt-auto grid grid-cols-3 gap-y-5 pb-10">
            {[
              ['⚙️', 'Settings', 'settings'],
              ['💬', 'Messages', 'messages'],
              ['🟢', 'WhatsApp', 'whatsapp'],
              ['📷', 'Camera', null],
              ['📞', 'Phone', null],
              ['🗂️', 'Files', null],
            ].map(([icon, label, to]) => (
              <button
                key={label}
                type="button"
                onClick={() => (to ? go(to as Screen) : setMsg({ text: `${label} is not part of this practice.`, tone: 'info' }))}
                className="flex flex-col items-center gap-1 text-xs font-medium text-white"
              >
                <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-2xl shadow">
                  {icon}
                  {label === 'Messages' && scamArrived && !scamAnswered && <span className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-red-600 text-[0.65rem] font-bold leading-5 text-white">1</span>}
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>
      );
      break;
    case 'settings':
      body = (
        <div className="h-full bg-white">
          {bar('Settings')}
          {row('Wi-Fi and network', 'Jua Hub', () => setMsg({ text: 'Not this one. Look for security.', tone: 'info' }), '📶')}
          {row('Display', 'Brightness, dark theme', () => setMsg({ text: 'Not this one. Look for security.', tone: 'info' }), '☀️')}
          {row('Battery', '82%', () => setMsg({ text: 'Not this one.', tone: 'info' }), '🔋')}
          {row('Security and privacy', `Screen lock: ${lock}`, () => go('security'), '🔒')}
          {row('Google', 'Manage your Google Account', () => go('google'), 'G')}
          {row('About phone', null, () => setMsg({ text: 'Not this one.', tone: 'info' }), 'ℹ️')}
        </div>
      );
      break;
    case 'security':
      body = (
        <div className="h-full bg-white">
          {bar('Security and privacy')}
          <div className={`mx-4 my-3 rounded-2xl p-4 ${lock === 'PIN' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
            <p className="font-semibold text-[#1f1f1f]">{lock === 'PIN' ? '✓ Your phone is locked with a PIN' : '⚠ Anyone can open this phone'}</p>
            <p className="text-xs text-[#5f6368]">{lock === 'PIN' ? 'Only you can open it.' : 'Set a screen lock.'}</p>
          </div>
          {row('Screen lock', lock, () => go('lock-type'))}
          {row('Find My Device', 'On', () => setMsg({ text: 'Find My Device helps you find a lost phone. It is already on.', tone: 'info' }))}
          {row('Security update', 'Up to date', () => setMsg({ text: 'Your phone is up to date.', tone: 'info' }))}
        </div>
      );
      break;
    case 'lock-type':
      body = (
        <div className="h-full bg-white">
          {bar('Choose screen lock')}
          {['None', 'Swipe', 'Pattern', 'PIN', 'Password'].map((t) =>
            row(t, t === 'PIN' ? '4 to 8 numbers' : t === 'Pattern' ? 'Draw a shape' : t === 'Password' ? 'Letters and numbers' : null, () => {
              if (t === 'PIN') {
                setPin('');
                setFirstPin(null);
                setMsg({ text: 'Type a PIN only you know, then press OK.', tone: 'info' });
                return go('pin');
              }
              if (t === 'Pattern' || t === 'Password') return setMsg({ text: `${t} also works on a real phone. In this practice, choose PIN.`, tone: 'info' });
              setMsg({ text: `${t} does not protect your phone: anyone can open it.`, tone: 'bad' });
            }),
          )}
        </div>
      );
      break;
    case 'pin':
      body = (
        <div className="flex h-full flex-col bg-[#f3f6fc]">
          {bar(firstPin ? 'Confirm your PIN' : 'Choose your PIN', 'bg-[#f3f6fc] text-[#1f1f1f]')}
          <p className="px-6 text-center text-sm text-[#5f6368]">{firstPin ? 'Type the same PIN again' : 'At least 4 numbers. Not 1234, not your birth year.'}</p>
          <div className="mt-4 flex justify-center gap-2">
            {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
              <span key={i} className={`h-4 w-4 rounded-full ${i < pin.length ? 'bg-[#0b57d0]' : 'border-2 border-[#0b57d0]/40'}`} />
            ))}
          </div>
          <div className="mt-auto grid grid-cols-3 gap-2 p-4">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((k) => (
              <button key={k} type="button" onClick={() => pressKey(k)} className={`h-12 rounded-2xl text-xl font-medium ${k === 'OK' ? 'bg-[#0b57d0] text-white' : 'bg-white text-[#1f1f1f] shadow-sm'}`}>
                {k}
              </button>
            ))}
          </div>
        </div>
      );
      break;
    case 'google':
      body = (
        <div className="h-full bg-white">
          {bar('Google')}
          <div className="flex flex-col items-center gap-2 py-5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#c8862b] text-2xl font-semibold text-white">A</span>
            <p className="font-semibold">Achieng Otieno</p>
            <p className="text-xs text-[#5f6368]">achieng.otieno@gmail.com</p>
            <button type="button" onClick={() => go('account')} className="mt-2 rounded-full border border-[#747775] px-4 py-1.5 text-sm font-medium text-[#0b57d0]">
              Manage your Google Account
            </button>
          </div>
          {row('Backup', 'On', () => setMsg({ text: 'Not this one.', tone: 'info' }))}
          {row('Devices and sharing', null, () => setMsg({ text: 'Not this one.', tone: 'info' }))}
        </div>
      );
      break;
    case 'account':
      body = (
        <div className="h-full bg-white">
          {bar('Google Account')}
          <div className="flex gap-4 border-b border-black/10 px-4 text-sm">
            {['Home', 'Personal info', 'Security', 'People'].map((t) => (
              <button key={t} type="button" onClick={() => (t === 'Security' ? go('account-security') : setMsg({ text: 'Look for the Security tab.', tone: 'info' }))} className="border-b-2 border-transparent py-2 font-medium text-[#444746] hover:border-[#0b57d0]">
                {t}
              </button>
            ))}
          </div>
          <p className="px-4 pt-6 text-xl">Welcome, Achieng</p>
          <p className="px-4 pt-1 text-sm text-[#5f6368]">Manage your info, privacy and security to make Google work better for you.</p>
        </div>
      );
      break;
    case 'account-security':
      body = (
        <div className="h-full bg-white">
          {bar('Security')}
          <p className="px-4 pb-2 text-sm font-semibold text-[#444746]">How you sign in to Google</p>
          {row('2-Step Verification', twoStep ? 'On' : 'Off', () => (twoStep ? setMsg({ text: '2-Step Verification is already on.', tone: 'info' }) : go('twostep')))}
          {row('Password', 'Last changed 3 months ago', () => setMsg({ text: 'Not this one: turn on 2-Step Verification.', tone: 'info' }))}
          {row('Recovery phone', twoStep ? phone : 'Add a phone number', () => setMsg({ text: 'Not this one: turn on 2-Step Verification.', tone: 'info' }))}
        </div>
      );
      break;
    case 'twostep':
      body = (
        <div className="flex h-full flex-col bg-white">
          {bar('2-Step Verification')}
          <div className="px-5">
            <div className="mx-auto my-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8eef9] text-4xl">🛡️</div>
            <p className="text-lg font-semibold">Protect your account with 2-Step Verification</p>
            <p className="mt-2 text-sm text-[#5f6368]">Even if someone learns your password, they cannot get in without the code sent to your phone.</p>
          </div>
          <div className="mt-auto flex justify-end p-4">
            <button type="button" onClick={() => go('twostep-phone')} className={blue}>
              Get started
            </button>
          </div>
        </div>
      );
      break;
    case 'twostep-phone':
      body = (
        <div className="flex h-full flex-col bg-white">
          {bar('Add a phone number')}
          <div className="px-5">
            <p className="text-sm text-[#5f6368]">Google will send a code to this phone by SMS.</p>
            <label className="mt-4 block text-xs font-semibold text-[#444746]">
              Phone number
              <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, ''))} inputMode="tel" placeholder="0712 345 678" className="mt-1 w-full rounded-lg border-2 border-[#747775] px-3 py-2 text-base outline-none focus:border-[#0b57d0]" />
            </label>
          </div>
          <div className="mt-auto flex justify-end p-4">
            <button
              type="button"
              className={blue}
              onClick={() => {
                const digits = phone.replace(/\D/g, '').replace(/^254/, '0');
                if (!/^0[17]\d{8}$/.test(digits)) return setMsg({ text: 'Type your phone number, 10 numbers starting with 07 or 01, like 0712 345 678.', tone: 'bad' });
                setSms(true);
                setCode('');
                go('twostep-code');
                setMsg({ text: 'A code is on its way by SMS. Look at the top of the screen.', tone: 'info' });
              }}
            >
              Send code
            </button>
          </div>
        </div>
      );
      break;
    case 'twostep-code':
      body = (
        <div className="flex h-full flex-col bg-white">
          {bar('Enter the code')}
          <div className="px-5">
            <p className="text-sm text-[#5f6368]">Type the 6-number code we sent to {phone}.</p>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="G-" className="mt-4 w-full rounded-lg border-2 border-[#747775] px-3 py-2 text-center text-2xl tracking-[0.4em] outline-none focus:border-[#0b57d0]" />
          </div>
          <div className="mt-auto flex justify-end p-4">
            <button type="button" className={blue} onClick={() => (code === CODE ? go('twostep-confirm') : setMsg({ text: 'That is not the code. Read it again in the SMS at the top.', tone: 'bad' }))}>
              Next
            </button>
          </div>
        </div>
      );
      break;
    case 'twostep-confirm':
      body = (
        <div className="flex h-full flex-col bg-white">
          {bar('Turn on 2-Step Verification?')}
          <p className="px-5 text-sm text-[#5f6368]">From now on, when you sign in on a new phone or computer, Google will send a code to {phone}.</p>
          <div className="mt-auto flex justify-end p-4">
            <button
              type="button"
              className={blue}
              onClick={() => {
                setTwoStep(true);
                setSms(false);
                setScreen('account-security');
                setBack((b) => b.filter((s) => !s.startsWith('twostep')));
              }}
            >
              Turn on
            </button>
          </div>
        </div>
      );
      break;
    case 'messages':
      body = (
        <div className="h-full bg-white">
          {bar('Messages')}
          {scamArrived && row('0712 345 678', 'Hello, this is Safaricom customer care…', () => go('thread'), '👤')}
          {twoStep && row('Google', `G-${CODE} is your Google verification code.`, () => setMsg({ text: 'This is the real code from Google. Never send it to anyone.', tone: 'info' }), 'G')}
          {row('Safaricom', 'Dear customer, your data bundle balance is 120 MB.', () => setMsg({ text: 'A normal message from 100 or Safaricom: nothing to do.', tone: 'info' }), 'S')}
        </div>
      );
      break;
    case 'thread':
      body = (
        <div className="flex h-full flex-col bg-[#f3f6fc]">
          {bar('0712 345 678', 'bg-[#f3f6fc] text-[#1f1f1f]')}
          <div className="mx-3 rounded-2xl rounded-tl-sm bg-white p-3 text-[0.95rem] leading-snug shadow-sm">
            Hello, this is Safaricom customer care. We sent you a code by mistake. Please send it back to us now or your line will be BLOCKED today.
          </div>
          <div className="mt-auto space-y-2 p-3">
            {scamAnswered ? (
              <p className="rounded-2xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Blocked and reported. Your code stays secret.</p>
            ) : (
              <>
                <button type="button" onClick={() => setMsg({ text: 'Stop! Anyone who has your code can get into your account. Real Safaricom or Google staff never ask for it.', tone: 'bad' })} className="w-full rounded-full border-2 border-red-300 bg-white py-2 text-sm font-semibold text-red-800">
                  Reply with the code
                </button>
                <button type="button" onClick={() => setScamAnswered(true)} className="w-full rounded-full bg-[#0b57d0] py-2 text-sm font-semibold text-white">
                  Block and report as spam
                </button>
              </>
            )}
          </div>
        </div>
      );
      break;
    case 'whatsapp':
      body = (
        <div className="h-full bg-white">
          <div className="flex items-center gap-3 bg-[#075e54] px-3 py-3 text-white">
            <button type="button" onClick={goBack} aria-label="Back" className="px-2 text-xl leading-none">
              ←
            </button>
            <span className="flex-1 text-lg font-semibold">WhatsApp</span>
            <button type="button" onClick={() => go('wa-settings')} aria-label="Menu" className="rounded-full px-2 text-xl hover:bg-white/10">
              ⋮
            </button>
          </div>
          {[
            ['Mama', 'Have you eaten?'],
            ['Chama ya Wamama', 'Meeting on Saturday at 2pm'],
            ['Brian', 'See you at the hub'],
          ].map(([n, m]) => (
            <div key={n} className="flex items-center gap-3 border-b border-black/5 px-4 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dfe5e7] font-semibold text-[#54656f]">{n[0]}</span>
              <span>
                <span className="block text-sm font-semibold">{n}</span>
                <span className="block text-xs text-[#667781]">{m}</span>
              </span>
            </div>
          ))}
          <p className="px-4 pt-4 text-xs text-[#667781]">Tip: the ⋮ menu at the top right opens Settings.</p>
        </div>
      );
      break;
    case 'wa-settings':
      body = (
        <div className="h-full bg-white">
          {bar('Settings', 'bg-[#075e54] text-white')}
          {row('Account', 'Security, change number', () => setMsg({ text: 'Not this one. Look for Privacy.', tone: 'info' }), '🔑')}
          {row('Privacy', 'Block contacts, who can see you', () => go('wa-privacy'), '🔒')}
          {row('Chats', 'Theme, wallpapers', () => setMsg({ text: 'Not this one. Look for Privacy.', tone: 'info' }), '💬')}
          {row('Notifications', null, () => setMsg({ text: 'Not this one. Look for Privacy.', tone: 'info' }), '🔔')}
        </div>
      );
      break;
    case 'wa-privacy':
      body = (
        <div className="h-full bg-white">
          {bar('Privacy', 'bg-[#075e54] text-white')}
          <p className="px-4 pt-2 text-xs font-semibold text-[#008069]">Who can see my personal info</p>
          {(Object.keys(CHOICES) as (keyof Privacy)[]).map((k) =>
            row(k === 'Groups' ? 'Groups (who can add me)' : k, privacy[k], () => {
              setSetting(k);
              go('wa-choice');
            }),
          )}
          {row('About', 'Everyone', () => setMsg({ text: 'Not part of this practice.', tone: 'info' }))}
        </div>
      );
      break;
    case 'wa-choice':
      body = (
        <div className="h-full bg-white">
          {bar(setting === 'Groups' ? 'Who can add me to groups' : setting, 'bg-[#075e54] text-white')}
          {CHOICES[setting].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setPrivacy((p) => ({ ...p, [setting]: c }));
                goBack();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/5"
            >
              <span className={`h-5 w-5 rounded-full border-2 ${privacy[setting] === c ? 'border-[#008069] bg-[#008069] shadow-[inset_0_0_0_3px_white]' : 'border-[#667781]'}`} />
              {c}
            </button>
          ))}
        </div>
      );
      break;
  }

  return (
    <div className="grid items-start gap-6 md:grid-cols-[19rem_1fr]">
      <div className="relative mx-auto w-full max-w-[19rem]">
        <div className="relative h-[36rem] overflow-hidden rounded-[2.6rem] border-[10px] border-ink bg-white shadow-xl">
          <div className="flex items-center justify-between bg-black/80 px-5 py-1 text-[0.65rem] font-semibold text-white">
            <span>9:41</span>
            <span>📶 🔋</span>
          </div>
          <div className="h-[calc(100%-1.5rem-2.4rem)] overflow-y-auto">{body}</div>
          <div className="absolute inset-x-0 bottom-0 flex h-[2.4rem] items-center justify-around bg-black/85 text-white">
            <button type="button" onClick={goBack} aria-label="Back" className="px-4 text-lg">
              ◁
            </button>
            <button type="button" onClick={home} aria-label="Home" className="px-4 text-lg">
              ○
            </button>
            <span className="px-4 text-lg opacity-40">▢</span>
          </div>
          {sms && screen === 'twostep-code' && (
            <div className="absolute inset-x-2 top-7 rounded-2xl bg-white p-3 shadow-2xl ring-1 ring-black/10" style={{ animation: 'drop 0.4s ease-out both' }}>
              <p className="text-[0.7rem] font-semibold text-[#5f6368]">💬 Messages · now</p>
              <p className="text-sm font-semibold">Google</p>
              <p className="text-sm">G-{CODE} is your Google verification code. Don&apos;t share it with anyone.</p>
            </div>
          )}
        </div>
        <style>{'@keyframes drop { from { transform: translateY(-30px); opacity: 0 } to { transform: none; opacity: 1 } }'}</style>
      </div>
      <div>
        <TaskList tasks={tasks} doneCount={done} />
        {task && <p className="mt-3 text-sm text-ink/60">Use the phone on the left: tap the apps and buttons, like on a real phone. ◁ goes back, ○ goes home.</p>}
        {finished ? <Toast text="All done! Your phone and accounts are much safer now." tone="good" /> : msg && <Toast text={msg.text} tone={msg.tone} />}
      </div>
    </div>
  );
}

export function PhoneSecuritySim({ instructions, tasks = [], success }: { instructions?: string; tasks?: PhoneTask[]; success?: string }) {
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title="Practice on a phone" instructions={instructions} done={finished}>
      <PhoneSecurity
        tasks={tasks}
        onAllDone={() => setFinished(true)}
      />
      {finished && success && <Toast text={success} tone="good" />}
    </PracticeFrame>
  );
}
