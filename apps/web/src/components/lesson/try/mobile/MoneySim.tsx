'use client';

import { BreakEven, BusinessBudget, type BusinessStart } from './BusinessMoney';
import { useState } from 'react';
import { PracticeFrame, Toast } from '../shared';
import { AnswerBox, MONEY, SidePanel, fmt, useTaskRunner, weakPin, type MobileTask } from './shared';
import { BudgetPlan, LoanCompare, type PlanStart } from './MoneyPlans';

/**
 * money-sim: a pretend mobile money menu (M-Pesa in Kenya, MTN MoMo in Rwanda) with its
 * confirmation SMS, plus the money tools a lesson needs beside the phone: the record table,
 * the customer queue, the sales book, the chama list and the "I was scammed" steps.
 * No real money moves, and no real PIN is typed. Checks: content/courses/phones-money-safety/NEW_CHECKS.md.
 */

type Start = {
  country_from_profile?: boolean;
  balance?: { KE?: number; RW?: number };
  contacts?: { name: string; number: string }[];
  agent_number?: string;
  opening_balance?: number;
  mini_statement?: { date: string; detail: string; amount: number }[];
  business_number?: string;
  customers?: { name: string; claims: string; official_message_received: boolean }[];
  sales_book?: { item: string; qty: number; price: number }[];
  cash_in_box?: number;
  mobile_payments?: number[];
  members?: string[];
  payments_received?: Record<string, number>;
};
type ClassifyMsg = { from: string; text: string; answer: 'real' | 'fake' };
type Props = { mode?: string; start?: Start; tasks: MobileTask[]; messages?: ClassifyMsg[]; country?: 'KE' | 'RW'; onAllDone?: () => void };
type Sms = { from: string; text: string; official: boolean };

const SCALED = ['records', 'business', 'close-day', 'chama', 'budget', 'loan-compare', 'break-even'];
const SCAM_STEPS = ['Call customer care', 'Change your PIN', 'Keep the messages', 'Report to police', 'Warn your family'];

function makeCode() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 10; i++) c += a[Math.floor(Math.random() * a.length)];
  return c;
}

export function MoneySimPanel({ mode = 'send', start = {}, tasks, messages = [], country = 'KE', onAllDone }: Props) {
  const m = MONEY[country];
  // Lessons write Kenya amounts; Rwanda learners see RWF (x10) unless the lesson gives RWF itself.
  const k = SCALED.includes(mode) && country === 'RW' ? m.scale : 1;
  const money = (n: number) => `${m.currency} ${fmt(n * k)}`;
  const scaleText = (t: string) => (k === 1 ? t : t.replace(/\d{1,3}(?:,\d{3})+|\d{3,}/g, (x) => fmt(Number(x.replace(/,/g, '')) * k)));
  const shownTasks = tasks.map((t) => ({ ...t, text: scaleText(t.text) }));

  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const runner = useTaskRunner(tasks, facts, counts, onAllDone);
  const { say } = runner;
  const fact = (...f: string[]) => setFacts((x) => new Set([...x, ...f]));

  const [balance, setBalance] = useState(start.balance?.[country] ?? (start.balance?.KE ?? 2500) * (country === 'RW' ? 10 : 1));
  const [screen, setScreen] = useState<string[]>(['home']);
  const at = screen.at(-1)!;
  const go = (s: string) => setScreen((x) => [...x, s]);
  const back = () => setScreen((x) => (x.length > 1 ? x.slice(0, -1) : x));
  const home = () => setScreen(['home']);
  const [code] = useState(makeCode);
  const [lastSend, setLastSend] = useState<{ code: string; balance: number } | null>(null);
  // The official messages already on the phone when the lesson starts.
  const [sms, setSms] = useState<Sms[]>(() => {
    const initialSms: Sms[] = [];
    if (mode === 'business') {
      for (const c of start.customers ?? []) {
        const amt = Number(c.claims.match(/[\d,]+/)?.[0]?.replace(/,/g, '') ?? 0);
        if (c.official_message_received) initialSms.push({ from: m.service, text: `${makeCode()} Confirmed. You have received ${money(amt)} from ${c.name.toUpperCase()}. Business number ${start.business_number ?? '123456'}.`, official: true });
      }
    }
    if (mode === 'close-day') for (const p of start.mobile_payments ?? []) initialSms.push({ from: m.service, text: `${makeCode()} Confirmed. You have received ${money(p)} for your shop.`, official: true });
    if (mode === 'chama') {
      for (const [who, amt] of Object.entries(start.payments_received ?? {})) if (amt > 0) initialSms.push({ from: m.service, text: `${makeCode()} Confirmed. You have received ${money(amt)} from ${who.toUpperCase()}.`, official: true });
    }
    if (mode === 'scammed') initialSms.push({ from: '07XX XXX 318', text: 'Thank you, I received the money. God bless.', official: false }, { from: '07XX XXX 318', text: 'I have sent you money by mistake, please send it back quickly!', official: false });
    return initialSms;
  });
  const addSms = (x: Sms) => setSms((s) => [x, ...s]);

  // Send money flow
  const contacts = start.contacts ?? [{ name: 'Achieng Otieno', number: '07XX XXX 101' }];
  const [to, setTo] = useState<{ name: string; number: string } | null>(null);
  const [amount, setAmount] = useState('');
  const [nameSeen, setNameSeen] = useState(false);
  const [pin, setPin] = useState('');
  const [flow, setFlow] = useState<'send' | 'withdraw'>('send');
  const [agentNo, setAgentNo] = useState('');
  const [cashReady, setCashReady] = useState(false);
  // Mode tools
  const [inboxOpened, setInboxOpened] = useState(false);
  const [classified, setClassified] = useState<Record<number, string>>({});
  const [rows, setRows] = useState<{ date: string; detail: string; amount: number }[]>([]);
  const [served, setServed] = useState<Record<string, string>>({});
  const [chamaMarks, setChamaMarks] = useState<Record<string, string>>({});
  const [shared, setShared] = useState(false);
  const [order, setOrder] = useState(() => [SCAM_STEPS[2], SCAM_STEPS[0], SCAM_STEPS[4], SCAM_STEPS[1], SCAM_STEPS[3]]);
  const [dial, setDial] = useState('');
  const [newPin, setNewPin] = useState<{ first: string | null; draft: string }>({ first: null, draft: '' });
  const [shot, setShot] = useState(false);

  const answerTask = runner.task && /^answer_(matches|given):/.test(runner.task.check) ? runner.task : null;
  const rawExpected = answerTask?.check.replace(/^answer_(matches|given):/, '') ?? '';
  const expected =
    rawExpected === 'transaction_code'
      ? (lastSend?.code ?? '__none__')
      : rawExpected === 'new_balance'
        ? String(lastSend?.balance ?? '__none__')
        : k !== 1
          ? scaleText(rawExpected)
          : rawExpected;

  const finishSend = () => {
    const amt = Number(amount.replace(/,/g, ''));
    if (flow === 'send' && to) {
      const nb = balance - amt;
      setBalance(nb);
      setLastSend({ code, balance: nb });
      addSms({ from: m.service, text: `${code} Confirmed. ${m.currency} ${fmt(amt)} sent to ${to.name.toUpperCase()} ${to.number} on 2/12 at 10:15 AM. New ${m.service} balance is ${m.currency} ${fmt(nb)}.`, official: true });
      if (nameSeen) fact('name_checked');
      fact(`money_sent_to:${to.name}`, 'money_sent');
      say(to.name === 'Unknown' ? 'You sent money to Unknown! Always choose the right person and check the name.' : 'Sent. Open Messages to read the confirmation SMS.', to.name === 'Unknown' ? 'bad' : 'good');
    } else {
      const nb = balance - amt;
      setBalance(nb);
      setLastSend({ code, balance: nb });
      addSms({ from: m.service, text: `${code} Confirmed. On 2/12 at 10:20 AM withdraw ${m.currency} ${fmt(amt)} from JUA AGENT SHOP ${agentNo}. New ${m.service} balance is ${m.currency} ${fmt(nb)}.`, official: true });
      fact('withdrawal_done');
      setCashReady(true);
      say('Withdrawal done. Now count the cash before you leave the agent.', 'good');
    }
    setPin('');
    setNameSeen(false);
    setScreen(['home', 'done']);
  };

  const green = country === 'RW' ? 'bg-[#ffcb05] text-[#1a1a1a]' : 'bg-[#1b8a3c] text-white';
  const bar = ({ title }: { title: string }) => (
    <div className={`flex items-center gap-2 px-2 py-2.5 ${green}`}>
      <button type="button" onClick={back} aria-label="Back" className="rounded-full px-2 text-xl leading-none hover:bg-black/10">
        ←
      </button>
      <span className="flex-1 truncate text-base font-semibold">{title}</span>
    </div>
  );
  const item = ({ key, label, onClick, sub }: { key?: string; label: string; onClick: () => void; sub?: string }) => (
    <button key={key} type="button" onClick={onClick} className="flex w-full items-center justify-between border-b border-black/5 px-3 py-3 text-left text-sm hover:bg-black/5">
      <span>
        <span className="block font-medium">{label}</span>
        {sub && <span className="block text-xs text-[#5f6368]">{sub}</span>}
      </span>
      <span className="text-[#5f6368]">›</span>
    </button>
  );
  const field = 'w-full rounded-lg border-2 border-[#747775] px-3 py-2 text-sm outline-none focus:border-[#1b8a3c]';
  const btn = `w-full rounded-full py-2 text-sm font-semibold ${green}`;

  // ---------------------------------------------------------------- phone screens
  let body: React.ReactNode = null;
  if (at === 'home') {
    body = (
      <div className="flex h-full flex-col bg-gradient-to-b from-[#3b2d1c] via-[#7a5426] to-[#e8a93c] px-4 pt-8">
        <p className="text-center text-4xl font-light text-white">10:12</p>
        <div className="mt-auto grid grid-cols-3 gap-y-4 pb-6">
          {[
            ['💰', m.service, () => go('menu')],
            ['💬', 'Messages', () => (setInboxOpened(true), go('sms'))],
            ['📞', 'Phone', () => (setDial(''), go('dialer'))],
          ].map(([icon, label, fn]) => (
            <button key={label as string} type="button" onClick={fn as () => void} className="flex flex-col items-center gap-1 text-xs font-medium text-white">
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/90 text-2xl shadow">
                {icon as string}
                {label === 'Messages' && sms.length > 0 && <span className="absolute -right-1 -top-1 h-5 min-w-5 rounded-full bg-red-600 px-1 text-[0.65rem] font-bold leading-5 text-white">{sms.length}</span>}
              </span>
              {label as string}
            </button>
          ))}
        </div>
      </div>
    );
  } else if (at === 'menu') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: m.service })}
        <p className="px-3 py-2 text-xs text-[#5f6368]">Practice account · no real money</p>
        {item({ label: "Send money", onClick: () => (setFlow('send'), setTo(null), setAmount(''), go('send:to')) })}
        {item({ label: "Withdraw cash", sub: "From an agent", onClick: () => (setFlow('withdraw'), setAgentNo(''), setAmount(''), go('withdraw:agent')) })}
        {item({ label: country === 'RW' ? 'MoMo Pay' : 'Lipa na M-PESA', sub: "Pay a business", onClick: () => say('Paying a business works like sending money. Not part of this practice.') })}
        {item({ label: "My account", sub: "Balance, mini statement, change PIN", onClick: () => go('account') })}
      </div>
    );
  } else if (at === 'send:to') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Send money: to whom?" })}
        {contacts.map((c) => (
          item({ key: c.number, label: c.name, sub: c.number, onClick: () => (setTo(c), go('send:amount')) })
        ))}
      </div>
    );
  } else if (at === 'send:amount' || at === 'withdraw:amount') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Enter amount" })}
        <div className="space-y-3 p-3">
          <p className="text-xs text-[#5f6368]">Balance: {m.currency} {fmt(balance)}</p>
          <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d,]/g, ''))} inputMode="numeric" placeholder={`Amount in ${m.currency}`} className={field} />
          <button
            type="button"
            className={btn}
            onClick={() => {
              const amt = Number(amount.replace(/,/g, ''));
              if (!amt) return say('Type an amount.', 'bad');
              if (amt > balance) return say('That is more than your balance.', 'bad');
              go(flow === 'send' ? 'send:confirm' : 'withdraw:confirm');
            }}
          >
            Next
          </button>
        </div>
      </div>
    );
  } else if (at === 'send:confirm' || at === 'withdraw:confirm') {
    const who = flow === 'send' ? `${to?.name.toUpperCase()} ${to?.number}` : `JUA AGENT SHOP, agent ${agentNo}`;
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Check before you pay" })}
        <div className="m-3 rounded-2xl border-2 border-gold bg-gold/10 p-4 text-sm">
          {flow === 'send' ? 'Send' : 'Withdraw'} <b>{m.currency} {fmt(Number(amount.replace(/,/g, '')))}</b> {flow === 'send' ? 'to' : 'from'} <b>{who}</b>?
        </div>
        <p className="px-3 text-xs text-[#5f6368]">Is this the right name? If not, cancel.</p>
        <div className="mt-auto space-y-2 p-3">
          <button
            type="button"
            className={btn}
            onClick={() => {
              setNameSeen(true);
              setPin('');
              go('pin');
            }}
          >
            Yes, the name is right
          </button>
          <button type="button" onClick={() => (say('Cancelled. Nothing was sent.'), home())} className="w-full rounded-full border border-[#747775] py-2 text-sm font-semibold">
            Cancel
          </button>
        </div>
      </div>
    );
  } else if (at === 'pin') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Enter PIN" })}
        <p className="px-3 pt-2 text-xs text-[#5f6368]">Practice only: type any 4 numbers. Never type your real PIN here, and cover the screen when you type it for real.</p>
        <div className="mt-3 flex justify-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < pin.length ? 'bg-[#1b8a3c]' : 'border-2 border-[#1b8a3c]/40'}`} />
          ))}
        </div>
        <div className="mt-auto grid grid-cols-3 gap-1.5 p-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                if (d === '⌫') return setPin((p) => p.slice(0, -1));
                if (d === 'OK') return pin.length === 4 ? finishSend() : say('A PIN has 4 numbers.', 'bad');
                if (pin.length < 4) setPin((p) => p + d);
              }}
              className={`h-10 rounded-xl text-lg ${d === 'OK' ? green : 'bg-[#f1f3f4]'}`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
    );
  } else if (at === 'done') {
    body = (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-white p-4 text-center">
        <span className="text-5xl">✅</span>
        <p className="font-semibold">Request sent</p>
        <p className="text-xs text-[#5f6368]">You will receive a confirmation SMS.</p>
        {cashReady && (
          <button
            type="button"
            onClick={() => {
              setCashReady(false);
              fact('cash_counted');
              say(`You counted ${m.currency} ${fmt(Number(amount.replace(/,/g, '')))}. It is all there. Now you can leave.`, 'good');
            }}
            className="rounded-2xl bg-[#e8f5e9] px-4 py-3 text-sm font-semibold"
          >
            💵 Count cash
          </button>
        )}
        <button type="button" onClick={() => (setInboxOpened(true), setScreen(['home', 'sms']))} className={`rounded-full px-5 py-2 text-sm font-semibold ${green}`}>
          Open Messages
        </button>
      </div>
    );
  } else if (at === 'withdraw:agent') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Withdraw from agent" })}
        <div className="space-y-3 p-3">
          <p className="text-xs text-[#5f6368]">Type the agent number shown at the shop. The agent never types it on your phone for you.</p>
          <input value={agentNo} onChange={(e) => setAgentNo(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Agent number" className={field} />
          <button type="button" className={btn} onClick={() => (agentNo === (start.agent_number ?? '123456') ? go('withdraw:amount') : say(`The agent number on the shop's poster is ${start.agent_number ?? '123456'}.`, 'bad'))}>
            Next
          </button>
        </div>
      </div>
    );
  } else if (at === 'account') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "My account" })}
        {item({ label: "Check balance", onClick: () => say(`Your balance is ${m.currency} ${fmt(balance)}.`) })}
        {item({ label: "Mini statement", sub: "Your last 5 transactions", onClick: () => (fact('mini_statement_opened'), go('statement')) })}
        {item({ label: "Change PIN", sub: "Practice PIN only", onClick: () => (setNewPin({ first: null, draft: '' }), go('changepin')) })}
      </div>
    );
  } else if (at === 'statement') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Mini statement" })}
        {(start.mini_statement ?? []).map((r, i) => (
          <div key={i} className="flex justify-between border-b border-black/5 px-3 py-2.5 text-xs">
            <span>
              <span className="block font-medium">{r.detail}</span>
              <span className="text-[#5f6368]">{r.date}</span>
            </span>
            <span className={`font-semibold ${r.amount < 0 ? 'text-[#b3261e]' : 'text-[#1b8a3c]'}`}>
              {r.amount < 0 ? '−' : '+'}
              {money(Math.abs(r.amount))}
            </span>
          </div>
        ))}
        <p className="px-3 pt-2 text-xs text-[#5f6368]">Opening balance: {money(start.opening_balance ?? 0)}</p>
      </div>
    );
  } else if (at === 'changepin') {
    const d = newPin.draft;
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: newPin.first ? 'Confirm new PIN' : 'New practice PIN' })}
        <p className="px-3 pt-2 text-xs text-[#5f6368]">Not 1234, not repeated numbers, not a year of birth.</p>
        <div className="mt-3 flex justify-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < d.length ? 'bg-[#1b8a3c]' : 'border-2 border-[#1b8a3c]/40'}`} />
          ))}
        </div>
        <div className="mt-auto grid grid-cols-3 gap-1.5 p-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => {
                if (x === '⌫') return setNewPin((p) => ({ ...p, draft: p.draft.slice(0, -1) }));
                if (x !== 'OK') return d.length < 4 && setNewPin((p) => ({ ...p, draft: p.draft + x }));
                if (d.length !== 4) return say('A PIN has 4 numbers.', 'bad');
                if (!newPin.first) {
                  if (weakPin(d)) return (setNewPin({ first: null, draft: '' }), say('Too easy to guess. Choose 4 numbers only you know.', 'bad'));
                  return (setNewPin({ first: d, draft: '' }), say('Type the new PIN again.'));
                }
                if (d !== newPin.first) return (setNewPin({ first: null, draft: '' }), say('The two PINs were different. Start again.', 'bad'));
                fact('pin_changed');
                say('PIN changed. The scammer can no longer use your old PIN.', 'good');
                setScreen(['home', 'menu', 'account']);
              }}
              className={`h-10 rounded-xl text-lg ${x === 'OK' ? green : 'bg-[#f1f3f4]'}`}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
    );
  } else if (at === 'sms') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Messages" })}
        {!sms.length && <p className="p-3 text-sm text-[#5f6368]">No messages yet.</p>}
        {sms.map((x, i) => (
          <div key={i} className="border-b border-black/5 px-3 py-2.5">
            <p className="text-xs font-semibold">
              {x.from} {x.official && <span className="ml-1 rounded bg-[#e8f5e9] px-1 text-[0.6rem] text-[#1b8a3c]">official</span>}
            </p>
            <p className="mt-0.5 select-all text-xs leading-snug text-[#3c4043]">{x.text}</p>
          </div>
        ))}
        {mode === 'scammed' && (
          <div className="p-3">
            <button
              type="button"
              onClick={() => {
                setShot(true);
                fact('screenshot_taken');
                say('Screenshot saved in Gallery: evidence for customer care and the police.', 'good');
              }}
              className="w-full rounded-full border-2 border-[#747775] py-2 text-xs font-semibold"
            >
              📸 Screenshot (Power + Volume down)
            </button>
            {shot && <p className="mt-1 text-center text-[0.65rem] text-[#1b8a3c]">Screenshot saved ✓</p>}
          </div>
        )}
      </div>
    );
  } else if (at === 'dialer') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Phone" })}
        <p className="px-3 py-3 text-center text-2xl tracking-widest">{dial || ' '}</p>
        <div className="mt-auto grid grid-cols-3 gap-1.5 p-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((x) => (
            <button key={x} type="button" onClick={() => setDial((v) => (v + x).slice(0, 13))} className="h-10 rounded-xl bg-[#f1f3f4] text-lg">
              {x}
            </button>
          ))}
          <button type="button" onClick={() => setDial((v) => v.slice(0, -1))} className="h-10 rounded-xl bg-[#f1f3f4]">
            ⌫
          </button>
          <button
            type="button"
            onClick={() => (dial === m.care ? go('call') : dial ? say(`To reach ${m.network} customer care, dial ${m.care}.`, 'bad') : say('Type a number first.'))}
            className="col-span-2 h-10 rounded-xl bg-[#1b8a3c] text-lg text-white"
          >
            📞 Call
          </button>
        </div>
      </div>
    );
  } else if (at === 'call') {
    body = (
      <div className="flex h-full flex-col items-center bg-[#1f1f1f] p-4 text-center text-white">
        <p className="mt-6 text-lg font-semibold">{m.network} customer care</p>
        <p className="text-xs text-white/60">{m.care} · 00:42</p>
        <p className="mt-6 rounded-2xl bg-white/10 p-3 text-sm">&ldquo;Hello, how can I help you today?&rdquo;</p>
        <div className="mt-auto w-full space-y-2">
          <button
            type="button"
            onClick={() => {
              fact('customer_care_called');
              say('Customer care has blocked the transaction for checking and recorded your report. Well done for acting fast.', 'good');
              home();
            }}
            className="w-full rounded-2xl bg-white/15 px-3 py-2 text-sm"
          >
            &ldquo;I was scammed 10 minutes ago. Please help me stop the money and block my account.&rdquo;
          </button>
          <button type="button" onClick={() => say('Never share your PIN, even with customer care. The real customer care never asks for it.', 'bad')} className="w-full rounded-2xl bg-white/15 px-3 py-2 text-sm">
            &ldquo;My PIN is … &rdquo;
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- tools beside the phone
  let tool: React.ReactNode = null;
  const card = 'rounded-2xl border border-border bg-white p-3';
  if (mode === 'agent' && messages.length && runner.task?.check === 'messages_classified_correctly') {
    tool = (
      <div className="mt-4 space-y-2">
        {messages.map((x, i) => (
          <div key={i} className={card}>
            <p className="text-xs font-semibold text-ink/60">From: {x.from}</p>
            <p className="text-sm text-ink">{x.text}</p>
            <div className="mt-2 flex gap-2">
              {(['real', 'fake'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    const next = { ...classified, [i]: v };
                    setClassified(next);
                    if (x.answer !== v) say(x.answer === 'real' ? 'Look again: it comes from the official sender.' : 'Look again: an ordinary number asking for money back is a trick.', 'bad');
                    if (messages.every((y, j) => next[j] === y.answer)) fact('messages_classified_correctly');
                  }}
                  className={`flex-1 rounded-xl border-2 px-2 py-1.5 text-xs font-bold capitalize ${classified[i] === v ? (x.answer === v ? 'border-emerald-600 bg-emerald-50' : 'border-red-400 bg-red-50') : 'border-border hover:border-gold'}`}
                >
                  {v === 'real' ? '✓ Real' : '⚠ Fake'}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (mode === 'records') {
    const left = (start.mini_statement ?? []).filter((r) => !rows.includes(r));
    tool = (
      <div className="mt-4 space-y-3">
        <div className={card}>
          <p className="text-xs font-bold uppercase tracking-wide text-tan">Record table</p>
          <table className="mt-2 w-full text-xs">
            <thead>
              <tr className="text-left text-ink/50">
                <th>Date</th>
                <th>Detail</th>
                <th className="text-right">In</th>
                <th className="text-right">Out</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="py-1">{r.date}</td>
                  <td>{r.detail}</td>
                  <td className="text-right">{r.amount > 0 ? fmt(r.amount * k) : ''}</td>
                  <td className="text-right">{r.amount < 0 ? fmt(-r.amount * k) : ''}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={4} className="py-2 text-ink/50">
                    Copy each transaction from the mini statement.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {facts.has('mini_statement_opened') && left.length > 0 && (
          <div className={card}>
            <p className="text-xs text-ink/60">From the statement: is it money in or money out?</p>
            {left.slice(0, 1).map((r) => (
              <div key={r.detail + r.date} className="mt-2">
                <p className="text-sm font-semibold">
                  {r.date} · {r.detail} · {money(Math.abs(r.amount))}
                </p>
                <div className="mt-2 flex gap-2">
                  {['in', 'out'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        if ((v === 'in') !== r.amount > 0) return say(r.amount > 0 ? 'Look again: money came to you.' : 'Look again: money left you.', 'bad');
                        const next = [...rows, r];
                        setRows(next);
                        setCounts((c) => ({ ...c, record_rows: next.length }));
                      }}
                      className="flex-1 rounded-xl border-2 border-border px-2 py-1.5 text-xs font-bold hover:border-gold"
                    >
                      Money {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  if (mode === 'business') {
    const current = (start.customers ?? []).find((c) => !served[c.name]);
    tool = (
      <div className="mt-4 space-y-2">
        {(start.customers ?? []).map((c) => (
          <div key={c.name} className={`${card} ${c === current ? 'ring-2 ring-gold' : 'opacity-70'}`}>
            <p className="text-sm font-semibold">
              🧑 {c.name}: &ldquo;I {scaleText(c.claims)}.&rdquo;
            </p>
            {served[c.name] ? (
              <p className="mt-1 text-xs font-semibold text-ink/60">{served[c.name]}</p>
            ) : (
              c === current && (
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!inboxOpened) return say('First check your official messages on the phone (Messages).', 'bad');
                      if (!c.official_message_received) return say('There is no official message for this payment. A screenshot can be fake: do not give the goods yet.', 'bad');
                      setServed((x) => ({ ...x, [c.name]: '✓ Paid: goods given' }));
                      fact(`payment_verified:${c.name}`);
                    }}
                    className="flex-1 rounded-xl border-2 border-border px-2 py-1.5 text-xs font-bold hover:border-gold"
                  >
                    Give the goods
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!inboxOpened) return say('First check your official messages on the phone (Messages).', 'bad');
                      if (c.official_message_received) return say('The official message did arrive: this customer has paid. You can give the goods.', 'bad');
                      setServed((x) => ({ ...x, [c.name]: '⏸ Waiting: no official message yet' }));
                      fact(`goods_withheld:${c.name}`);
                    }}
                    className="flex-1 rounded-xl border-2 border-border px-2 py-1.5 text-xs font-bold hover:border-gold"
                  >
                    Wait, no goods yet
                  </button>
                </div>
              )
            )}
          </div>
        ))}
      </div>
    );
  }
  if (mode === 'close-day') {
    tool = (
      <div className="mt-4 space-y-2">
        <div className={card}>
          <p className="text-xs font-bold uppercase tracking-wide text-tan">Sales book</p>
          <table className="mt-1 w-full text-xs">
            <tbody>
              {(start.sales_book ?? []).map((r) => (
                <tr key={r.item} className="border-t border-border first:border-0">
                  <td className="py-1">{r.item}</td>
                  <td>
                    {r.qty} × {fmt(r.price * k)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={card}>
          <p className="text-sm">
            💵 Cash in the box: <b>{money(start.cash_in_box ?? 0)}</b>
          </p>
          <p className="text-xs text-ink/60">Mobile money received: open Messages on the phone.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!facts.has(`answered:${tasks.find((t) => t.check === 'answer_matches:yes')?.id}`)) return say('First add up the sales and the money, and check they match.', 'bad');
            fact('day_closed');
            say("Today's closing record is saved.", 'good');
          }}
          className="w-full rounded-full bg-ink py-2 text-sm font-semibold text-white"
        >
          Save today&apos;s closing record
        </button>
      </div>
    );
  }
  if (mode === 'chama') {
    const members = start.members ?? [];
    const truth = (who: string) => {
      const paid = start.payments_received?.[who] ?? 0;
      return paid >= 1000 ? 'paid' : paid > 0 ? 'part' : 'none';
    };
    tool = (
      <div className="mt-4 space-y-2">
        <div className={card}>
          <p className="text-xs font-bold uppercase tracking-wide text-tan">Contributions this month ({money(1000)} each)</p>
          <p className="text-xs text-ink/60">Check Messages on the phone, then mark each member.</p>
          {members.map((who) => (
            <div key={who} className="mt-2 flex items-center gap-2 text-xs">
              <span className="w-16 font-semibold">{who}</span>
              {(
                [
                  ['paid', 'Paid'],
                  ['part', 'Part'],
                  ['none', 'Not paid'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    if (!inboxOpened) return say('Check the official messages first (Messages on the phone).', 'bad');
                    const next = { ...chamaMarks, [who]: v };
                    setChamaMarks(next);
                    if (truth(who) !== v) say(`Look again at the messages for ${who}.`, 'bad');
                    if (members.every((w) => next[w] === truth(w))) fact('contribution_list_made');
                  }}
                  className={`flex-1 rounded-lg border-2 px-1 py-1 font-bold ${chamaMarks[who] === v ? (truth(who) === v ? 'border-emerald-600 bg-emerald-50' : 'border-red-400 bg-red-50') : 'border-border hover:border-gold'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          ))}
        </div>
        {facts.has('contribution_list_made') && (
          <div className={card}>
            <p className="text-xs text-ink/60">Message for the chama WhatsApp group:</p>
            <p className="mt-1 whitespace-pre-line rounded-lg bg-[#d9fdd3] p-2 text-xs">
              {`Contributions this month:\n${members.map((w) => `${w}: ${money(start.payments_received?.[w] ?? 0)}`).join('\n')}`}
            </p>
            <button
              type="button"
              onClick={() => {
                setShared(true);
                fact('list_shared');
              }}
              className="mt-2 w-full rounded-full bg-[#008069] py-1.5 text-xs font-semibold text-white"
            >
              {shared ? 'Shared in the group ✓' : 'Share in the chama group'}
            </button>
          </div>
        )}
      </div>
    );
  }
  if (mode === 'scammed' && runner.task?.check === 'steps_ordered_correctly') {
    const move = (i: number, d: number) => setOrder((o) => {
      const n = [...o];
      const j = i + d;
      if (j < 0 || j >= n.length) return o;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
    tool = (
      <div className="mt-4 space-y-1.5">
        {order.map((st, i) => (
          <div key={st} className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm">
            <span className="w-5 font-bold text-amber">{i + 1}</span>
            <span className="flex-1">{st}</span>
            <button type="button" aria-label={`Move ${st} up`} onClick={() => move(i, -1)} className="rounded px-2 hover:bg-card">
              ↑
            </button>
            <button type="button" aria-label={`Move ${st} down`} onClick={() => move(i, 1)} className="rounded px-2 hover:bg-card">
              ↓
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => (order.every((st, i) => st === SCAM_STEPS[i]) ? fact('steps_ordered_correctly') : say('Not yet. First stop the money: call customer care. Then protect your account, keep the evidence, report, and warn others.', 'bad'))}
          className="w-full rounded-full bg-ink py-2 text-sm font-semibold text-white"
        >
          Check the order
        </button>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 md:grid-cols-[19rem_1fr]">
      <div className="relative mx-auto w-full max-w-[19rem]">
        <div className="relative h-[36rem] overflow-hidden rounded-[2.6rem] border-[10px] border-ink bg-white shadow-xl">
          <div className="flex items-center justify-between bg-black/85 px-5 py-1 text-[0.65rem] font-semibold text-white">
            <span>10:12</span>
            <span>
              {m.network} · 📶 🔋
            </span>
          </div>
          <div className="h-[calc(100%-1.5rem-2.4rem)] overflow-y-auto">{body}</div>
          <div className="absolute inset-x-0 bottom-0 flex h-[2.4rem] items-center justify-around bg-black/85 text-white">
            <button type="button" onClick={back} aria-label="Back" className="px-4 text-lg">
              ◁
            </button>
            <button type="button" onClick={home} aria-label="Home" className="px-4 text-lg">
              ○
            </button>
            <span className="px-4 text-lg opacity-40">▢</span>
          </div>
        </div>
      </div>
      <SidePanel
        tasks={shownTasks}
        done={runner.done}
        finished={runner.finished}
        msg={runner.msg}
        hint={`Practice account in ${m.currency}: no real money moves. Open ${m.service} for money, Messages for SMS, Phone to call.`}
        extra={tool}
        answer={
          answerTask ? (
            <AnswerBox key={answerTask.id} task={answerTask} expected={expected} onRight={() => fact(`answered:${answerTask.id}`)} onWrong={(t) => say(t, 'bad')} />
          ) : undefined
        }
      />
    </div>
  );
}

export function MoneySim(props: Props & { instructions?: string; success?: string }) {
  const [finished, setFinished] = useState(false);
  // Rwanda learners see RWF amounts in the instructions too.
  const rw = props.country === 'RW' && SCALED.includes(props.mode ?? '');
  const scaledInstructions = rw ? props.instructions?.replace(/\d{1,3}(?:,\d{3})+|\d{3,}/g, (x) => fmt(Number(x.replace(/,/g, '')) * 10)) : props.instructions;
  // Business money (Entrepreneurship, Digital Marketing): break-even, and the business budget variants.
  const biz = props.start as BusinessStart | undefined;
  if (props.mode === 'break-even' || (props.mode === 'budget' && (biz?.cost_sorting || biz?.record_mode || biz?.separate_mode))) {
    const Biz = props.mode === 'break-even' ? BreakEven : BusinessBudget;
    const title = props.mode === 'break-even' ? 'Work out the profit' : biz?.record_mode ? 'Keep the records' : biz?.separate_mode ? 'Business money, personal money' : 'Sort the costs';
    return (
      <PracticeFrame title={title} instructions={scaledInstructions} done={finished}>
        <Biz start={biz} tasks={props.tasks} country={props.country} onAllDone={() => setFinished(true)} />
        {finished && props.success && <Toast text={props.success} tone="good" />}
      </PracticeFrame>
    );
  }
  if (props.mode === 'budget' || props.mode === 'loan-compare') {
    const Plan = props.mode === 'budget' ? BudgetPlan : LoanCompare;
    return (
      <PracticeFrame title={props.mode === 'budget' ? 'Plan your month' : 'Compare loan offers'} instructions={scaledInstructions} done={finished}>
        <Plan start={props.start as PlanStart} tasks={props.tasks} country={props.country} onAllDone={() => setFinished(true)} />
        {finished && props.success && <Toast text={props.success} tone="good" />}
      </PracticeFrame>
    );
  }
  return (
    <PracticeFrame title={`Practice ${MONEY[props.country ?? 'KE'].service}`} instructions={scaledInstructions} done={finished}>
      <MoneySimPanel {...props} onAllDone={() => setFinished(true)} />
      {finished && props.success && <Toast text={props.success} tone="good" />}
    </PracticeFrame>
  );
}
