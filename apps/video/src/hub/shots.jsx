// Drawn screens for IT Fundamentals weeks 5 and 6 (phone settings, 2-Step Verification, Windows
// Update, scanning a flash disk, a fake warning, WhatsApp privacy, Task Manager, network and sound,
// copying to a flash disk, ejecting it). Each screen has numbered targets:
//  - as a lesson picture (scripts/hub/make-pictures.mjs) every number shows;
//  - in a video ("Visual: shot:<name>:1,2") the numbers appear one by one as the narrator speaks,
//    the camera moves in on each one and the pointer goes there.
import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { C, Pointer, clamp, useT } from './kit';
import { F, RED } from './ui';

const BLUE = '#0b57d0';
const WIN = '#0078d4';
const WA = '#075e54';
const GREY = '#5f6368';

function Num({ x, y, n, v = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * v})`} opacity={v}>
      <circle r={24} fill={C.gold} stroke={C.ink} strokeWidth="4" />
      <text y={9} textAnchor="middle" fontSize="26" fontWeight="800" fontFamily={F} fill={C.ink}>
        {n}
      </text>
    </g>
  );
}
function Hl({ x, y, w, h, v = 1, r = 10 }) {
  return <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={r} fill="none" stroke={C.gold} strokeWidth="6" opacity={v} />;
}
const T = ({ x, y, s = 18, w = 400, c = C.ink, a = 'start', children }) => (
  <text x={x} y={y} fontSize={s} fontWeight={w} fontFamily={F} fill={c} textAnchor={a}>
    {children}
  </text>
);
function XMark({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={20} fill={RED} />
      <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke={C.white} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

// ------------------------------------------------------------------ phones
const PW = 280;
const PH = 560;
const TOP = 94; // content starts this far below the phone's top
function Phone({ x, y, title, bar = C.white, barText = C.ink, children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={6} y={10} width={PW} height={PH} rx={36} fill={C.ink} opacity="0.15" />
      <rect x={0} y={0} width={PW} height={PH} rx={36} fill={C.ink} />
      <rect x={12} y={14} width={PW - 24} height={PH - 28} rx={26} fill={C.white} />
      <T x={34} y={34} s={13} w={700}>
        9:41
      </T>
      <T x={PW - 34} y={34} s={13} a="end">
        ▂▄▆ 82%
      </T>
      <rect x={12} y={42} width={PW - 24} height={52} fill={bar} />
      <T x={30} y={75} s={20} w={700} c={barText}>
        ← {title}
      </T>
      <g transform={`translate(12 ${TOP})`}>{children}</g>
    </g>
  );
}
function Row({ i, label, sub, icon, y0 = 0, on = false }) {
  const y = y0 + i * 56;
  return (
    <g>
      {on && <rect x={0} y={y} width={PW - 24} height={56} fill="#e8eef9" />}
      {icon && (
        <>
          <circle cx={26} cy={y + 28} r={15} fill="#e8eef9" />
          <T x={26} y={y + 34} s={15} a="middle">
            {icon}
          </T>
        </>
      )}
      <T x={icon ? 52 : 16} y={y + (sub ? 25 : 34)} s={16} w={600}>
        {label}
      </T>
      {sub && (
        <T x={icon ? 52 : 16} y={y + 44} s={13} c={GREY}>
          {sub}
        </T>
      )}
      <line x1={0} y1={y + 56} x2={PW - 24} y2={y + 56} stroke="#eceff3" strokeWidth="1.5" />
    </g>
  );
}
// Absolute rectangle of row i in a phone at (x, y).
const rowAt = (x, y, i, y0 = 0) => ({ x: x + 12, y: y + TOP + y0 + i * 56, w: PW - 24, h: 56 });
const Arrow = ({ x, y }) => (
  <path d={`M${x} ${y} h44 m-14 -14 l14 14 l-14 14`} stroke={C.amber} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
);

const P1 = { x: 110, y: 80 };
const P2 = { x: 500, y: 80 };
const P3 = { x: 890, y: 80 };

function PhoneScreenLock({ vis }) {
  return (
    <>
      <Phone x={P1.x} y={P1.y} title="Settings">
        <Row i={0} label="Wi-Fi and network" sub="Jua Hub" icon="📶" />
        <Row i={1} label="Display" sub="Brightness" icon="☀" />
        <Row i={2} label="Battery" sub="82%" icon="🔋" />
        <Row i={3} label="Security and privacy" sub="Screen lock: None" icon="🔒" on={vis(1) > 0.5} />
        <Row i={4} label="Google" sub="Manage your account" icon="G" />
      </Phone>
      <Arrow x={P1.x + PW + 32} y={P1.y + 300} />
      <Phone x={P2.x} y={P2.y} title="Security">
        <rect x={12} y={12} width={PW - 48} height={66} rx={14} fill="#fdf0d8" />
        <T x={26} y={40} s={15} w={700}>
          ⚠ Anyone can open
        </T>
        <T x={26} y={62} s={13} c={GREY}>
          this phone. Set a screen lock.
        </T>
        <Row i={0} y0={90} label="Screen lock" sub="None" on={vis(2) > 0.5} />
        <Row i={1} y0={90} label="Find My Device" sub="On" />
        <Row i={2} y0={90} label="Security update" sub="Up to date" />
      </Phone>
      <Arrow x={P2.x + PW + 32} y={P2.y + 300} />
      <Phone x={P3.x} y={P3.y} title="Choose your PIN" bar="#f3f6fc">
        <rect x={0} y={0} width={PW - 24} height={PH - TOP - 14} fill="#f3f6fc" />
        <T x={(PW - 24) / 2} y={36} s={14} c={GREY} a="middle">
          At least 4 numbers. Not 1234.
        </T>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} cx={(PW - 24) / 2 - 75 + i * 30} cy={80} r={9} fill={i < 6 ? BLUE : 'none'} />
        ))}
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((k, i) => {
          const cx = 10 + (i % 3) * 86;
          const cy = 200 + Math.floor(i / 3) * 62;
          return (
            <g key={k}>
              <rect x={cx} y={cy} width={78} height={54} rx={16} fill={k === 'OK' ? BLUE : C.white} stroke="#dde3ea" />
              <T x={cx + 39} y={cy + 35} s={22} w={600} a="middle" c={k === 'OK' ? C.white : C.ink}>
                {k}
              </T>
            </g>
          );
        })}
      </Phone>
    </>
  );
}

function TwoStep({ vis }) {
  const a = { x: 230, y: 80 };
  const b = { x: 770, y: 80 };
  return (
    <>
      <Phone x={a.x} y={a.y} title="Security">
        <T x={16} y={30} s={14} w={700} c={GREY}>
          How you sign in to Google
        </T>
        <Row i={0} y0={44} label="2-Step Verification" sub="Off" on={vis(1) > 0.5} />
        <Row i={1} y0={44} label="Password" sub="Changed 3 months ago" />
        <Row i={2} y0={44} label="Recovery phone" sub="Add a phone number" />
        <rect x={16} y={260} width={PW - 56} height={130} rx={16} fill="#e8eef9" />
        <T x={30} y={292} s={15} w={700}>
          🛡 Protect your account
        </T>
        <T x={30} y={318} s={13} c={GREY}>
          A code goes to your phone
        </T>
        <T x={30} y={338} s={13} c={GREY}>
          when someone signs in on a
        </T>
        <T x={30} y={358} s={13} c={GREY}>
          new phone or computer.
        </T>
      </Phone>
      <Arrow x={a.x + PW + 104} y={a.y + 300} />
      <Phone x={b.x} y={b.y} title="Enter the code">
        <T x={16} y={110} s={14} c={GREY}>
          Type the code we sent to
        </T>
        <T x={16} y={130} s={14} c={GREY}>
          0712 345 678
        </T>
        <rect x={16} y={154} width={PW - 56} height={56} rx={10} fill={C.white} stroke={BLUE} strokeWidth="3" />
        <T x={(PW - 24) / 2} y={192} s={30} w={600} a="middle">
          482913
        </T>
        <rect x={PW - 24 - 100} y={240} width={84} height={40} rx={20} fill={BLUE} />
        <T x={PW - 24 - 58} y={266} s={16} w={700} c={C.white} a="middle">
          Next
        </T>
      </Phone>
      {/* The SMS drops in at the top of the second phone. */}
      <g transform={`translate(${b.x + 18} ${b.y + 44})`}>
        <rect x={0} y={0} width={PW - 36} height={78} rx={16} fill={C.white} stroke="#dde3ea" strokeWidth="2" />
        <T x={14} y={24} s={12} w={700} c={GREY}>
          💬 Messages · now
        </T>
        <T x={14} y={46} s={15} w={700}>
          G-482913 is your Google
        </T>
        <T x={14} y={66} s={15} w={700}>
          verification code.
        </T>
      </g>
      <g transform={`translate(${b.x + PW + 30} ${b.y + 120})`}>
        <rect x={0} y={0} width={180} height={110} rx={18} fill={C.ink} />
        <T x={90} y={42} s={20} w={800} c={C.gold} a="middle">
          Never share
        </T>
        <T x={90} y={72} s={20} w={800} c={C.gold} a="middle">
          this code.
        </T>
      </g>
    </>
  );
}

// ------------------------------------------------------------------ Windows
function Window({ x, y, w, h, title, children, bg = C.white }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={6} y={10} width={w} height={h} rx={12} fill={C.ink} opacity="0.12" />
      <rect x={0} y={0} width={w} height={h} rx={12} fill={bg} stroke={C.ink} strokeWidth="3" />
      <path d={`M0 12 Q0 0 12 0 L${w - 12} 0 Q${w} 0 ${w} 12 L${w} 40 L0 40 Z`} fill="#ece9e3" />
      <T x={18} y={27} s={16} w={600}>
        {title}
      </T>
      {['—', '▢', '✕'].map((s, i) => (
        <T key={s} x={w - 100 + i * 34} y={27} s={16} a="middle" c="#555">
          {s}
        </T>
      ))}
      <g transform="translate(0 40)">{children}</g>
    </g>
  );
}
function Desk({ children }) {
  return (
    <g>
      <rect x={60} y={30} width={1160} height={640} rx={18} fill="#2c6cb0" />
      <rect x={60} y={30} width={1160} height={640} rx={18} fill="url(#wall)" />
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d4f91" />
          <stop offset="0.7" stopColor="#2c6cb0" />
          <stop offset="1" stopColor="#e8a93c" />
        </linearGradient>
      </defs>
      {children}
      <rect x={60} y={30} width={1160} height={640} rx={18} fill="none" stroke={C.ink} strokeWidth="8" />
    </g>
  );
}
function Bar({ tray }) {
  return (
    <g>
      <rect x={64} y={614} width={1152} height={52} fill="#f3f3f3" />
      {['⊞', '📁', '🌐'].map((s, i) => (
        <T key={s} x={560 + i * 56} y={648} s={24} a="middle" c={i === 0 ? WIN : C.ink}>
          {s}
        </T>
      ))}
      {tray}
      <T x={1196} y={646} s={16} a="end">
        10:24
      </T>
    </g>
  );
}

function WindowsUpdate({ vis }) {
  const btn1 = { x: 500, y: 300, w: 240, h: 46 };
  const btn2 = { x: 500, y: 500, w: 160, h: 46 };
  return (
    <Desk>
      <Window x={140} y={70} w={1000} h={530} title="Settings" bg="#f3f3f3">
        {['System', 'Bluetooth & devices', 'Network & internet', 'Apps', 'Accounts', 'Windows Update'].map((s, i) => (
          <g key={s}>
            {i === 5 && <rect x={14} y={30 + i * 50} width={230} height={42} rx={8} fill="#dfe9f5" />}
            <T x={30} y={58 + i * 50} s={17} w={i === 5 ? 700 : 400}>
              {s}
            </T>
          </g>
        ))}
        <T x={290} y={66} s={30} w={700}>
          Windows Update
        </T>
        <rect x={290} y={96} width={680} height={190} rx={12} fill={C.white} />
        <T x={316} y={136} s={20} w={700}>
          ⟳ Updates available
        </T>
        <T x={316} y={166} s={16} c={GREY}>
          Security update for Windows
        </T>
        <T x={316} y={190} s={16} c={GREY}>
          Microsoft Defender update
        </T>
        <rect x={btn1.x - 140} y={btn1.y - 90} width={btn1.w} height={btn1.h} rx={8} fill={WIN} />
        <T x={btn1.x - 140 + btn1.w / 2} y={btn1.y - 90 + 30} s={17} w={700} c={C.white} a="middle">
          Download &amp; install all
        </T>
        <rect x={290} y={310} width={680} height={160} rx={12} fill={C.white} />
        <T x={316} y={350} s={20} w={700}>
          Restart required
        </T>
        <T x={316} y={380} s={16} c={GREY}>
          Save your work first. The updates finish when you restart.
        </T>
        <rect x={btn2.x - 140} y={btn2.y - 100} width={btn2.w} height={btn2.h} rx={8} fill={WIN} />
        <T x={btn2.x - 140 + btn2.w / 2} y={btn2.y - 100 + 30} s={17} w={700} c={C.white} a="middle">
          Restart now
        </T>
      </Window>
      <Bar />
    </Desk>
  );
}

function Explorer({ x, y, w, h, place, side = ['This PC', 'Documents', 'USB Drive (E:)'], children }) {
  return (
    <Window x={x} y={y} w={w} h={h} title={`File Explorer · ${place}`}>
      <rect x={0} y={0} width={220} height={h - 40} fill="#fafafa" />
      {side.map((s, i) => (
        <g key={s}>
          {s === place && <rect x={10} y={16 + i * 46} width={200} height={38} rx={6} fill="#cce4f7" />}
          <T x={24} y={41 + i * 46} s={16} w={s === place ? 700 : 400}>
            {s === 'This PC' ? '💻' : s === 'Documents' ? '📄' : '🔌'} {s}
          </T>
        </g>
      ))}
      <g transform="translate(220 0)">{children}</g>
    </Window>
  );
}
const Menu = ({ x, y, items, hl }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={4} y={6} width={290} height={items.length * 40 + 12} rx={8} fill={C.ink} opacity="0.15" />
    <rect x={0} y={0} width={290} height={items.length * 40 + 12} rx={8} fill={C.white} stroke="#c8c8c8" strokeWidth="2" />
    {items.map((s, i) => (
      <g key={s}>
        {i === hl && <rect x={6} y={6 + i * 40} width={278} height={38} rx={5} fill="#cce4f7" />}
        <T x={20} y={32 + i * 40} s={16} w={i === hl ? 700 : 400}>
          {s}
        </T>
      </g>
    ))}
  </g>
);
const menuRow = (x, y, i) => ({ x: x + 6, y: y + 6 + i * 40, w: 278, h: 38 });

function ScanFlash({ vis }) {
  const ex = { x: 110, y: 60 };
  const drive = { x: ex.x + 220 + 360, y: ex.y + 40 + 40, w: 280, h: 90 };
  const m = { x: drive.x + 150, y: drive.y + 100 };
  return (
    <Desk>
      <Explorer x={ex.x} y={ex.y} w={1060} h={540} place="This PC">
        {['Local Disk (C:)', 'USB Drive (E:)'].map((d, i) => (
          <g key={d} transform={`translate(${30 + i * 330} 40)`}>
            <rect x={0} y={0} width={280} height={90} rx={10} fill={i ? '#e5f1fb' : C.white} stroke="#d6d6d6" strokeWidth="2" />
            <T x={20} y={55} s={32}>
              {i ? '🔌' : '🖴'}
            </T>
            <T x={70} y={42} s={17} w={700}>
              {d}
            </T>
            <rect x={70} y={56} width={180} height={10} rx={5} fill="#e3e3e3" />
            <rect x={70} y={56} width={i ? 36 : 115} height={10} rx={5} fill={WIN} />
          </g>
        ))}
      </Explorer>
      <Menu x={m.x} y={m.y} items={['Open', 'Scan with Microsoft Defender', 'Eject', 'Properties']} hl={vis(2) > 0.5 ? 1 : -1} />
      <g transform="translate(380 400)">
        <rect x={6} y={10} width={420} height={170} rx={12} fill={C.ink} opacity="0.15" />
        <rect x={0} y={0} width={420} height={170} rx={12} fill={C.white} stroke="#c8c8c8" strokeWidth="2" />
        <T x={20} y={36} s={18} w={700}>
          🛡 Microsoft Defender
        </T>
        <T x={20} y={70} s={17} w={700} c={RED}>
          Threats found: 1
        </T>
        <T x={20} y={96} s={15} c={GREY}>
          free_movies.exe: a virus (Trojan)
        </T>
        <rect x={20} y={114} width={170} height={40} rx={6} fill={WIN} />
        <T x={105} y={140} s={16} w={700} c={C.white} a="middle">
          Remove threats
        </T>
      </g>
      <Bar />
    </Desk>
  );
}

function FakeWarning({ vis }) {
  return (
    <Desk>
      <g transform="translate(130 60)">
        <rect x={0} y={0} width={1020} height={540} rx={12} fill={C.white} stroke={C.ink} strokeWidth="3" />
        <rect x={0} y={0} width={1020} height={84} rx={12} fill="#e8e8e8" />
        <rect x={14} y={10} width={330} height={38} rx={8} fill={C.white} />
        <T x={30} y={36} s={16} w={700} c={RED}>
          ⚠ WARNING! Windows Security
        </T>
        <T x={322} y={36} s={18} a="middle">
          ✕
        </T>
        <rect x={14} y={52} width={990} height={26} rx={13} fill="#f4f4f4" />
        <T x={32} y={71} s={14} c={GREY}>
          http://windows-security-alert.support-help.top
        </T>
        <rect x={0} y={84} width={1020} height={456} fill="#0b3d91" />
        <g transform="translate(250 140)">
          <rect x={0} y={0} width={520} height={330} rx={12} fill={C.white} />
          <T x={260} y={56} s={24} w={800} c={RED} a="middle">
            ⚠ WINDOWS DEFENDER ALERT
          </T>
          <T x={260} y={106} s={22} w={700} a="middle">
            Your computer is INFECTED
          </T>
          <T x={260} y={136} s={22} w={700} a="middle">
            with 5 viruses!
          </T>
          <T x={260} y={182} s={17} c={GREY} a="middle">
            Do not close this page. Call support now:
          </T>
          <T x={260} y={212} s={24} w={800} a="middle">
            0800 123 456
          </T>
          <rect x={60} y={250} width={190} height={48} rx={6} fill={RED} />
          <T x={155} y={281} s={17} w={700} c={C.white} a="middle">
            Call support now
          </T>
          <rect x={270} y={250} width={190} height={48} rx={6} fill={WIN} />
          <T x={365} y={281} s={17} w={700} c={C.white} a="middle">
            Scan now
          </T>
          <XMark x={250} y={252} />
          <XMark x={460} y={252} />
        </g>
      </g>
      <g transform="translate(900 210)">
        <rect x={0} y={0} width={230} height={120} rx={16} fill={C.ink} />
        <T x={115} y={36} s={17} w={800} c={C.gold} a="middle">
          Real Windows never
        </T>
        <T x={115} y={62} s={17} w={800} c={C.gold} a="middle">
          shows a number
        </T>
        <T x={115} y={88} s={17} w={800} c={C.gold} a="middle">
          to call.
        </T>
      </g>
      <Bar />
    </Desk>
  );
}

function WhatsAppPrivacy({ vis }) {
  return (
    <>
      <Phone x={P1.x} y={P1.y} title="WhatsApp" bar={WA} barText={C.white}>
        <T x={PW - 44} y={-16} s={26} w={800} c={C.white} a="middle">
          ⋮
        </T>
        {[
          ['Mama', 'Have you eaten?'],
          ['Chama ya Wamama', 'Meeting on Saturday'],
          ['Brian', 'See you at the hub'],
          ['Jua Hub', 'Class at 4pm'],
        ].map(([n, m], i) => (
          <g key={n}>
            <circle cx={30} cy={34 + i * 64} r={20} fill="#dfe5e7" />
            <T x={30} y={40 + i * 64} s={16} w={700} a="middle" c="#54656f">
              {n[0]}
            </T>
            <T x={60} y={30 + i * 64} s={15} w={700}>
              {n}
            </T>
            <T x={60} y={50 + i * 64} s={13} c={GREY}>
              {m}
            </T>
          </g>
        ))}
      </Phone>
      <Arrow x={P1.x + PW + 32} y={P1.y + 300} />
      <Phone x={P2.x} y={P2.y} title="Settings" bar={WA} barText={C.white}>
        <Row i={0} label="Account" sub="Security, change number" icon="🔑" />
        <Row i={1} label="Privacy" sub="Who can see you" icon="🔒" on={vis(2) > 0.5} />
        <Row i={2} label="Chats" sub="Theme, wallpapers" icon="💬" />
        <Row i={3} label="Notifications" icon="🔔" />
      </Phone>
      <Arrow x={P2.x + PW + 32} y={P2.y + 300} />
      <Phone x={P3.x} y={P3.y} title="Privacy" bar={WA} barText={C.white}>
        <T x={16} y={26} s={13} w={700} c="#008069">
          Who can see my personal info
        </T>
        <Row i={0} y0={36} label="Last seen and online" sub="My contacts" on={vis(3) > 0.5} />
        <Row i={1} y0={36} label="Profile photo" sub="My contacts" on={vis(3) > 0.5} />
        <Row i={2} y0={36} label="Groups" sub="My contacts" on={vis(3) > 0.5} />
        <Row i={3} y0={36} label="About" sub="Everyone" />
      </Phone>
    </>
  );
}

function TaskManager({ vis }) {
  return (
    <Desk>
      <g transform="translate(150 80)">
        <rect x={0} y={0} width={560} height={400} rx={12} fill={C.white} stroke={C.ink} strokeWidth="3" />
        <rect x={0} y={0} width={560} height={40} rx={12} fill="#ece9e3" />
        <T x={18} y={27} s={16} w={600}>
          Untitled - Paint (Not Responding)
        </T>
        <ellipse cx={150} cy={150} rx={80} ry={50} fill="none" stroke={C.gold} strokeWidth="8" />
        <rect x={0} y={40} width={560} height={360} fill={C.white} opacity="0.6" />
        <T x={30} y={300} s={22} w={700} c={GREY}>
          ⏳ Not responding
        </T>
      </g>
      <Window x={560} y={190} w={560} h={330} title="Task Manager">
        <T x={24} y={34} s={15} w={700} c={GREY}>
          Apps
        </T>
        <T x={420} y={34} s={15} w={700} c={GREY}>
          Status
        </T>
        {[
          ['Paint', 'Not responding'],
          ['File Explorer', 'Running'],
          ['Microsoft Edge', 'Running'],
        ].map(([n, s], i) => (
          <g key={n}>
            {i === 0 && vis(1) > 0.5 && <rect x={12} y={48} width={536} height={42} rx={6} fill="#cce4f7" />}
            <T x={24} y={76 + i * 46} s={17}>
              {n}
            </T>
            <T x={420} y={76 + i * 46} s={16} w={i === 0 ? 700 : 400} c={i === 0 ? RED : GREY}>
              {s}
            </T>
          </g>
        ))}
        <rect x={410} y={234} width={130} height={42} rx={6} fill={WIN} />
        <T x={475} y={262} s={17} w={700} c={C.white} a="middle">
          End task
        </T>
      </Window>
      <g transform="translate(150 520)">
        {['Ctrl', 'Shift', 'Esc'].map((k, i) => (
          <g key={k} transform={`translate(${i * 130} 0)`}>
            <rect x={0} y={0} width={100} height={56} rx={10} fill={C.white} stroke={C.ink} strokeWidth="3" />
            <T x={50} y={36} s={20} w={800} a="middle">
              {k}
            </T>
            {i < 2 && (
              <T x={115} y={38} s={26} w={800} a="middle" c={C.white}>
                +
              </T>
            )}
          </g>
        ))}
      </g>
      <Bar />
    </Desk>
  );
}

function QuickSettings({ vis }) {
  const px = 800;
  const py = 300;
  return (
    <Desk>
      <g transform={`translate(${px} ${py})`}>
        <rect x={6} y={10} width={390} height={290} rx={14} fill={C.ink} opacity="0.15" />
        <rect x={0} y={0} width={390} height={290} rx={14} fill="#f3f3f3" stroke="#c8c8c8" strokeWidth="2" />
        {[
          ['📶 Wi-Fi  ›', false],
          ['✈ Airplane', true],
          ['ᛒ Bluetooth', false],
        ].map(([s, on], i) => (
          <g key={s}>
            <rect x={18 + i * 122} y={24} width={110} height={70} rx={10} fill={on ? WIN : C.white} stroke="#d6d6d6" />
            <T x={73 + i * 122} y={66} s={15} w={700} a="middle" c={on ? C.white : C.ink}>
              {s}
            </T>
          </g>
        ))}
        <T x={30} y={150} s={26}>
          🔇
        </T>
        <rect x={74} y={134} width={270} height={10} rx={5} fill="#d6d6d6" />
        <circle cx={78} cy={139} r={12} fill={WIN} />
        <T x={360} y={147} s={16} a="end">
          0
        </T>
        <T x={30} y={220} s={15} c={GREY}>
          Airplane mode is on: Wi-Fi is off.
        </T>
        <T x={30} y={246} s={15} c={GREY}>
          The sound is muted.
        </T>
      </g>
      <Bar
        tray={
          <g>
            <rect x={1030} y={622} width={96} height={38} rx={6} fill={vis(1) > 0.5 ? '#dfe9f5' : 'none'} />
            <T x={1078} y={648} s={20} a="middle">
              ✈ 🔇
            </T>
          </g>
        }
      />
    </Desk>
  );
}

function CopyToFlash({ vis }) {
  const ex = { x: 110, y: 60 };
  return (
    <Desk>
      <Explorer x={600} y={330} w={580} h={270} place="USB Drive (E:)">
        <g transform="translate(30 30)">
          <T x={47} y={56} s={46} a="middle">
            📁
          </T>
          <T x={47} y={92} s={14} a="middle">
            Photos
          </T>
        </g>
      </Explorer>
      <Explorer x={ex.x} y={ex.y} w={560} h={380} place="Documents">
        {['Jua Work', 'CV.docx', 'Shop prices.xlsx'].map((f, i) => (
          <g key={f} transform={`translate(${30 + i * 120} 30)`}>
            {i === 0 && <rect x={-8} y={-6} width={110} height={110} rx={8} fill="#cce4f7" />}
            <T x={47} y={56} s={46} a="middle">
              {i === 0 ? '📁' : '📄'}
            </T>
            <T x={47} y={92} s={14} a="middle">
              {f}
            </T>
          </g>
        ))}
      </Explorer>
      <Menu x={330} y={250} items={['Open', 'Copy', 'Delete', 'Rename']} hl={vis(1) > 0.5 ? 1 : -1} />
      <Menu x={940} y={470} items={['View', 'Paste', 'New']} hl={vis(3) > 0.5 ? 1 : -1} />
      <Bar />
    </Desk>
  );
}

function EjectSafely({ vis }) {
  return (
    <Desk>
      <g transform="translate(860 440)">
        <rect x={6} y={8} width={300} height={56} rx={8} fill={C.ink} opacity="0.15" />
        <rect x={0} y={0} width={300} height={56} rx={8} fill={C.white} stroke="#c8c8c8" strokeWidth="2" />
        <rect x={6} y={6} width={288} height={44} rx={6} fill={vis(2) > 0.5 ? '#cce4f7' : 'none'} />
        <T x={20} y={35} s={17} w={700}>
          ⏏ Eject USB Drive (E:)
        </T>
      </g>
      <g transform="translate(840 90)">
        <rect x={6} y={10} width={340} height={120} rx={12} fill={C.ink} opacity="0.15" />
        <rect x={0} y={0} width={340} height={120} rx={12} fill="#f3f3f3" stroke="#c8c8c8" strokeWidth="2" />
        <T x={22} y={44} s={20} w={800}>
          ✓ Safe to remove hardware
        </T>
        <T x={22} y={76} s={15} c={GREY}>
          USB Drive (E:) can now be
        </T>
        <T x={22} y={98} s={15} c={GREY}>
          safely removed from the computer.
        </T>
      </g>
      <Bar
        tray={
          <g>
            <rect x={1024} y={622} width={48} height={38} rx={6} fill={vis(1) > 0.5 ? '#dfe9f5' : 'none'} />
            <T x={1048} y={648} s={20} a="middle">
              🔌
            </T>
          </g>
        }
      />
    </Desk>
  );
}

// Numbered targets of each screen (1280 × 720). 0 is a target without a number (the camera only).
export const SHOTS = {
  'phone-screen-lock': {
    Draw: PhoneScreenLock,
    targets: { 1: rowAt(P1.x, P1.y, 3), 2: rowAt(P2.x, P2.y, 0, 90), 3: { x: P3.x + 12 + 10 + 2 * 86, y: P3.y + TOP + 200 + 3 * 62, w: 78, h: 54 } },
  },
  'two-step-code': { Draw: TwoStep, targets: { 1: rowAt(230, 80, 0, 44), 2: { x: 770 + 18, y: 80 + 44, w: PW - 36, h: 78 } } },
  'windows-update': { Draw: WindowsUpdate, targets: { 1: { x: 140 + 360, y: 70 + 40 + 210, w: 240, h: 46 }, 2: { x: 140 + 360, y: 70 + 40 + 400, w: 160, h: 46 } } },
  'scan-flash-disk': {
    Draw: ScanFlash,
    targets: { 1: { x: 110 + 220 + 360, y: 60 + 40 + 40, w: 280, h: 90 }, 2: menuRow(690 + 150, 140 + 100, 1), 3: { x: 400, y: 514, w: 170, h: 40 } },
  },
  'fake-virus-warning': { Draw: FakeWarning, targets: { 1: { x: 130 + 306, y: 60 + 18, w: 32, h: 28 } } },
  'whatsapp-privacy': { Draw: WhatsAppPrivacy, targets: { 1: { x: P1.x + PW - 60, y: P1.y + 46, w: 32, h: 44 }, 2: rowAt(P2.x, P2.y, 1), 3: { ...rowAt(P3.x, P3.y, 0, 36), h: 168 } } },
  'task-manager': { Draw: TaskManager, targets: { 0: { x: 150, y: 520, w: 360, h: 56 }, 1: { x: 572, y: 230 + 48, w: 536, h: 42 }, 2: { x: 970, y: 230 + 234, w: 130, h: 42 } } },
  'quick-settings': {
    Draw: QuickSettings,
    targets: { 1: { x: 1030, y: 622, w: 96, h: 38 }, 2: { x: 800 + 140, y: 300 + 24, w: 110, h: 70 }, 3: { x: 800 + 18, y: 300 + 24, w: 110, h: 70 }, 4: { x: 800 + 20, y: 300 + 120, w: 340, h: 40 } },
  },
  'copy-to-flash': { Draw: CopyToFlash, targets: { 1: menuRow(330, 250, 1), 2: { x: 610, y: 330 + 40 + 16 + 92, w: 200, h: 38 }, 3: menuRow(940, 470, 1) } },
  'eject-safely': { Draw: EjectSafely, targets: { 1: { x: 1024, y: 622, w: 48, h: 38 }, 2: { x: 866, y: 446, w: 288, h: 44 }, 3: { x: 840, y: 90, w: 340, h: 120 } } },
};

/** A still lesson picture: every number shows. */
export function ShotPicture({ name }) {
  const s = SHOTS[name];
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      <svg width="1280" height="720" viewBox="0 0 1280 720">
        <s.Draw vis={() => 1} />
        {Object.entries(s.targets).map(([n, t]) =>
          n === '0' ? null : (
            <g key={n}>
              <Hl {...t} />
              <Num x={t.x + t.w + 2} y={t.y - 4} n={n} />
            </g>
          ),
        )}
      </svg>
    </AbsoluteFill>
  );
}

/** In a video: the numbers listed appear one by one, the camera moves in on each, the pointer goes there. */
export function ShotVisual({ name, focus = [], D }) {
  const t = useT();
  const s = SHOTS[name];
  if (!s) return null;
  const order = focus.length ? focus : Object.keys(s.targets).filter((n) => n !== '0').map(Number);
  const slot = (D * 0.8) / Math.max(1, order.length);
  const when = (i) => 0.6 + i * slot;
  const vis = (n) => {
    const i = order.indexOf(Number(n));
    if (i < 0) return 0;
    return interpolate(t, [when(i), when(i) + 0.35], [0, 1], clamp);
  };
  // Camera: from the whole screen, in towards the current target.
  const cur = Math.max(0, order.findIndex((_, i) => t < when(i + 1)) === -1 ? order.length - 1 : order.findIndex((_, i) => t < when(i + 1)));
  const target = s.targets[order[cur]];
  const zoomIn = interpolate(t, [when(0) - 0.3, when(0) + 0.6], [0, 1], clamp);
  const z = 1 + 0.22 * zoomIn;
  const cx = target ? target.x + target.w / 2 : 640;
  const cy = target ? target.y + target.h / 2 : 360;
  // Ease the camera between targets.
  const prev = s.targets[order[Math.max(0, cur - 1)]] ?? target;
  const mv = cur > 0 ? interpolate(t, [when(cur) - 0.2, when(cur) + 0.4], [0, 1], clamp) : 1;
  const px = prev ? prev.x + prev.w / 2 : cx;
  const py = prev ? prev.y + prev.h / 2 : cy;
  const fx = px + (cx - px) * mv;
  const fy = py + (cy - py) * mv;
  const tx = 640 - fx * z;
  const ty = 360 - fy * z;
  const shift = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ox = shift(tx, 1280 - 1280 * z, 0);
  const oy = shift(ty, 720 - 720 * z, 0);
  return (
    <svg width="100%" height="100%" viewBox="0 0 1280 720" style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(${zoomIn ? ox : 0} ${zoomIn ? oy : 0}) scale(${z})`}>
        <s.Draw vis={vis} />
        {order.map((n) => {
          const tg = s.targets[n];
          if (!tg) return null;
          const v = vis(n);
          return (
            <g key={n}>
              <Hl {...tg} v={v} />
              {n !== 0 && <Num x={tg.x + tg.w + 2} y={tg.y - 4} n={n} v={v} />}
            </g>
          );
        })}
        {target && <Pointer x={fx + 10} y={fy + 8} scale={1.1} pressed={interpolate(t, [when(cur) + 0.3, when(cur) + 0.45, when(cur) + 0.6], [0, 1, 0], clamp)} />}
      </g>
    </svg>
  );
}
