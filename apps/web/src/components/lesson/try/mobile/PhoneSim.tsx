'use client';

import { useRef, useState } from 'react';
import { PracticeFrame, Toast } from '../shared';
import { AnswerBox, MONEY, SidePanel, useTaskRunner, weakPin, type MobileTask } from './shared';

/**
 * phone-sim: a pretend Android phone (Phones, money and safety online). Ordinary Android menu
 * names. Each action records a "fact" (e.g. "app_opened:Camera"); a task ticks when its check is
 * a recorded fact. Modes only change the starting state; every app is always there.
 * Checks: content/courses/phones-money-safety/NEW_CHECKS.md.
 */

type Start = {
  screen?: string;
  storage_used_percent?: number;
  battery_percent?: number;
  apps?: string[];
  large_videos?: number;
  search_results?: { name: string; maker: string; downloads: string; rating: number; permissions: string[]; safe: boolean }[];
  contacts?: string[];
  documents_on_table?: string[];
  data_usage?: { app: string; mb: number }[];
  screen_lock?: string;
  money_pin?: string;
  posts_to_review?: { text: string; safe: boolean }[];
};
type Props = { mode?: string; start?: Start; tasks: MobileTask[]; country?: 'KE' | 'RW'; onAllDone?: () => void };
type CoreProps = { start: Start; country: 'KE' | 'RW'; fact: (...f: string[]) => void; setCount: (k: string, n: number) => void; say: (text: string, tone?: 'good' | 'bad' | 'info') => void };

const DEFAULT_RESULTS: NonNullable<Start['search_results']> = [
  { name: 'Calculator', maker: 'Google LLC', downloads: '1B+', rating: 4.4, permissions: ['none'], safe: true },
  { name: 'Calculator PRO Free Money', maker: 'Win Cash Apps', downloads: '500+', rating: 2.1, permissions: ['contacts', 'SMS', 'location'], safe: false },
];
const PRIVACY_LABEL: Record<string, string> = { last_seen: 'Last seen and online', profile_photo: 'Profile photo', about: 'About', groups: 'Groups' };
const PRIVACY_VALUES: Record<string, string[]> = { last_seen: ['everyone', 'my_contacts', 'nobody'], profile_photo: ['everyone', 'my_contacts', 'nobody'], about: ['everyone', 'my_contacts', 'nobody'], groups: ['everyone', 'my_contacts'] };
const VALUE_LABEL: Record<string, string> = { everyone: 'Everyone', my_contacts: 'My contacts', nobody: 'Nobody' };

export function PhoneSimCore({ start, country, fact, setCount, say }: CoreProps) {
  const money = MONEY[country];
  const tally = useRef<Record<string, number>>({});
  const bump = (k: string, n = 1) => {
    tally.current[k] = (tally.current[k] ?? 0) + n;
    setCount(k, tally.current[k]);
  };

  // ---------------------------------------------------------------- phone state
  const [locked, setLocked] = useState(start.screen === 'lock');
  const [awake, setAwake] = useState(start.screen !== 'lock');
  const [stack, setStack] = useState<string[]>(['home']);
  const screen = stack.at(-1)!;
  const go = (s: string) => {
    setStack((st) => [...st, s]);
    if (s === 'camera') fact('app_opened:Camera');
  };
  const back = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
  const home = () => setStack(['home']);
  const openApp = (name: string, s: string) => {
    fact(`app_opened:${name}`);
    setStack(['home', s]);
  };
  const [shade, setShade] = useState(false);
  const [toggles, setToggles] = useState({ wifi: true, data: true, torch: false, bluetooth: false, battery: false, dataSaver: false, airplane: false });
  const [brightness, setBrightness] = useState(80);
  const [zoom, setZoom] = useState(1);
  // Settings and storage
  const [videos, setVideos] = useState(Array.from({ length: start.large_videos ?? 0 }, (_, i) => ({ name: `Old video ${i + 1}`, mb: [1400, 950, 1200, 800][i % 4], picked: false })));
  const [apps, setApps] = useState<string[]>(start.apps ?? ['Calculator', 'WhatsApp', 'Camera']);
  const usedPct = Math.max(30, (start.storage_used_percent ?? 54) - ((start.large_videos ?? 0) - videos.length) * 9 - ((start.apps?.length ?? 0) - (start.apps ? apps.length : 0)) * 4);
  // Play Store
  const results = start.search_results ?? DEFAULT_RESULTS;
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [viewed, setViewed] = useState<Set<string>>(new Set());
  const [installed, setInstalled] = useState<string[]>([]);
  const [autoUpdate, setAutoUpdate] = useState<'any' | 'wifi'>('any');
  // WhatsApp
  const contacts = start.contacts ?? ['Mama Grace', 'Brian', 'Chama Treasurer'];
  const [groups, setGroups] = useState<{ name: string; members: string[]; muted: boolean }[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [sent, setSent] = useState<Record<string, string[]>>({});
  const [recording, setRecording] = useState(false);
  const [privacy, setPrivacy] = useState<Record<string, string>>({ last_seen: 'everyone', profile_photo: 'everyone', about: 'everyone', groups: 'everyone' });
  const [privacyKey, setPrivacyKey] = useState('last_seen');
  const [autoDl, setAutoDl] = useState({ Photos: true, Audio: true, Videos: true, Documents: true });
  const [waTwoStep, setWaTwoStep] = useState<{ on: boolean; email: string }>({ on: false, email: '' });
  const [pinDraft, setPinDraft] = useState('');
  const [pinFirst, setPinFirst] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState('');
  const [caption, setCaption] = useState('');
  const [statusPhoto, setStatusPhoto] = useState(false);
  // Camera and Drive
  const [focus, setFocus] = useState<{ x: number; y: number } | null>(null);
  const [cameraFor, setCameraFor] = useState<'photo' | 'scan' | 'status'>('photo');
  const [scanned, setScanned] = useState<string | null>(null);
  const [photos, setPhotos] = useState(1);
  // Security
  const [screenLock, setScreenLock] = useState<{ type: string; pin: string }>({ type: start.screen_lock && start.screen_lock !== 'none' ? start.screen_lock : 'None', pin: '' });
  const [moneyPin, setMoneyPin] = useState(start.money_pin ?? '1234');
  const [pattern, setPattern] = useState<number[]>([]);
  const [password, setPassword] = useState('');
  const [googleTwoStep, setGoogleTwoStep] = useState(false);
  const [phoneNo, setPhoneNo] = useState('');
  const [codeDraft, setCodeDraft] = useState('');

  // ---------------------------------------------------------------- helpers
  const toggle = (k: keyof typeof toggles, label: string) => {
    const on = !toggles[k];
    setToggles((t) => ({ ...t, [k]: on, ...(k === 'airplane' ? { wifi: !on, data: !on } : {}) }));
    fact(`toggle_used:${label}`);
    if (k === 'battery' && on) fact('battery_saver_on');
    if (k === 'dataSaver' && on) fact('data_saver_on');
  };
  const setBright = (v: number) => {
    setBrightness(v);
    if (v < 60) fact('brightness_lowered');
  };
  const pinPad = (onOk: (pin: string) => void, min = 4, max = 6) => {
    const press = (k: string) => {
      if (k === '⌫') return setPinDraft((p) => p.slice(0, -1));
      if (k === 'OK') {
        if (pinDraft.length < min) return say(`Type at least ${min} numbers.`, 'bad');
        const p = pinDraft;
        setPinDraft('');
        return onOk(p);
      }
      if (pinDraft.length < max) setPinDraft((p) => p + k);
    };
    return (
      <div className="flex h-full flex-col">
        <div className="mt-3 flex justify-center gap-2">
          {Array.from({ length: Math.max(min, pinDraft.length) }).map((_, i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < pinDraft.length ? 'bg-[#0b57d0]' : 'border-2 border-[#0b57d0]/40'}`} />
          ))}
        </div>
        <div className="mt-auto grid grid-cols-3 gap-1.5 p-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((k) => (
            <button key={k} type="button" onClick={() => press(k)} className={`h-10 rounded-xl text-lg font-medium ${k === 'OK' ? 'bg-[#0b57d0] text-white' : 'bg-white shadow-sm'}`}>
              {k}
            </button>
          ))}
        </div>
      </div>
    );
  };
  const twice = (label: string, onDone: (pin: string) => void, check?: (pin: string) => string | null, min = 4, max = 6) =>
    pinPad(
      (p) => {
        if (!pinFirst) {
          const problem = check?.(p);
          if (problem) return say(problem, 'bad');
          setPinFirst(p);
          return say(`Type the same ${label} again to confirm it.`);
        }
        if (p !== pinFirst) {
          setPinFirst(null);
          return say('The two did not match. Start again.', 'bad');
        }
        setPinFirst(null);
        onDone(p);
      },
      min,
      max,
    );

  // ---------------------------------------------------------------- small UI parts
  const bar = ({ title, tone = 'bg-white text-[#1f1f1f]', right }: { title: string; tone?: string; right?: React.ReactNode }) => (
    <div className={`flex items-center gap-2 px-2 py-2.5 ${tone}`}>
      <button type="button" onClick={back} aria-label="Back" className="rounded-full px-2 text-xl leading-none hover:bg-black/10">
        ←
      </button>
      <span className="flex-1 truncate text-base font-semibold">{title}</span>
      {right}
    </div>
  );
  const row = ({ key, label, sub, onClick, icon, on }: { key?: string; label: string; sub?: string; onClick?: () => void; icon?: string; on?: boolean }) => (
    <button key={key} type="button" onClick={onClick} className={`flex w-full items-center gap-3 border-b border-black/5 px-3 py-2.5 text-left hover:bg-black/5 ${on ? 'bg-[#e8eef9]' : ''}`}>
      {icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8eef9] text-sm">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9rem] font-medium text-[#1f1f1f]">{label}</span>
        {sub && <span className="block truncate text-xs text-[#5f6368]">{sub}</span>}
      </span>
    </button>
  );
  const toggleRow = ({ label, sub, on, onClick }: { label: string; sub?: string; on: boolean; onClick: () => void }) => (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 border-b border-black/5 px-3 py-3 text-left hover:bg-black/5" aria-pressed={on}>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9rem] font-medium">{label}</span>
        {sub && <span className="block text-xs text-[#5f6368]">{sub}</span>}
      </span>
      <span className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-[#0b57d0]' : 'bg-[#c4c7c5]'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[1.4rem]' : 'left-0.5'}`} />
      </span>
    </button>
  );
  const blue = 'rounded-full bg-[#0b57d0] px-4 py-2 text-sm font-semibold text-white';
  const wa = 'bg-[#075e54] text-white';
  const field = 'w-full rounded-lg border-2 border-[#747775] px-3 py-2 text-sm outline-none focus:border-[#0b57d0]';

  // ---------------------------------------------------------------- screens
  const HOME_APPS: [string, string, string][] = [
    ['📞', 'Phone', 'phone'],
    ['💬', 'Messages', 'messages'],
    ['📷', 'Camera', 'camera'],
    ['🖼️', 'Gallery', 'gallery'],
    ['⚙️', 'Settings', 'settings'],
    ['▶️', 'Play Store', 'play'],
    ['🟢', 'WhatsApp', 'wa'],
    ['📁', 'Drive', 'drive'],
    ['💰', money.service, 'money'],
    ...apps.filter((a) => !['WhatsApp', 'Camera'].includes(a)).map((a) => ['📱', a, `app:${a}`] as [string, string, string]),
    ...installed.filter((a) => !apps.includes(a)).map((a) => ['🧮', a, `app:${a}`] as [string, string, string]),
  ];

  let body: React.ReactNode = null;
  const s = screen;
  if (s === 'home') {
    body = (
      <div className="flex h-full flex-col bg-gradient-to-b from-[#3b2d1c] via-[#7a5426] to-[#e8a93c] px-3 pt-6">
        <p className="text-center text-4xl font-light text-white">9:41</p>
        <p className="text-center text-xs text-white/80">Tuesday</p>
        <div className="mt-auto grid grid-cols-4 gap-y-3 pb-4">
          {HOME_APPS.map(([icon, label, to]) => (
            <button
              key={label}
              type="button"
              onClick={() => (to === 'camera' ? (setCameraFor('photo'), openApp('Camera', 'camera')) : openApp(label, to))}
              onContextMenu={(e) => {
                e.preventDefault();
                say(`Long press: ${label} shows more options, like App info and Uninstall.`);
              }}
              className="flex flex-col items-center gap-1 text-[0.65rem] font-medium text-white"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-xl shadow">{icon}</span>
              <span className="max-w-[4.2rem] truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  } else if (s === 'camera') {
    const doc = cameraFor === 'scan' || (start.documents_on_table?.length ?? 0) > 0;
    body = (
      <div className="relative flex h-full flex-col bg-black text-white">
        <div className="flex items-center justify-between px-3 py-2 text-xs">
          <button type="button" onClick={back} aria-label="Back" className="text-lg">
            ←
          </button>
          <span>{cameraFor === 'scan' ? 'Drive scan' : cameraFor === 'status' ? 'Status' : 'Photo'}</span>
          <span />
        </div>
        <div
          className="relative mx-2 flex-1 cursor-crosshair overflow-hidden rounded-lg bg-[#5a4630]"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setFocus({ x: e.clientX - r.left, y: e.clientY - r.top });
          }}
        >
          {doc ? (
            <div className={`absolute left-1/2 top-1/2 h-40 w-28 -translate-x-1/2 -translate-y-1/2 rotate-3 rounded bg-[#fbf7ef] p-2 shadow-lg transition ${focus ? '' : 'blur-[2px]'}`}>
              <div className="h-2 w-16 rounded bg-[#c8862b]" />
              <div className="mt-2 space-y-1">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="h-1 rounded bg-black/25" style={{ width: `${60 + ((i * 17) % 35)}%` }} />
                ))}
              </div>
              <p className="mt-2 text-center text-[0.5rem] font-bold text-black/60">CERTIFICATE</p>
            </div>
          ) : (
            <div className={`absolute inset-0 flex items-center justify-center text-6xl transition ${focus ? '' : 'blur-[2px]'}`}>🍅🍅🍅</div>
          )}
          {focus && <span className="pointer-events-none absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-yellow-300" style={{ left: focus.x, top: focus.y }} />}
          {!focus && <p className="absolute inset-x-0 bottom-2 text-center text-[0.65rem] text-white/80">Tap the screen to focus</p>}
        </div>
        <div className="flex justify-center py-3">
          <button
            type="button"
            aria-label="Take photo"
            onClick={() => {
              if (!focus) say('The picture is blurry. Tap the screen on the document first, so the camera focuses.', 'bad');
              else if (cameraFor === 'photo') fact('photo_taken_focused');
              setPhotos((n) => n + 1);
              if (cameraFor === 'scan') {
                if (!focus) return;
                setScanned(`Scan of ${start.documents_on_table?.[0] ?? 'document'}.pdf`);
                fact('document_scanned');
                say('Scanned and saved in Drive as a PDF.', 'good');
                setFocus(null);
                return setStack(['home', 'drive']);
              }
              if (cameraFor === 'status') {
                setStatusPhoto(true);
                setFocus(null);
                return setStack(['home', 'wa', 'wa:status-caption']);
              }
              if (focus) say('Photo taken, sharp and clear.', 'good');
              setFocus(null);
            }}
            className="h-14 w-14 rounded-full border-4 border-white bg-white/30"
          />
        </div>
      </div>
    );
  } else if (s === 'gallery') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Gallery" })}
        <div className="grid grid-cols-3 gap-0.5 p-0.5">
          {Array.from({ length: Math.max(3, photos + 2) }).map((_, i) => (
            <button key={i} type="button" onClick={() => go('photo')} className="aspect-square bg-gradient-to-br from-[#e8a93c] to-[#7a5426] text-2xl">
              {['🌄', '🍅', '👨‍👩‍👧', '🐐', '🌽'][i % 5]}
            </button>
          ))}
        </div>
      </div>
    );
  } else if (s === 'photo') {
    const pinch = (z: number) => {
      setZoom(Math.min(3, Math.max(1, z)));
      if (z > 1) fact('pinch_zoom_used');
    };
    body = (
      <div className="flex h-full flex-col bg-black">
        {bar({ title: "Photo", tone: "bg-black text-white" })}
        <div
          className="relative flex-1 touch-none overflow-hidden"
          onWheel={(e) => e.ctrlKey && pinch(zoom - e.deltaY / 200)}
          onTouchMove={(e) => {
            if (e.touches.length === 2) pinch(zoom + 0.03);
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center text-8xl transition-transform" style={{ transform: `scale(${zoom})` }}>
            🌄
          </div>
        </div>
        <div className="flex items-center justify-center gap-3 p-2 text-xs text-white">
          <button type="button" onClick={() => pinch(zoom - 0.5)} className="rounded-full bg-white/15 px-3 py-1">
            🤏 Pinch in
          </button>
          <button type="button" onClick={() => pinch(zoom + 0.5)} className="rounded-full bg-white/15 px-3 py-1">
            👐 Pinch out
          </button>
        </div>
      </div>
    );
  } else if (s === 'settings') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Settings" })}
        {row({ icon: "📶", label: "Network & internet", sub: `Wi-Fi, mobile data, data saver`, onClick: () => (fact('settings_opened:Network'), go('set:network')) })}
        {row({ icon: "🔋", label: "Battery", sub: `${start.battery_percent ?? 64}%${toggles.battery ? ' · Battery saver on' : ''}`, onClick: () => (fact('settings_opened:Battery'), go('set:battery')) })}
        {row({ icon: "☀️", label: "Display", sub: "Brightness, dark theme", onClick: () => (fact('settings_opened:Display'), go('set:display')) })}
        {row({ icon: "🗂️", label: "Storage", sub: `${usedPct}% used`, onClick: () => (fact('settings_opened:Storage'), go('set:storage')) })}
        {row({ icon: "📱", label: "Apps", sub: `${apps.length + installed.length} apps`, onClick: () => (fact('settings_opened:Apps'), go('set:apps')) })}
        {row({ icon: "🔒", label: "Security and privacy", sub: `Screen lock: ${screenLock.type}`, onClick: () => (fact('settings_opened:Security'), go('set:security')) })}
        {row({ icon: "G", label: "Google", sub: "Manage your Google Account", onClick: () => (fact('settings_opened:Google'), go('google')) })}
      </div>
    );
  } else if (s === 'set:network') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Network & internet" })}
        {toggleRow({ label: "Wi-Fi", sub: toggles.wifi ? 'Jua Hub' : 'Off', on: toggles.wifi, onClick: () => toggle('wifi', 'Wi-Fi') })}
        {toggleRow({ label: "Mobile data", on: toggles.data, onClick: () => toggle('data', 'Mobile data') })}
        {toggleRow({ label: "Data saver", sub: "Stops apps using data in the background", on: toggles.dataSaver, onClick: () => toggle('dataSaver', 'Data saver') })}
        {row({ label: "Data usage", sub: "See which apps use the most data", onClick: () => (fact('settings_opened:Data usage'), go('set:datausage')) })}
      </div>
    );
  } else if (s === 'set:datausage') {
    const list = start.data_usage ?? [
      { app: 'Video app', mb: 820 },
      { app: 'WhatsApp', mb: 310 },
    ];
    const max = Math.max(...list.map((d) => d.mb));
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Data usage" })}
        <p className="px-3 pt-1 text-xs text-[#5f6368]">This month: {list.reduce((a, d) => a + d.mb, 0).toLocaleString()} MB</p>
        {list.map((d) => (
          <button key={d.app} type="button" onClick={() => say(`${d.app} used ${d.mb} MB this month.`)} className="block w-full border-b border-black/5 px-3 py-2 text-left hover:bg-black/5">
            <span className="flex justify-between text-sm">
              <span className="font-medium">{d.app}</span>
              <span className="text-[#5f6368]">{d.mb} MB</span>
            </span>
            <span className="mt-1 block h-1.5 rounded bg-black/10">
              <span className="block h-full rounded bg-[#0b57d0]" style={{ width: `${(d.mb / max) * 100}%` }} />
            </span>
          </button>
        ))}
      </div>
    );
  } else if (s === 'set:battery') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Battery" })}
        <p className="px-3 py-3 text-3xl font-light">{start.battery_percent ?? 64}%</p>
        {toggleRow({ label: "Battery saver", sub: "Turns off background activity to make the battery last", on: toggles.battery, onClick: () => toggle('battery', 'Battery saver') })}
      </div>
    );
  } else if (s === 'set:display') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Display" })}
        <label className="block px-3 py-3 text-sm font-medium">
          Brightness
          <input type="range" min={5} max={100} value={brightness} onChange={(e) => setBright(Number(e.target.value))} aria-label="Brightness" className="mt-2 w-full accent-[#0b57d0]" />
        </label>
      </div>
    );
  } else if (s === 'set:storage') {
    const vidMb = videos.reduce((a, v) => a + v.mb, 0);
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Storage" })}
        <div className="px-3 py-2">
          <p className="text-2xl font-light">{usedPct}% used</p>
          <div className="mt-2 h-2 rounded bg-black/10">
            <div className={`h-full rounded ${usedPct > 85 ? 'bg-red-500' : 'bg-[#0b57d0]'}`} style={{ width: `${usedPct}%` }} />
          </div>
        </div>
        {row({ icon: "🎬", label: "Videos", sub: `${(vidMb / 1000).toFixed(1)} GB${videos.length ? ` · ${videos.length} large old videos` : ''}`, onClick: () => go('set:videos') })}
        {row({ icon: "📱", label: "Apps", sub: `${apps.length + installed.length} apps`, onClick: () => go('set:apps') })}
        {row({ icon: "🖼️", label: "Images", sub: "0.6 GB", onClick: () => say('Photos are not the biggest problem here. Look at Videos and Apps.') })}
      </div>
    );
  } else if (s === 'set:videos') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Videos" })}
        {!videos.length && <p className="p-3 text-sm text-[#5f6368]">No large videos left.</p>}
        {videos.map((v, i) => (
          <label key={v.name} className="flex items-center gap-3 border-b border-black/5 px-3 py-2.5 text-sm">
            <input type="checkbox" checked={v.picked} onChange={() => setVideos((vs) => vs.map((x, j) => (j === i ? { ...x, picked: !x.picked } : x)))} className="h-4 w-4 accent-[#0b57d0]" />
            <span className="flex-1">🎬 {v.name}</span>
            <span className="text-[#5f6368]">{(v.mb / 1000).toFixed(1)} GB</span>
          </label>
        ))}
        {videos.some((v) => v.picked) && (
          <div className="mt-auto p-3">
            <button
              type="button"
              className={`${blue} w-full`}
              onClick={() => {
                const n = videos.filter((v) => v.picked).length;
                setVideos((vs) => vs.filter((v) => !v.picked));
                bump('videos_deleted', n);
                say(`${n} video${n > 1 ? 's' : ''} deleted. Space is free again.`, 'good');
              }}
            >
              Delete {videos.filter((v) => v.picked).length}
            </button>
          </div>
        )}
      </div>
    );
  } else if (s === 'set:apps') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Apps" })}
        {[...apps, ...installed.filter((a) => !apps.includes(a))].map((a) => (
          <div key={a} className="flex items-center gap-3 border-b border-black/5 px-3 py-2.5 text-sm">
            <span className="flex-1 font-medium">📱 {a}</span>
            {['WhatsApp', 'Camera'].includes(a) ? (
              <span className="text-xs text-[#5f6368]">Needed</span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setApps((x) => x.filter((y) => y !== a));
                  setInstalled((x) => x.filter((y) => y !== a));
                  bump('apps_uninstalled');
                  say(`${a} uninstalled.`, 'good');
                }}
                className="rounded-full border border-[#747775] px-3 py-1 text-xs font-semibold text-[#0b57d0]"
              >
                Uninstall
              </button>
            )}
          </div>
        ))}
      </div>
    );
  } else if (s === 'set:security') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Security and privacy" })}
        <div className={`mx-3 my-2 rounded-2xl p-3 text-sm ${screenLock.type !== 'None' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
          {screenLock.type !== 'None' ? '✓ Your phone has a screen lock' : '⚠ Anyone can open this phone'}
        </div>
        {row({ label: "Screen lock", sub: screenLock.type, onClick: () => go('set:locktype') })}
        {row({ label: "Find My Device", sub: "On", onClick: () => say('Find My Device helps you find a lost phone. It is already on.') })}
      </div>
    );
  } else if (s === 'set:locktype') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Choose screen lock" })}
        {['None', 'Swipe', 'Pattern', 'PIN', 'Password'].map((t) => (
          row({ key: t, label: t, onClick: () => {
              if (t === 'PIN') return (setPinFirst(null), setPinDraft(''), go('set:pin'));
              if (t === 'Pattern') return (setPattern([]), setPinFirst(null), go('set:pattern'));
              if (t === 'Password') return say('A password works too. In this practice, choose PIN or Pattern.');
              say(`${t} does not protect your phone: anyone can open it.`, 'bad');
            } })
        ))}
      </div>
    );
  } else if (s === 'set:pin') {
    body = (
      <div className="flex h-full flex-col bg-[#f3f6fc]">
        {bar({ title: pinFirst ? 'Confirm your PIN' : 'Choose your PIN', tone: "bg-[#f3f6fc]" })}
        <p className="px-4 text-center text-xs text-[#5f6368]">Practice only: never type a PIN you really use.</p>
        {twice('PIN', (p) => {
          setScreenLock({ type: 'PIN', pin: p });
          fact('screen_lock_set');
          if (p !== moneyPin) fact('pins_different');
          say(p === moneyPin ? 'Screen lock set. But it is the same as your money PIN: make them different!' : 'Screen lock set.', p === moneyPin ? 'bad' : 'good');
          setStack(['home', 'settings', 'set:security']);
        })}
      </div>
    );
  } else if (s === 'set:pattern') {
    body = (
      <div className="flex h-full flex-col bg-[#f3f6fc]">
        {bar({ title: pinFirst ? 'Draw it again' : 'Draw a pattern', tone: "bg-[#f3f6fc]" })}
        <p className="px-4 text-center text-xs text-[#5f6368]">Tap at least 4 dots in order.</p>
        <div className="mx-auto mt-4 grid grid-cols-3 gap-6">
          {Array.from({ length: 9 }).map((_, i) => (
            <button key={i} type="button" aria-label={`Dot ${i + 1}`} onClick={() => !pattern.includes(i) && setPattern((p) => [...p, i])} className={`h-10 w-10 rounded-full ${pattern.includes(i) ? 'bg-[#0b57d0]' : 'bg-black/20'}`}>
              <span className="text-xs text-white">{pattern.includes(i) ? pattern.indexOf(i) + 1 : ''}</span>
            </button>
          ))}
        </div>
        <div className="mt-auto flex justify-between p-3">
          <button type="button" onClick={() => setPattern([])} className="rounded-full px-4 py-2 text-sm font-semibold text-[#0b57d0]">
            Clear
          </button>
          <button
            type="button"
            className={blue}
            onClick={() => {
              if (pattern.length < 4) return say('Use at least 4 dots.', 'bad');
              const p = pattern.join('');
              setPattern([]);
              if (!pinFirst) return (setPinFirst(p), say('Draw the same pattern again.'));
              if (p !== pinFirst) return (setPinFirst(null), say('The patterns were different. Start again.', 'bad'));
              setPinFirst(null);
              setScreenLock({ type: 'Pattern', pin: '' });
              fact('screen_lock_set', 'pins_different');
              say('Pattern lock set.', 'good');
              setStack(['home', 'settings', 'set:security']);
            }}
          >
            Next
          </button>
        </div>
      </div>
    );
  } else if (s === 'google') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Google Account" })}
        <div className="flex flex-col items-center gap-1 py-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#c8862b] text-xl font-semibold text-white">A</span>
          <p className="text-sm font-semibold">Achieng Otieno</p>
        </div>
        {row({ label: "Security", sub: "2-Step Verification, password", onClick: () => go('google:security') })}
      </div>
    );
  } else if (s === 'google:security') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Security" })}
        {row({ label: "2-Step Verification", sub: googleTwoStep ? 'On' : 'Off', onClick: () => (googleTwoStep ? say('2-Step Verification is already on.') : (setPhoneNo(''), go('google:2sv'))) })}
        {row({ label: "Password", sub: password ? 'Changed just now' : 'Last changed 2 years ago', onClick: () => go('google:password') })}
      </div>
    );
  } else if (s === 'google:password') {
    const len = password.length;
    body = (
      <PasswordScreen
        bar={bar({ title: "Password" })}
        onSave={(p) => {
          setPassword(p);
          if (p.length >= 12) {
            fact('password_strong');
            say('Strong password saved. Long is strong!', 'good');
            back();
          } else say('Too short. Use at least 12 characters, like a short sentence: MyGoatEats3Mangoes!', 'bad');
        }}
        length={len}
      />
    );
  } else if (s === 'google:2sv') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "2-Step Verification" })}
        <div className="space-y-3 px-4">
          <p className="text-sm text-[#5f6368]">Google will send a code to your phone when someone signs in on a new device.</p>
          <input value={phoneNo} onChange={(e) => setPhoneNo(e.target.value.replace(/[^\d +]/g, ''))} placeholder="Your phone number" inputMode="tel" className={field} />
          <button
            type="button"
            className={blue}
            onClick={() => {
              if (phoneNo.replace(/\D/g, '').length < 9) return say('Type a phone number first (practice: any 10 numbers).', 'bad');
              setCodeDraft('');
              go('google:2sv-code');
            }}
          >
            Send code
          </button>
        </div>
      </div>
    );
  } else if (s === 'google:2sv-code') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Enter the code" })}
        <div className="space-y-3 px-4">
          <p className="rounded-xl bg-[#f3f6fc] p-3 text-xs">💬 SMS: G-482913 is your Google verification code. Don&apos;t share it.</p>
          <input value={codeDraft} onChange={(e) => setCodeDraft(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-number code" inputMode="numeric" className={field} />
          <button
            type="button"
            className={blue}
            onClick={() => {
              if (codeDraft !== '482913') return say('That is not the code in the SMS.', 'bad');
              setGoogleTwoStep(true);
              fact('two_step_on:Google');
              say('2-Step Verification is on for your Google account.', 'good');
              setStack(['home', 'settings', 'google', 'google:security']);
            }}
          >
            Turn on
          </button>
        </div>
      </div>
    );
  } else if (s === 'play') {
    body = (
      <div className="h-full bg-white">
        <div className="flex items-center gap-2 px-2 py-2">
          <button type="button" onClick={back} aria-label="Back" className="px-2 text-xl">
            ←
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!query.trim()) return;
              setSearched(true);
              fact(`search_done:${query.trim().toLowerCase()}`, 'search_done');
            }}
            className="flex flex-1 items-center rounded-full bg-[#f1f3f4] px-3"
          >
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for apps" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" />
            <button type="submit" aria-label="Search" className="text-sm">
              🔍
            </button>
          </form>
          <button type="button" aria-label="Play Store settings" onClick={() => go('play:settings')} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c8862b] text-sm font-semibold text-white">
            A
          </button>
        </div>
        {!searched && <p className="px-4 pt-6 text-center text-sm text-[#5f6368]">Search for an app. Tap your picture (top right) for settings.</p>}
        {searched &&
          results.map((r) => (
            <button
              key={r.name}
              type="button"
              onClick={() => {
                const v = new Set(viewed).add(r.name);
                setViewed(v);
                setCount('details_viewed', v.size);
                go(`play:app:${r.name}`);
              }}
              className="flex w-full items-center gap-3 border-b border-black/5 px-3 py-2.5 text-left hover:bg-black/5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8eef9] text-xl">🧮</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{r.name}</span>
                <span className="block truncate text-xs text-[#5f6368]">{r.maker}</span>
                <span className="block text-xs text-[#5f6368]">
                  {r.rating} ★ · {r.downloads}
                </span>
              </span>
            </button>
          ))}
      </div>
    );
  } else if (s.startsWith('play:app:')) {
    const r = results.find((x) => x.name === s.slice(9))!;
    const has = installed.includes(r.name);
    body = (
      <div className="h-full overflow-y-auto bg-white">
        {bar({ title: r.name, right: <span className="px-2 text-lg">⋮</span> })}
        <div className="px-4">
          <p className="text-xs text-[#0b57d0]">{r.maker}</p>
          <div className="mt-2 flex gap-4 text-center text-xs">
            <span>
              <b className="block text-sm">{r.rating} ★</b>rating
            </span>
            <span>
              <b className="block text-sm">{r.downloads}</b>downloads
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (has) return;
              setInstalled((x) => [...x, r.name]);
              if (r.safe) {
                fact(`app_installed:${r.name}`);
                say(`${r.name} installed from a trusted maker.`, 'good');
              } else say(`Careful! ${r.name} asks for your ${r.permissions.join(', ')}. A calculator does not need that. Uninstall it in Settings › Apps.`, 'bad');
            }}
            className={`mt-3 w-full ${has ? 'rounded-full border border-[#747775] py-2 text-sm font-semibold text-[#0b57d0]' : blue}`}
          >
            {has ? 'Installed' : 'Install'}
          </button>
          <p className="mt-4 text-sm font-semibold">This app may ask to use</p>
          <ul className="mt-1 text-sm text-[#5f6368]">
            {r.permissions.map((p) => (
              <li key={p}>• {p === 'none' ? 'Nothing special' : p}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              fact(`app_reported:${r.name}`);
              say(r.safe ? 'Reported. (This one looked safe, though!)' : 'Reported as suspicious. Thank you for keeping others safe.', r.safe ? 'info' : 'good');
            }}
            className="mt-5 text-sm font-semibold text-[#b3261e]"
          >
            ⚑ Flag as inappropriate (report)
          </button>
        </div>
      </div>
    );
  } else if (s === 'play:settings') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Settings · Network preferences" })}
        <p className="px-3 pt-2 text-sm font-semibold">Auto-update apps</p>
        {(
          [
            ['any', 'Over any network', 'Data charges may apply'],
            ['wifi', 'Over Wi-Fi only', 'Saves your mobile data'],
          ] as const
        ).map(([v, l, sub]) => (
          <button
            key={v}
            type="button"
            onClick={() => {
              setAutoUpdate(v);
              if (v === 'wifi') fact('updates_wifi_only');
            }}
            className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-black/5"
          >
            <span className={`h-5 w-5 rounded-full border-2 ${autoUpdate === v ? 'border-[#0b57d0] bg-[#0b57d0] shadow-[inset_0_0_0_3px_white]' : 'border-[#747775]'}`} />
            <span>
              <span className="block text-sm">{l}</span>
              <span className="block text-xs text-[#5f6368]">{sub}</span>
            </span>
          </button>
        ))}
      </div>
    );
  } else if (s === 'wa') {
    body = (
      <div className="h-full bg-white">
        <div className={`flex items-center gap-2 px-2 py-2.5 ${wa}`}>
          <button type="button" onClick={back} aria-label="Back" className="px-2 text-xl">
            ←
          </button>
          <span className="flex-1 text-lg font-semibold">WhatsApp</span>
          <button type="button" aria-label="Camera for status" onClick={() => (setCameraFor('status'), go('camera'))} className="px-1">
            📷
          </button>
          <button type="button" aria-label="Menu" onClick={() => go('wa:menu')} className="px-2 text-xl">
            ⋮
          </button>
        </div>
        {[...groups.map((g) => g.name), ...contacts].map((c) => (
          <button key={c} type="button" onClick={() => go(`wa:chat:${c}`)} className="flex w-full items-center gap-3 border-b border-black/5 px-3 py-2.5 text-left hover:bg-black/5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dfe5e7] text-sm font-semibold text-[#54656f]">{groups.some((g) => g.name === c) ? '👥' : c[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                {c} {groups.find((g) => g.name === c)?.muted ? '🔇' : ''}
              </span>
              <span className="block truncate text-xs text-[#667781]">{sent[c]?.at(-1) ?? 'Tap to chat'}</span>
            </span>
          </button>
        ))}
        <p className="px-3 pt-3 text-xs text-[#667781]">⋮ (top right) has New group and Settings. 📷 posts a status.</p>
      </div>
    );
  } else if (s === 'wa:menu') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "WhatsApp", tone: wa })}
        {row({ label: "New group", onClick: () => (setPicked([]), go('wa:newgroup')) })}
        {row({ label: "Settings", onClick: () => go('wa:settings') })}
      </div>
    );
  } else if (s === 'wa:newgroup') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Add members", tone: wa })}
        {contacts.map((c) => (
          <label key={c} className="flex items-center gap-3 border-b border-black/5 px-3 py-2.5 text-sm">
            <input type="checkbox" checked={picked.includes(c)} onChange={() => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))} className="h-4 w-4 accent-[#008069]" />
            {c}
          </label>
        ))}
        <div className="mt-auto p-3">
          <button type="button" onClick={() => (picked.length ? (setGroupName(''), go('wa:groupname')) : say('Choose at least one member.', 'bad'))} className="w-full rounded-full bg-[#008069] py-2 text-sm font-semibold text-white">
            Next →
          </button>
        </div>
      </div>
    );
  } else if (s === 'wa:groupname') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "New group", tone: wa })}
        <div className="space-y-2 p-3">
          <input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Group name" className={field} />
          <p className="text-xs text-[#667781]">Members: {picked.join(', ')}</p>
          <button
            type="button"
            onClick={() => {
              const name = groupName.trim();
              if (!name) return say('Type a group name.', 'bad');
              setGroups((g) => [...g, { name, members: picked, muted: false }]);
              fact(`group_created:${name}`, 'group_created');
              setStack(['home', 'wa', `wa:chat:${name}`]);
            }}
            className="w-full rounded-full bg-[#008069] py-2 text-sm font-semibold text-white"
          >
            Create group
          </button>
        </div>
      </div>
    );
  } else if (s.startsWith('wa:chat:')) {
    const name = s.slice(8);
    const g = groups.find((x) => x.name === name);
    body = (
      <div className="flex h-full flex-col bg-[#efeae2]">
        {bar({ title: name, tone: wa, right: g ? <button type="button" aria-label="Group menu" onClick={() => go(`wa:mute:${name}`)} className="px-2 text-xl">⋮</button> : undefined })}
        <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
          {(sent[name] ?? []).map((m, i) => (
            <div key={i} className="ml-auto w-fit max-w-[80%] rounded-lg bg-[#d9fdd3] px-2.5 py-1.5 text-xs shadow-sm">
              {m}
            </div>
          ))}
          {recording && <p className="text-center text-xs text-red-700">● Recording… 0:03</p>}
        </div>
        <div className="flex items-center gap-1.5 p-2">
          <button type="button" aria-label="Attach" onClick={() => go(`wa:attach:${name}`)} className="rounded-full bg-white px-2.5 py-2 text-sm">
            📎
          </button>
          <span className="flex-1 rounded-full bg-white px-3 py-2 text-xs text-[#667781]">Message</span>
          <button
            type="button"
            aria-label={recording ? 'Send voice note' : 'Record voice note'}
            onClick={() => {
              if (!recording) return setRecording(true);
              setRecording(false);
              setSent((x) => ({ ...x, [name]: [...(x[name] ?? []), '🎤 Voice note 0:03'] }));
              fact('voice_note_sent', `voice_note_sent:${name}`);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${recording ? 'bg-red-600' : 'bg-[#008069]'}`}
          >
            {recording ? '➤' : '🎤'}
          </button>
        </div>
      </div>
    );
  } else if (s.startsWith('wa:mute:')) {
    const name = s.slice(8);
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Mute notifications", tone: wa })}
        {['8 hours', '1 week', 'Always'].map((d) => (
          row({ key: d, label: d, onClick: () => {
              setGroups((gs) => gs.map((x) => (x.name === name ? { ...x, muted: true } : x)));
              fact(`group_muted:${name}`, 'group_muted');
              say(`${name} muted for ${d.toLowerCase()}.`, 'good');
              back();
            } })
        ))}
      </div>
    );
  } else if (s.startsWith('wa:attach:')) {
    const name = s.slice(10);
    body = (
      <div className="h-full bg-white">
        {bar({ title: `Send to ${name}`, tone: wa })}
        {row({ icon: "📄", label: "Document", sub: "Sends the file as it is: sharp and clear", onClick: () => go(`wa:doc:${name}`) })}
        {row({ icon: "🖼️", label: "Gallery", sub: "Sends a photo (WhatsApp makes it smaller)", onClick: () => (setSent((x) => ({ ...x, [name]: [...(x[name] ?? []), '🖼️ Photo'] })), say('That sends a photo, which WhatsApp makes smaller and less clear. For certificates and forms, choose Document.', 'info'), back()) })}
        {row({ icon: "📷", label: "Camera", onClick: () => (setCameraFor('photo'), go('camera')) })}
      </div>
    );
  } else if (s.startsWith('wa:doc:')) {
    const name = s.slice(7);
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Choose a document", tone: wa })}
        {scanned ? (
          row({ icon: "📄", label: scanned, sub: "Drive · PDF", onClick: () => {
              setSent((x) => ({ ...x, [name]: [...(x[name] ?? []), `📄 ${scanned}`] }));
              fact('sent_as_document');
              say('Sent as a document: it arrives sharp, and can be printed.', 'good');
              setStack(['home', 'wa', `wa:chat:${name}`]);
            } })
        ) : (
          <p className="p-3 text-sm text-[#667781]">No documents yet. Scan one with Drive first (Drive, then +, then Scan).</p>
        )}
      </div>
    );
  } else if (s === 'wa:status-caption') {
    body = (
      <div className="flex h-full flex-col bg-black text-white">
        {bar({ title: "Status", tone: "bg-black text-white" })}
        <div className="flex flex-1 items-center justify-center text-7xl">{statusPhoto ? '🍅🍅' : ''}</div>
        <div className="flex gap-2 p-2">
          <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Add a caption…" className="min-w-0 flex-1 rounded-full bg-white/15 px-3 py-2 text-sm text-white outline-none" />
          <button
            type="button"
            aria-label="Post status"
            onClick={() => {
              fact('status_posted');
              say('Status posted. Your contacts can see it for 24 hours.', 'good');
              setCaption('');
              setStack(['home', 'wa']);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#008069]"
          >
            ➤
          </button>
        </div>
      </div>
    );
  } else if (s === 'wa:settings') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Settings", tone: wa })}
        {row({ icon: "🔑", label: "Account", sub: "Two-step verification, change number", onClick: () => go('wa:account') })}
        {row({ icon: "🔒", label: "Privacy", sub: "Last seen, profile photo, groups", onClick: () => go('wa:privacy') })}
        {row({ icon: "💾", label: "Storage and data", sub: "Network usage, auto-download", onClick: () => go('wa:storage') })}
      </div>
    );
  } else if (s === 'wa:privacy') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Privacy", tone: wa })}
        {Object.keys(PRIVACY_LABEL).map((k) => (
          row({ key: k, label: k === 'groups' ? 'Groups (who can add me)' : PRIVACY_LABEL[k], sub: VALUE_LABEL[privacy[k]], onClick: () => (setPrivacyKey(k), go('wa:privacy-choice')) })
        ))}
      </div>
    );
  } else if (s === 'wa:privacy-choice') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: PRIVACY_LABEL[privacyKey], tone: wa })}
        {PRIVACY_VALUES[privacyKey].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => {
              setPrivacy((p) => ({ ...p, [privacyKey]: v }));
              fact(`privacy_setting:${privacyKey}=${v}`);
              if (privacyKey === 'groups') fact(`group_privacy:${v}`);
              back();
            }}
            className="flex w-full items-center gap-3 px-3 py-3 text-left text-sm hover:bg-black/5"
          >
            <span className={`h-5 w-5 rounded-full border-2 ${privacy[privacyKey] === v ? 'border-[#008069] bg-[#008069] shadow-[inset_0_0_0_3px_white]' : 'border-[#667781]'}`} />
            {VALUE_LABEL[v]}
          </button>
        ))}
      </div>
    );
  } else if (s === 'wa:storage') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Storage and data", tone: wa })}
        <p className="px-3 pt-2 text-xs font-semibold text-[#008069]">Media auto-download</p>
        {row({ label: "When using mobile data", sub: Object.entries(autoDl).filter(([, v]) => v).map(([k]) => k).join(', ') || 'No media', onClick: () => go('wa:autodl') })}
        {row({ label: "When connected on Wi-Fi", sub: "All media", onClick: () => say('Wi-Fi is fine: it does not use your bundle.') })}
      </div>
    );
  } else if (s === 'wa:autodl') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "When using mobile data", tone: wa })}
        {(Object.keys(autoDl) as (keyof typeof autoDl)[]).map((k) => (
          <label key={k} className="flex items-center gap-3 border-b border-black/5 px-3 py-3 text-sm">
            <input
              type="checkbox"
              checked={autoDl[k]}
              onChange={() => {
                const next = { ...autoDl, [k]: !autoDl[k] };
                setAutoDl(next);
                if (!next.Videos) fact('whatsapp_autodownload_off');
              }}
              className="h-4 w-4 accent-[#008069]"
            />
            {k}
          </label>
        ))}
        <p className="px-3 pt-2 text-xs text-[#667781]">Untick Videos (and anything else big) so they only download when you tap them.</p>
      </div>
    );
  } else if (s === 'wa:account') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Account", tone: wa })}
        {row({ label: "Two-step verification", sub: waTwoStep.on ? `On${waTwoStep.email ? ' · email added' : ''}` : 'Off', onClick: () => (waTwoStep.on ? go('wa:2sv-email') : (setPinFirst(null), setPinDraft(''), go('wa:2sv-pin'))) })}
        {row({ label: "Change number", onClick: () => say('Not part of this practice.') })}
      </div>
    );
  } else if (s === 'wa:2sv-pin') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: pinFirst ? 'Confirm your PIN' : 'Create a 6-digit PIN', tone: wa })}
        <p className="px-4 text-center text-xs text-[#667781]">You will be asked for it when you register WhatsApp on a new phone. Practice only.</p>
        {twice(
          'PIN',
          (p) => {
            setWaTwoStep({ on: true, email: '' });
            fact('two_step_on:WhatsApp');
            say(`Two-step verification is on (PIN ${'•'.repeat(p.length)}). Now add an email in case you forget it.`, 'good');
            setEmailDraft('');
            setStack(['home', 'wa', 'wa:settings', 'wa:account', 'wa:2sv-email']);
          },
          (p) => (p.length !== 6 ? 'Use exactly 6 numbers.' : weakPin(p) ? 'Too easy to guess. Choose 6 numbers only you know.' : null),
          6,
          6,
        )}
      </div>
    );
  } else if (s === 'wa:2sv-email') {
    body = (
      <div className="flex h-full flex-col bg-white">
        {bar({ title: "Add email address", tone: wa })}
        <div className="space-y-2 p-3">
          <p className="text-xs text-[#667781]">If you forget your PIN, WhatsApp sends a reset link to this email.</p>
          <input value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} placeholder="you@example.com" className={field} />
          <button
            type="button"
            onClick={() => {
              if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(emailDraft.trim())) return say('Type an email address, like achieng.otieno@gmail.com', 'bad');
              setWaTwoStep((w) => ({ ...w, email: emailDraft.trim() }));
              fact('recovery_email_added:WhatsApp');
              say('Recovery email added.', 'good');
              setStack(['home', 'wa', 'wa:settings', 'wa:account']);
            }}
            className="w-full rounded-full bg-[#008069] py-2 text-sm font-semibold text-white"
          >
            Save
          </button>
        </div>
      </div>
    );
  } else if (s === 'drive') {
    body = (
      <div className="relative flex h-full flex-col bg-white">
        {bar({ title: "Drive" })}
        <div className="flex-1">
          {scanned ? row({ icon: "📄", label: scanned, sub: "PDF · just now" }) : <p className="p-4 text-sm text-[#5f6368]">No files yet. Tap + to add or scan.</p>}
        </div>
        <button type="button" aria-label="New" onClick={() => go('drive:new')} className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c2e7ff] text-2xl shadow-lg">
          +
        </button>
      </div>
    );
  } else if (s === 'drive:new') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "Create new" })}
        {row({ icon: "📁", label: "Folder", onClick: () => say('Not needed now. Choose Scan.') })}
        {row({ icon: "⬆️", label: "Upload", onClick: () => say('Not needed now. Choose Scan.') })}
        {row({ icon: "📸", label: "Scan", sub: "Use the camera to make a PDF", onClick: () => (setCameraFor('scan'), setFocus(null), go('camera')) })}
      </div>
    );
  } else if (s === 'money') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: money.service, tone: "bg-[#1b5e20] text-white" })}
        {row({ label: "Send money", onClick: () => say('Sending money is practised in the mobile money lessons.') })}
        {row({ label: "My account", sub: "Balance, change PIN", onClick: () => go('money:account') })}
      </div>
    );
  } else if (s === 'money:account') {
    body = (
      <div className="h-full bg-white">
        {bar({ title: "My account", tone: "bg-[#1b5e20] text-white" })}
        {row({ label: "Change PIN", sub: "Practice PIN only", onClick: () => (setPinFirst(null), setPinDraft(''), go('money:pin')) })}
      </div>
    );
  } else if (s === 'money:pin') {
    body = (
      <div className="flex h-full flex-col bg-[#f1f8e9]">
        {bar({ title: pinFirst ? 'Confirm new PIN' : 'New practice PIN', tone: "bg-[#1b5e20] text-white" })}
        <p className="px-4 pt-1 text-center text-xs text-[#5f6368]">Old practice PIN: {moneyPin}. Choose a new one: not a birthday, not repeated numbers.</p>
        {twice(
          'PIN',
          (p) => {
            setMoneyPin(p);
            fact('money_pin_changed');
            if (!weakPin(p)) fact('money_pin_strong');
            if (screenLock.type === 'Pattern' || (screenLock.pin && screenLock.pin !== p)) fact('pins_different');
            say(screenLock.pin === p ? 'PIN changed, but it is the same as your screen lock. Make them different!' : 'Money PIN changed.', screenLock.pin === p ? 'bad' : 'good');
            setStack(['home', 'money', 'money:account']);
          },
          (p) => (weakPin(p) ? 'Too easy to guess: no 1234, no repeated numbers, no year of birth.' : p === moneyPin ? 'That is the old PIN. Choose a new one.' : null),
          4,
          4,
        )}
      </div>
    );
  } else if (s === 'phone' || s === 'messages' || s.startsWith('app:')) {
    body = (
      <div className="h-full bg-white">
        {bar({ title: s === 'phone' ? 'Phone' : s === 'messages' ? 'Messages' : s.slice(4) })}
        <p className="p-4 text-sm text-[#5f6368]">{s === 'messages' ? 'No new messages.' : 'This app opens. Nothing to do here for this task: press ○ to go home.'}</p>
      </div>
    );
  }

  // The lock screen covers everything until it is opened.
  const lockScreen = (
    <div className={`absolute inset-0 z-20 flex flex-col items-center ${awake ? 'bg-gradient-to-b from-[#1d2a44] to-[#3b2d1c]' : 'bg-black'} text-white`}>
      {awake && (
        <>
          <p className="mt-16 text-5xl font-light">9:41</p>
          <p className="text-sm text-white/70">Tuesday</p>
          <button
            type="button"
            onClick={() => {
              setLocked(false);
              fact('phone_unlocked');
            }}
            className="mt-auto mb-10 animate-pulse rounded-full bg-white/10 px-4 py-2 text-sm"
          >
            ⌃ Swipe up to unlock
          </button>
        </>
      )}
      {!awake && <p className="mt-auto mb-10 text-xs text-white/40">The screen is off. Press the power button.</p>}
    </div>
  );

  // Notification shade with quick switches.
  const shadePanel = (
    <div className="absolute inset-x-0 top-0 z-10 rounded-b-3xl bg-[#1f1f1f]/95 p-3 text-white shadow-2xl">
      <div className="grid grid-cols-3 gap-2 text-[0.65rem]">
        {(
          [
            ['wifi', 'Wi-Fi', '📶'],
            ['data', 'Mobile data', '⇅'],
            ['torch', 'Torch', '🔦'],
            ['bluetooth', 'Bluetooth', 'ᛒ'],
            ['battery', 'Battery saver', '🔋'],
            ['airplane', 'Aeroplane', '✈'],
          ] as const
        ).map(([k, label, icon]) => (
          <button key={k} type="button" onClick={() => toggle(k, label)} aria-pressed={toggles[k]} className={`rounded-xl px-1 py-2 ${toggles[k] ? 'bg-[#a8c7fa] text-[#062e6f]' : 'bg-white/10'}`}>
            <span className="block text-base">{icon}</span>
            {label}
          </button>
        ))}
      </div>
      <input type="range" min={5} max={100} value={brightness} onChange={(e) => setBright(Number(e.target.value))} aria-label="Brightness" className="mt-3 w-full accent-[#a8c7fa]" />
      <div className="mt-2 space-y-1.5 text-xs">
        <p className="rounded-xl bg-white/10 p-2">💬 Mama Grace: Are the tomatoes ready?</p>
        <p className="rounded-xl bg-white/10 p-2">📞 Missed call: Brian</p>
      </div>
      <button type="button" onClick={() => setShade(false)} className="mt-2 w-full text-center text-xs text-white/60">
        ⌃ Swipe up to close
      </button>
    </div>
  );

  return (
    <div className="relative mx-auto w-full max-w-[19rem]">
      <div className="relative">
        {/* Side buttons */}
        <button
          type="button"
          aria-label="Power button"
          onClick={() => {
            if (locked) setAwake((a) => !a);
            else {
              setLocked(true);
              setAwake(false);
            }
          }}
          className="absolute -right-1.5 top-28 z-30 h-14 w-2 rounded-r bg-[#3a3a3a] hover:bg-gold"
        />
        <span className="absolute -right-1.5 top-48 z-30 h-10 w-2 rounded-r bg-[#3a3a3a]" title="Volume" />
        <div className="relative h-[36rem] overflow-hidden rounded-[2.6rem] border-[10px] border-ink bg-white shadow-xl" style={{ filter: `brightness(${Math.min(1, 0.45 + brightness / 145)})` }}>
          <button
            type="button"
            onClick={() => {
              if (locked) return;
              if (!shade) fact('notifications_opened');
              setShade((v) => !v);
            }}
            aria-label="Swipe down for notifications"
            className="flex w-full items-center justify-between bg-black/85 px-5 py-1 text-[0.65rem] font-semibold text-white"
          >
            <span>9:41</span>
            <span className="text-white/60">⌄ pull down</span>
            <span>
              {toggles.airplane ? '✈' : toggles.wifi ? '📶' : ''} {toggles.torch ? '🔦' : ''} {start.battery_percent ?? 64}%
            </span>
          </button>
          <div className="h-[calc(100%-1.5rem-2.4rem)] overflow-y-auto">{body}</div>
          {shade && !locked && shadePanel}
          {toggles.torch && <span className="pointer-events-none absolute right-6 top-8 z-10 h-3 w-3 rounded-full bg-yellow-200 shadow-[0_0_20px_8px_rgba(253,230,138,0.8)]" />}
          <div className="absolute inset-x-0 bottom-0 flex h-[2.4rem] items-center justify-around bg-black/85 text-white">
            <button type="button" onClick={back} aria-label="Back" className="px-4 text-lg">
              ◁
            </button>
            <button
              type="button"
              onClick={() => {
                setShade(false);
                home();
              }}
              aria-label="Home"
              className="px-4 text-lg"
            >
              ○
            </button>
            <span className="px-4 text-lg opacity-40">▢</span>
          </div>
          {locked && lockScreen}
        </div>
      </div>
    </div>
  );
}

/** Password with a strength bar (Google account). */
function PasswordScreen({ bar, onSave, length }: { bar: React.ReactNode; onSave: (p: string) => void; length: number }) {
  const [v, setV] = useState('');
  const strong = v.length >= 12;
  return (
    <div className="flex h-full flex-col bg-white">
      {bar}
      <div className="space-y-2 px-4">
        <p className="text-xs text-[#5f6368]">Practice only. Use at least 12 characters: a short sentence is easy to remember.</p>
        <input value={v} onChange={(e) => setV(e.target.value)} type="text" placeholder="New password" className="w-full rounded-lg border-2 border-[#747775] px-3 py-2 text-sm outline-none focus:border-[#0b57d0]" />
        <div className="h-1.5 rounded bg-black/10">
          <div className={`h-full rounded ${strong ? 'bg-emerald-600' : v.length >= 8 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${Math.min(100, (v.length / 12) * 100)}%` }} />
        </div>
        <p className="text-xs text-[#5f6368]">{strong ? 'Strong' : `${v.length} of 12 characters`}</p>
        <button type="button" onClick={() => onSave(v)} className="rounded-full bg-[#0b57d0] px-4 py-2 text-sm font-semibold text-white">
          Change password {length ? '' : ''}
        </button>
      </div>
    </div>
  );
}

/** Posts to review (privacy lesson): safe to share, or not? */
function PostReview({ posts, onDone, say }: { posts: { text: string; safe: boolean }[]; onDone: () => void; say: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const mark = (i: number, safe: boolean) => {
    const next = { ...marks, [i]: safe };
    setMarks(next);
    if (posts[i].safe !== safe) say(posts[i].safe ? 'Look again: this one is fine to share.' : 'Look again: this tells strangers too much.', 'bad');
    if (posts.every((p, j) => next[j] === p.safe)) onDone();
  };
  return (
    <div className="mt-4 space-y-2">
      {posts.map((p, i) => (
        <div key={i} className="rounded-2xl border border-border bg-white p-3">
          <p className="text-sm text-ink">&ldquo;{p.text}&rdquo;</p>
          <div className="mt-2 flex gap-2">
            {[true, false].map((safe) => (
              <button
                key={String(safe)}
                type="button"
                onClick={() => mark(i, safe)}
                className={`flex-1 rounded-xl border-2 px-2 py-1.5 text-xs font-bold ${marks[i] === safe ? (p.safe === safe ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-red-400 bg-red-50 text-red-900') : 'border-border text-ink/70 hover:border-gold'}`}
              >
                {safe ? '✓ Safe to share' : '🔒 Not safe'}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The phone with its task list, answer box and (privacy lesson) post review. */
export function PhoneSimPanel({ start = {}, tasks, country = 'KE', onAllDone }: Props) {
  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const runner = useTaskRunner(tasks, facts, counts, onAllDone);
  const fact = (...f: string[]) => setFacts((x) => new Set([...x, ...f]));
  const task = runner.task;
  const answerTask = task && /^answer_(matches|given):/.test(task.check) ? task : null;
  return (
    <div className="grid items-start gap-6 md:grid-cols-[19rem_1fr]">
      <PhoneSimCore start={start} country={country} fact={fact} setCount={(k, n) => setCounts((c) => ({ ...c, [k]: n }))} say={runner.say} />
      <SidePanel
        tasks={tasks}
        done={runner.done}
        finished={runner.finished}
        msg={runner.msg}
        hint="Use the phone like a real one. The grey bar on the right edge is the power button, the top bar pulls down notifications and quick switches, ◁ goes back and ○ goes home."
        extra={task?.check === 'posts_classified_correctly' && start.posts_to_review ? <PostReview posts={start.posts_to_review} onDone={() => fact('posts_classified_correctly')} say={runner.say} /> : undefined}
        answer={
          answerTask ? (
            <AnswerBox
              key={answerTask.id}
              task={answerTask}
              expected={answerTask.check.replace(/^answer_(matches|given):/, '')}
              choices={answerTask.check.startsWith('answer_given:') ? (start.data_usage ?? []).map((d) => d.app) : undefined}
              onRight={() => fact(`answered:${answerTask.id}`)}
              onWrong={(t) => runner.say(t, 'bad')}
            />
          ) : undefined
        }
      />
    </div>
  );
}

export function PhoneSim(props: Props & { instructions?: string; success?: string }) {
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title="Practice on a phone" instructions={props.instructions} done={finished}>
      <PhoneSimPanel {...props} onAllDone={() => setFinished(true)} />
      {finished && props.success && <Toast text={props.success} tone="good" />}
    </PracticeFrame>
  );
}
