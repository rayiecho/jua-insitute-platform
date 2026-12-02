// Still pictures for lessons (1280 × 720), drawn with the same parts as the videos: the Start
// menu, the desktop, Save As, the account form and the email window, each with numbered gold
// circles. Rendered by scripts/hub/make-pictures.mjs into each lesson's images/ folder.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, Pointer } from './kit';
import { AppIcon, F, Item, Label, Screen, Taskbar, Win, BLUE } from './ui';
import { SHOTS, ShotPicture } from './shots';

function Num({ x, y, n }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={26} fill={C.gold} stroke={C.ink} strokeWidth="4" />
      <text y={10} textAnchor="middle" fontSize="28" fontWeight="800" fontFamily={F} fill={C.ink}>
        {n}
      </text>
    </g>
  );
}
function Hl({ x, y, w, h, r = 10 }) {
  return <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={r} fill="none" stroke={C.gold} strokeWidth="6" />;
}

const Frame = ({ children }) => (
  <AbsoluteFill style={{ background: C.cream }}>
    <svg width="1280" height="720" viewBox="0 0 1280 720">
      {children}
    </svg>
  </AbsoluteFill>
);

function ShutDown() {
  // Start menu open (1), Power button (2), its menu with Shut down (3).
  const M = { x: 10, y: 150 }; // menu position on the screen
  return (
    <Frame>
      <g transform="translate(150 60) scale(1.1)">
        <Screen w={900} h={540} x={0}>
          {[['bin', 'Recycle Bin'], ['folder', 'Documents']].map(([k, n], i) => (
            <Item key={k} kind={k} name={n} x={30} y={20 + i * 88} s={46} />
          ))}
          <g transform={`translate(${M.x} ${M.y})`}>
            <rect x={0} y={0} width={380} height={330} rx={14} fill={C.white} stroke={C.ink} strokeWidth="3" />
            <text x={22} y={38} fontSize="20" fontWeight="700" fontFamily={F} fill={C.ink}>
              Start
            </text>
            {[['folder', 'Documents'], ['calc', 'Calculator'], ['notepad', 'Notepad']].map(([k, n], i) => (
              <g key={k}>
                <AppIcon kind={k} x={22} y={56 + i * 44} s={30} />
                <text x={64} y={78 + i * 44} fontSize="18" fontFamily={F} fill={C.ink}>
                  {n}
                </text>
              </g>
            ))}
            <line x1={0} y1={268} x2={380} y2={268} stroke={C.line} strokeWidth="2" />
            <g transform="translate(18 278)">
              <circle cx={22} cy={22} r={20} fill="#f3eee4" />
              <path d="M22 10 V22 M14 15 A11 11 0 1 0 30 15" stroke={C.ink} strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
            <g transform="translate(70 150)">
              <rect x={0} y={0} width={190} height={124} rx={10} fill={C.white} stroke={C.ink} strokeWidth="2.5" />
              {['Sleep', 'Shut down', 'Restart'].map((t, i) => (
                <g key={t}>
                  {i === 1 && <rect x={6} y={6 + i * 38} width={178} height={36} rx={6} fill={C.gold} opacity="0.5" />}
                  <text x={20} y={30 + i * 38} fontSize="18" fontWeight={i === 1 ? 700 : 400} fontFamily={F} fill={C.ink}>
                    {t}
                  </text>
                </g>
              ))}
            </g>
            <Hl x={18} y={280} w={44} h={40} r={20} />
            <Num x={100} y={300} n={2} />
            <Hl x={76} y={194} w={178} h={36} />
            <Num x={290} y={212} n={3} />
            <Pointer x={200} y={214} scale={1.1} />
          </g>
          <Taskbar w={900} y={488} />
          <Hl x={14} y={491} w={46} h={46} />
          <Num x={96} y={514} n={1} />
        </Screen>
      </g>
      <g transform="translate(1130 300)">
        {['1  Start', '2  Power', '3  Shut down'].map((t, i) => (
          <Label key={t} x={0} y={i * 70} text={t} tone="ink" size={22} />
        ))}
      </g>
    </Frame>
  );
}

function DesktopLabelled() {
  return (
    <Frame>
      <g transform="translate(140 50) scale(1.1)">
        <Screen w={900} h={540} x={0}>
          {[['bin', 'Recycle Bin'], ['folder', 'Documents'], ['calc', 'Calculator'], ['notepad', 'Notepad'], ['browser', 'Browser']].map(([k, n], i) => (
            <Item key={k} kind={k} name={n} x={30} y={16 + i * 92} s={46} />
          ))}
          <Taskbar w={900} y={488} />
          <rect x={14} y={4} width={80} height={470} rx={10} fill="none" stroke={C.gold} strokeWidth="5" />
          <rect x={2} y={486} width={896} height={52} rx={6} fill="none" stroke={C.gold} strokeWidth="5" />
        </Screen>
        <Label x={340} y={110} text="← Icons: open apps, folders and files" tone="ink" size={22} anchor="start" />
        <Label x={560} y={300} text="The desktop: your work table" tone="white" size={24} />
        <Label x={600} y={456} text="Taskbar: open apps live here ↓" tone="ink" size={22} />
        <Label x={160} y={456} text="Start ↓" tone="gold" size={22} />
      </g>
    </Frame>
  );
}

function SaveAs() {
  return (
    <Frame>
      <g transform="translate(130 70)">
        <Win x={0} y={0} w={1020} h={560} title="Save As">
          <rect x={0} y={0} width={260} height={524} fill="#f6f1e6" />
          {['Desktop', 'Documents', 'Pictures', 'Downloads'].map((s, i) => (
            <g key={s}>
              {s === 'Documents' && <rect x={10} y={18 + i * 52} width={240} height={44} rx={8} fill={C.gold} opacity="0.5" />}
              <AppIcon kind="folder" x={22} y={26 + i * 52} s={28} />
              <text x={62} y={48 + i * 52} fontSize="20" fontFamily={F} fill={C.ink}>
                {s}
              </text>
            </g>
          ))}
          {['Letter', 'Prices'].map((n, i) => (
            <Item key={n} kind={i ? 'sheet' : 'doc'} name={n} x={310 + i * 130} y={30} />
          ))}
          <text x={300} y={410} fontSize="20" fontFamily={F} fill={C.ink}>
            File name:
          </text>
          <rect x={420} y={384} width={420} height={44} rx={8} fill={C.white} stroke={C.ink} strokeWidth="2" />
          <text x={436} y={414} fontSize="21" fontFamily={F} fill={C.ink}>
            My first note
          </text>
          <rect x={860} y={452} width={130} height={46} rx={10} fill={C.gold} />
          <text x={925} y={482} textAnchor="middle" fontSize="21" fontWeight="700" fontFamily={F} fill={C.ink}>
            Save
          </text>
          <rect x={720} y={452} width={124} height={46} rx={10} fill={C.white} stroke={C.ink} strokeWidth="2" />
          <text x={782} y={482} textAnchor="middle" fontSize="20" fontFamily={F} fill={C.ink}>
            Cancel
          </text>
          <Hl x={10} y={70} w={240} h={44} />
          <Num x={250} y={70} n={1} />
          <Hl x={420} y={384} w={420} h={44} />
          <Num x={870} y={380} n={2} />
          <Hl x={860} y={452} w={130} h={46} />
          <Num x={1000} y={450} n={3} />
        </Win>
      </g>
    </Frame>
  );
}

function CreateAccount() {
  const rows = [
    ['First name', 'Achieng', 1],
    ['Last name', 'Otieno', 1],
    ['Username', 'achieng.otieno@gmail.com', 2],
    ['Password', '••••••••••••••••', 3],
  ];
  return (
    <Frame>
      <g transform="translate(290 40)">
        <Win x={0} y={0} w={700} h={640} title="Create your Google Account" buttons={false}>
          <text x={40} y={60} fontSize="30" fontWeight="700" fontFamily={F} fill={C.ink}>
            Create a Google Account
          </text>
          {rows.map(([label, value, n], i) => (
            <g key={label} transform={`translate(40 ${110 + i * 104})`}>
              <text x={0} y={0} fontSize="18" fontFamily={F} fill={C.ink} opacity="0.65">
                {label}
              </text>
              <rect x={0} y={12} width={560} height={56} rx={10} fill={C.white} stroke={C.ink} strokeWidth="2" />
              <text x={18} y={48} fontSize="22" fontFamily={F} fill={C.ink}>
                {value}
              </text>
              {(i !== 1 || true) && <Hl x={0} y={12} w={560} h={56} />}
              {i !== 1 && <Num x={600} y={40} n={n} />}
            </g>
          ))}
          <rect x={460} y={540} width={140} height={50} rx={25} fill={BLUE} />
          <text x={530} y={573} textAnchor="middle" fontSize="20" fontWeight="700" fontFamily={F} fill={C.white}>
            Next
          </text>
        </Win>
      </g>
    </Frame>
  );
}

function ComposeWindow() {
  return (
    <Frame>
      <g transform="translate(150 40)">
        <Win x={0} y={0} w={940} h={640} title="New message" buttons={false}>
          {[['To', 'ouma.buyer@example.com', 1, 40], ['Subject', 'Avocados for sale', 2, 100]].map(([l, v, n, y]) => (
            <g key={l}>
              <text x={24} y={y} fontSize="20" fontFamily={F} fill={C.ink} opacity="0.6">
                {l}
              </text>
              <text x={130} y={y} fontSize="21" fontFamily={F} fill={C.ink}>
                {v}
              </text>
              <line x1={16} y1={y + 18} x2={924} y2={y + 18} stroke={C.line} strokeWidth="2" />
              <Hl x={16} y={y - 28} w={908} h={42} />
              <Num x={960} y={y - 8} n={n} />
            </g>
          ))}
          <foreignObject x={24} y={140} width={880} height={300}>
            <div style={{ fontFamily: F, fontSize: 22, color: C.ink, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
              {'Dear Mr. Ouma,\n\nI have 200 avocados for sale at KSh 15 each. I can deliver on Friday.\n\nKind regards,\nAchieng Otieno'}
            </div>
          </foreignObject>
          <Hl x={16} y={140} w={908} h={300} />
          <Num x={960} y={290} n={3} />
          <g transform="translate(24 520)">
            <rect x={0} y={0} width={130} height={50} rx={25} fill={BLUE} />
            <text x={65} y={33} textAnchor="middle" fontSize="21" fontWeight="700" fontFamily={F} fill={C.white}>
              Send
            </text>
            <path d="M186 36 V14 a8 8 0 0 1 16 0 V38 a12 12 0 0 1 -24 0 V18" stroke={C.ink} strokeWidth="3.5" fill="none" strokeLinecap="round" transform="translate(0 2)" />
            <Hl x={0} y={0} w={130} h={50} r={25} />
            <Num x={65} y={-38} n={5} />
            <Hl x={170} y={2} w={46} h={46} />
            <Num x={193} y={-38} n={4} />
          </g>
        </Win>
      </g>
    </Frame>
  );
}

export const PICTURES = {
  'shut-down-steps': ShutDown,
  'desktop-labelled': DesktopLabelled,
  'save-as-dialog': SaveAs,
  'create-account-form': CreateAccount,
  'compose-window': ComposeWindow,
};

export function HubPicture({ name }) {
  if (SHOTS[name]) return <ShotPicture name={name} />;
  const P = PICTURES[name];
  return P ? <P /> : <AbsoluteFill style={{ background: C.cream }} />;
}
