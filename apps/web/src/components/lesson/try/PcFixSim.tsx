'use client';

import { useEffect, useRef, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from './shared';

/**
 * A drawn Windows computer for week 6 (and week 5's updates and viruses): close a frozen app with
 * Task Manager, get back online, turn the sound back on, install updates, scan a flash disk,
 * close a fake virus warning, copy a folder to a flash disk and eject it safely.
 * Each task names a check; the computer ticks it when the learner has really done it.
 */

export type PcTask = { id: string; text: string; check: string };
type Win = null | 'explorer' | 'settings' | 'edge' | 'paint';
type Place = 'This PC' | 'Documents' | 'USB Drive (E:)';
type Menu = { x: number; y: number; items: [string, () => void][] } | null;

export function PcFix({ tasks, folder = 'Jua Work', onAllDone }: { tasks: PcTask[]; folder?: string; onAllDone?: () => void }) {
  const has = (c: string) => tasks.some((t) => t.check === c);
  const [done, setDone] = useState(0);
  const task = tasks[done];
  const finished = done >= tasks.length;
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const say = (text: string, tone: 'good' | 'bad' | 'info' = 'info') => setMsg({ text, tone });

  const first = tasks[0]?.check;
  const [win, setWin] = useState<Win>(first === 'frozen_app_closed' ? 'paint' : first === 'fake_popup_closed' ? 'edge' : null);
  const [frozen, setFrozen] = useState(has('frozen_app_closed'));
  const [taskMgr, setTaskMgr] = useState(false);
  const [tmSel, setTmSel] = useState<string | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [quick, setQuick] = useState(false);
  const [airplane, setAirplane] = useState(has('internet_fixed'));
  const [wifiOn, setWifiOn] = useState(!has('internet_fixed'));
  const [network, setNetwork] = useState<string | null>(has('internet_fixed') ? null : 'Jua Hub');
  const [networks, setNetworks] = useState(false);
  const [muted, setMuted] = useState(has('sound_fixed'));
  const [volume, setVolume] = useState(has('sound_fixed') ? 0 : 60);
  const [update, setUpdate] = useState<'available' | 'downloading' | 'restart' | 'restarting' | 'done'>(has('updates_installed') ? 'available' : 'done');
  const [progress, setProgress] = useState(0);
  const [usbIn, setUsbIn] = useState(has('usb_scanned') || has('backup_copied') || has('usb_ejected'));
  const [usbFiles, setUsbFiles] = useState<string[]>(has('usb_scanned') ? ['Photos', 'free_movies.exe'] : ['Photos']);
  const [scan, setScan] = useState<'none' | 'scanning' | 'found' | 'clean'>(has('usb_scanned') ? 'none' : 'clean');
  const [popup, setPopup] = useState(has('fake_popup_closed'));
  const [place, setPlace] = useState<Place>('Documents');
  const [clip, setClip] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [ejected, setEjected] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const restartDue = update === 'downloading' && progress >= 100;
  const state: Record<string, boolean> = {
    frozen_app_closed: !frozen,
    internet_fixed: !airplane && wifiOn && network === 'Jua Hub',
    sound_fixed: !muted && volume > 0,
    updates_installed: update === 'done',
    usb_scanned: scan === 'clean' && !usbFiles.includes('free_movies.exe'),
    fake_popup_closed: !popup,
    backup_copied: usbFiles.includes(folder),
    usb_ejected: ejected && usbFiles.includes(folder),
  };
  // Ticked during render (React's "adjust state when something changed" pattern). When the next
  // problem is a frozen app or a fake warning, it pops up straight away.
  if (task && state[task.check]) {
    const d = done + 1;
    setDone(d);
    say(d >= tasks.length ? 'All fixed! You solved every problem yourself.' : 'Fixed! Next problem.', 'good');
    const nextCheck = tasks[d]?.check;
    if (nextCheck === 'frozen_app_closed' && frozen) setWin('paint');
    else if (nextCheck === 'fake_popup_closed' && popup) setWin('edge');
  }
  useEffect(() => {
    if (tasks.length && done >= tasks.length) onAllDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const showPaint = frozen && task?.check === 'frozen_app_closed';
  const showPopup = popup && task?.check === 'fake_popup_closed';

  // Installing updates takes a moment, then asks for a restart.
  useEffect(() => {
    if (update === 'downloading') {
      const t = setInterval(() => setProgress((p) => Math.min(100, p + 10)), 250);
      return () => clearInterval(t);
    }
    if (update === 'restarting') {
      const t = setTimeout(() => setUpdate('done'), 2200);
      return () => clearTimeout(t);
    }
  }, [update]);
  useEffect(() => {
    if (scan !== 'scanning') return;
    const t = setTimeout(() => setScan(usbFiles.includes('free_movies.exe') ? 'found' : 'clean'), 1800);
    return () => clearTimeout(t);
  }, [scan, usbFiles]);

  const openTaskManager = () => {
    setTaskMgr(true);
    setMenu(null);
    setStartOpen(false);
    say('Task Manager is open. Click the app that is not responding, then End task.');
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'Escape') {
      e.preventDefault();
      openTaskManager();
    }
  };
  const context = (e: React.MouseEvent, items: [string, () => void][]) => {
    e.preventDefault();
    e.stopPropagation();
    const r = box.current?.getBoundingClientRect();
    const w = r?.width ?? 400;
    const h = r?.height ?? 300;
    // Kept inside the screen.
    setMenu({ x: Math.max(4, Math.min(e.clientX - (r?.left ?? 0), w - 184)), y: Math.max(4, Math.min(e.clientY - (r?.top ?? 0), h - items.length * 30 - 10)), items });
  };
  const frozenClick = () => say('Paint is not responding: clicking does nothing. Open Task Manager: press Ctrl + Shift + Esc, or right-click the taskbar.', 'bad');

  const copyFolder = (name: string) => {
    setClip(name);
    say(`“${name}” is copied. Now open the USB Drive (E:) and paste it there.`);
  };
  const paste = () => {
    if (!clip) return say('Nothing is copied yet. Right-click the folder in Documents and choose Copy.', 'bad');
    if (place !== 'USB Drive (E:)') return say('Paste it on the flash disk: click USB Drive (E:) on the left first.', 'bad');
    if (ejected || !usbIn) return say('The flash disk is not plugged in.', 'bad');
    setUsbFiles((f) => (f.includes(clip) ? f : [...f, clip]));
    say(`“${clip}” is now on the flash disk too: a second copy of your work.`, 'good');
  };
  const eject = () => {
    setMenu(null);
    if (!usbIn) return;
    if (has('backup_copied') && !usbFiles.includes(folder)) return say('Copy your folder to the flash disk first, then eject it.', 'bad');
    setEjected(true);
    setUsbIn(false);
    if (place === 'USB Drive (E:)') setPlace('This PC');
    say('Safe to remove hardware: you can now pull out the flash disk.', 'good');
  };
  const scanUsb = () => {
    setMenu(null);
    setScan('scanning');
    say('Microsoft Defender is scanning the flash disk…');
  };

  const files: Record<Place, string[]> = {
    'This PC': [],
    Documents: [folder, 'CV.docx', 'Shop prices.xlsx'],
    'USB Drive (E:)': usbIn ? usbFiles : [],
  };
  const isFolder = (f: string) => !/\.\w{3,4}$/.test(f);

  const titleBar = (title: string, onClose: () => void, extra = '') => (
    <div className={`flex items-center gap-2 bg-[#f3f3f3] pl-3 text-xs text-[#1f1f1f] ${extra}`}>
      <span className="flex-1 truncate py-1.5">{title}</span>
      <span className="px-2 py-1.5 text-[#5f5f5f]">—</span>
      <span className="px-2 py-1.5 text-[#5f5f5f]">▢</span>
      <button type="button" onClick={onClose} aria-label="Close" className="px-3 py-1.5 hover:bg-[#c42b1c] hover:text-white">
        ✕
      </button>
    </div>
  );

  const explorer = (
    <div className="absolute inset-x-[6%] top-[6%] bottom-[16%] flex flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/10">
      {titleBar(`File Explorer · ${place}`, () => setWin(null))}
      <div className="flex gap-2 border-b border-black/10 px-3 py-1.5 text-xs">
        <button type="button" disabled={!selected} onClick={() => selected && copyFolder(selected)} className="rounded px-2 py-1 hover:bg-black/5 disabled:opacity-40">
          ⧉ Copy
        </button>
        <button type="button" onClick={paste} className="rounded px-2 py-1 hover:bg-black/5">
          📋 Paste
        </button>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="w-[34%] space-y-0.5 border-r border-black/10 bg-[#fafafa] p-2 text-xs sm:w-[28%]">
          {(['This PC', 'Documents', ...(usbIn ? ['USB Drive (E:)'] : [])] as Place[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPlace(p);
                setSelected(null);
              }}
              onContextMenu={(e) => (p === 'USB Drive (E:)' ? context(e, [['Open', () => (setPlace(p), setMenu(null))], ['Scan with Microsoft Defender', scanUsb], ['Eject', eject]]) : undefined)}
              className={`flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left ${place === p ? 'bg-[#cce4f7] font-semibold' : 'hover:bg-black/5'}`}
            >
              {p === 'This PC' ? '💻' : p === 'Documents' ? '📄' : '🔌'} {p}
            </button>
          ))}
        </div>
        <div className="relative flex-1 overflow-auto p-3" onClick={() => setSelected(null)} onContextMenu={(e) => context(e, [['Paste', () => (paste(), setMenu(null))]])}>
          {place === 'This PC' ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {['Local Disk (C:)', ...(usbIn ? ['USB Drive (E:)'] : [])].map((d) => (
                <div
                  key={d}
                  onDoubleClick={() => d !== 'Local Disk (C:)' && setPlace('USB Drive (E:)')}
                  onContextMenu={(e) => (d === 'USB Drive (E:)' ? context(e, [['Open', () => (setPlace('USB Drive (E:)'), setMenu(null))], ['Scan with Microsoft Defender', scanUsb], ['Eject', eject]]) : context(e, [['Open', () => (setPlace('Documents'), setMenu(null))]]))}
                  className="flex items-center gap-3 rounded-lg border border-black/10 p-3 hover:bg-[#e5f1fb]"
                >
                  <span className="text-2xl">{d.startsWith('USB') ? '🔌' : '🖴'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{d}</span>
                    <span className="mt-1 block h-1.5 rounded bg-black/10">
                      <span className="block h-full rounded bg-[#0078d4]" style={{ width: d.startsWith('USB') ? '20%' : '64%' }} />
                    </span>
                  </span>
                  {d.startsWith('USB') && (
                    <button type="button" aria-label="More" onClick={(e) => context(e, [['Open', () => (setPlace('USB Drive (E:)'), setMenu(null))], ['Scan with Microsoft Defender', scanUsb], ['Eject', eject]])} className="rounded px-1.5 text-lg leading-none hover:bg-black/10">
                      ⋯
                    </button>
                  )}
                </div>
              ))}
              <p className="col-span-full text-[0.7rem] text-ink/50">Tip: right-click a drive (or tap ⋯) to see what you can do with it.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {files[place].map((f) => (
                <div
                  key={f}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(f);
                  }}
                  onDoubleClick={() => (f.endsWith('.exe') ? say('Stop! Never open an unknown program (.exe) from a flash disk. Scan the flash disk first.', 'bad') : say(`${f} opens. Nothing to do here for this task.`))}
                  onContextMenu={(e) => {
                    setSelected(f);
                    context(e, [['Open', () => setMenu(null)], ['Copy', () => (copyFolder(f), setMenu(null))], ['Delete', () => (say('Do not delete it: it is your work!', 'bad'), setMenu(null))]]);
                  }}
                  className={`relative flex cursor-default flex-col items-center gap-1 rounded-lg p-2 text-center text-[0.7rem] ${selected === f ? 'bg-[#cce4f7]' : 'hover:bg-[#e5f1fb]'}`}
                >
                  <span className="text-3xl">{isFolder(f) ? '📁' : f.endsWith('.exe') ? '⚙️' : '📄'}</span>
                  <span className="break-all leading-tight">{f}</span>
                  <button
                    type="button"
                    aria-label={`More for ${f}`}
                    onClick={(e) => {
                      setSelected(f);
                      context(e, [['Open', () => setMenu(null)], ['Copy', () => (copyFolder(f), setMenu(null))]]);
                    }}
                    className="absolute right-0.5 top-0.5 rounded px-1 text-sm leading-none text-ink/50 hover:bg-black/10"
                  >
                    ⋯
                  </button>
                </div>
              ))}
              {!files[place].length && <p className="col-span-full text-xs text-ink/50">This folder is empty.</p>}
            </div>
          )}
        </div>
      </div>
      {scan === 'scanning' || scan === 'found' ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <div className="w-[80%] max-w-sm rounded-lg bg-white p-4 shadow-2xl">
            <p className="flex items-center gap-2 text-sm font-semibold">🛡️ Microsoft Defender</p>
            {scan === 'scanning' ? (
              <>
                <p className="mt-2 text-xs text-ink/70">Scanning USB Drive (E:)…</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded bg-black/10">
                  <div className="h-full w-1/2 animate-pulse rounded bg-[#0078d4]" />
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm font-semibold text-[#c42b1c]">Threats found: 1</p>
                <p className="mt-1 text-xs text-ink/70">free_movies.exe: a virus (Trojan). It can steal passwords and damage files.</p>
                <button
                  type="button"
                  onClick={() => {
                    setUsbFiles((f) => f.filter((x) => x !== 'free_movies.exe'));
                    setScan('clean');
                    say('The virus is removed. The flash disk is safe now.', 'good');
                  }}
                  className="mt-3 rounded bg-[#0078d4] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Remove threats
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );

  const settings = (
    <div className="absolute inset-x-[8%] top-[6%] bottom-[16%] flex flex-col overflow-hidden rounded-lg bg-[#f3f3f3] shadow-2xl ring-1 ring-black/10">
      {titleBar('Settings · Windows Update', () => setWin(null))}
      <div className="flex-1 p-4">
        <p className="text-lg font-semibold">Windows Update</p>
        <div className="mt-3 rounded-lg bg-white p-4">
          {update === 'available' && (
            <>
              <p className="font-semibold">⟳ Updates available</p>
              <p className="mt-1 text-xs text-ink/70">Security update for Windows · Microsoft Defender update</p>
              <button type="button" onClick={() => (setProgress(0), setUpdate('downloading'))} className="mt-3 rounded bg-[#0078d4] px-4 py-1.5 text-xs font-semibold text-white">
                Download &amp; install all
              </button>
            </>
          )}
          {update === 'downloading' && !restartDue && (
            <>
              <p className="font-semibold">Downloading and installing… {progress}%</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded bg-black/10">
                <div className="h-full rounded bg-[#0078d4] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-xs text-ink/60">Keep the computer plugged in.</p>
            </>
          )}
          {(update === 'restart' || restartDue) && (
            <>
              <p className="font-semibold">Restart required</p>
              <p className="mt-1 text-xs text-ink/70">Save your work first. The updates finish when the computer restarts.</p>
              <button type="button" onClick={() => setUpdate('restarting')} className="mt-3 rounded bg-[#0078d4] px-4 py-1.5 text-xs font-semibold text-white">
                Restart now
              </button>
            </>
          )}
          {update === 'done' && (
            <>
              <p className="font-semibold text-emerald-700">✓ You&apos;re up to date</p>
              <p className="mt-1 text-xs text-ink/70">Your computer has the latest security fixes.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const edge = (
    <div className="absolute inset-x-[4%] top-[4%] bottom-[14%] flex flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/10">
      <div className="flex items-center gap-1 bg-[#e8e8e8] pl-2 pt-1 text-xs">
        <div className="flex items-center gap-2 rounded-t-md bg-white px-3 py-1.5">
          <span className="max-w-[10rem] truncate">{showPopup ? '⚠ WARNING! Windows Security' : 'New tab'}</span>
          <button
            type="button"
            aria-label="Close tab"
            onClick={() => {
              if (popup) {
                setPopup(false);
                say('Good! You closed the fake warning without calling or clicking anything.', 'good');
              }
              setWin(null);
            }}
            className="rounded px-1 hover:bg-black/10"
          >
            ✕
          </button>
        </div>
        <span className="flex-1" />
        <button
          type="button"
          aria-label="Close browser"
          onClick={() => {
            if (popup) {
              setPopup(false);
              say('Good! You closed the fake warning without calling or clicking anything.', 'good');
            }
            setWin(null);
          }}
          className="px-3 py-1.5 hover:bg-[#c42b1c] hover:text-white"
        >
          ✕
        </button>
      </div>
      <div className="flex items-center gap-2 border-b border-black/10 px-3 py-1.5">
        <span className="flex-1 truncate rounded-full bg-[#f1f1f1] px-3 py-1 text-xs text-ink/70">{showPopup ? 'http://windows-security-alert.support-help.top' : network && !airplane ? 'Search or type a web address' : 'No internet'}</span>
      </div>
      {showPopup ? (
        <div className="flex flex-1 items-center justify-center bg-[#0b3d91] p-3">
          <div className="w-full max-w-md rounded-lg bg-white p-4 text-center shadow-2xl">
            <p className="text-sm font-bold text-[#c42b1c]">⚠ WINDOWS DEFENDER ALERT</p>
            <p className="mt-2 text-sm font-semibold">Your computer is INFECTED with 5 viruses!</p>
            <p className="mt-1 text-xs text-ink/70">Your photos, passwords and M-Pesa are in danger. Do not close this page. Call Microsoft support now: 0800 123 456</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" onClick={() => say('Stop! This warning is fake. Real Windows never shows a phone number to call. Close the tab with ✕.', 'bad')} className="rounded bg-[#c42b1c] px-3 py-1.5 text-xs font-bold text-white">
                Call support now
              </button>
              <button type="button" onClick={() => say('Do not click anything on this page: it may download a real virus. Close the tab with ✕ at the top.', 'bad')} className="rounded bg-[#0078d4] px-3 py-1.5 text-xs font-bold text-white">
                Scan now
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-ink/60">{network && !airplane && wifiOn ? '✓ Connected. Pages load again.' : '✕ No internet. Check the network icon at the bottom right.'}</div>
      )}
    </div>
  );

  const paint = (
    <div className="absolute inset-x-[10%] top-[8%] bottom-[18%] flex flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/10" onClick={frozenClick}>
      <div className="flex items-center gap-2 bg-[#f3f3f3] pl-3 text-xs">
        <span className="flex-1 py-1.5">Untitled - Paint (Not Responding)</span>
        <span className="px-3 py-1.5 text-ink/40">✕</span>
      </div>
      <div className="relative flex-1 bg-white">
        <div className="absolute left-[10%] top-[15%] h-16 w-24 rounded-full border-4 border-[#e8a93c]" />
        <div className="absolute inset-0 flex cursor-wait items-center justify-center bg-white/60 text-sm font-semibold text-ink/70">⏳ Paint is not responding</div>
      </div>
    </div>
  );

  const taskManager = (
    <div className="absolute right-[6%] top-[10%] z-20 w-[62%] max-w-md overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/20">
      {titleBar('Task Manager', () => setTaskMgr(false))}
      <div className="p-2 text-xs">
        <div className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-black/10 px-2 pb-1 font-semibold text-ink/60">
          <span>Apps</span>
          <span>Status</span>
        </div>
        {[
          ['Paint', frozen ? 'Not responding' : null],
          ['File Explorer', 'Running'],
          ['Microsoft Edge', 'Running'],
        ]
          .filter(([, s]) => s)
          .map(([n, s]) => (
            <button key={n} type="button" onClick={() => setTmSel(n)} className={`grid w-full grid-cols-[1fr_auto] gap-x-4 rounded px-2 py-1.5 text-left ${tmSel === n ? 'bg-[#cce4f7]' : 'hover:bg-black/5'}`}>
              <span>{n}</span>
              <span className={s === 'Not responding' ? 'font-semibold text-[#c42b1c]' : 'text-ink/60'}>{s}</span>
            </button>
          ))}
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            disabled={!tmSel}
            onClick={() => {
              if (tmSel !== 'Paint') return say(`${tmSel} is working fine. End the app that is not responding.`, 'bad');
              setFrozen(false);
              setTmSel(null);
              setTaskMgr(false);
              if (win === 'paint') setWin(null);
              say('Paint is closed. Open it again and it works. Work you saved is safe.', 'good');
            }}
            className="rounded bg-[#0078d4] px-4 py-1.5 font-semibold text-white disabled:opacity-40"
          >
            End task
          </button>
        </div>
      </div>
    </div>
  );

  const quickPanel = (
    <div className="absolute bottom-[12%] right-[2%] z-20 w-[56%] max-w-xs rounded-xl bg-[#f3f3f3] p-3 shadow-2xl ring-1 ring-black/10" onClick={(e) => e.stopPropagation()}>
      {!networks ? (
        <>
          <div className="grid grid-cols-3 gap-2 text-[0.7rem]">
            <div className={`flex overflow-hidden rounded-md ${wifiOn ? 'bg-[#0078d4] text-white' : 'bg-white'}`}>
              <button type="button" onClick={() => (airplane ? say('Airplane mode is on: it switches off Wi-Fi. Turn Airplane mode off first.', 'bad') : setWifiOn((w) => !w))} className="flex-1 px-1 py-2">
                📶 Wi-Fi
              </button>
              <button type="button" aria-label="Show networks" onClick={() => (wifiOn ? setNetworks(true) : say('Turn Wi-Fi on first.', 'bad'))} className="border-l border-black/10 px-1.5">
                ›
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !airplane;
                setAirplane(next);
                setWifiOn(!next);
                if (!next) say('Airplane mode is off and Wi-Fi is on. Now choose the hub network: click › next to Wi-Fi.');
              }}
              className={`rounded-md px-1 py-2 ${airplane ? 'bg-[#0078d4] text-white' : 'bg-white'}`}
            >
              ✈ Airplane mode
            </button>
            <span className="rounded-md bg-white px-1 py-2 text-center text-ink/50">ᛒ Bluetooth</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'} className="rounded px-1 text-lg">
              {muted || volume === 0 ? '🔇' : '🔊'}
            </button>
            <input type="range" min={0} max={100} value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" className="flex-1 accent-[#0078d4]" />
            <span className="w-7 text-right text-xs">{volume}</span>
          </div>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setNetworks(false)} className="text-xs font-semibold text-[#0078d4]">
            ← Wi-Fi
          </button>
          {[
            ['Jua Hub', 'Secured'],
            ['FREE_WIFI_KISUMU', 'Open'],
            ['Otieno home', 'Secured'],
          ].map(([n, s]) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                if (n === 'Jua Hub') {
                  setNetwork('Jua Hub');
                  setNetworks(false);
                  say('Connected to Jua Hub. The internet is back!', 'good');
                } else if (s === 'Open') say('Careful: an open network you do not know can be risky. Choose the hub network, Jua Hub.', 'bad');
                else say('That is somebody else’s network. Choose Jua Hub.', 'bad');
              }}
              className={`mt-1 flex w-full items-center justify-between rounded-md px-2 py-2 text-xs ${network === n ? 'bg-white font-semibold' : 'hover:bg-white'}`}
            >
              <span>📶 {n}</span>
              <span className="text-ink/50">{network === n ? 'Connected' : s}</span>
            </button>
          ))}
        </>
      )}
    </div>
  );

  const restarting = update === 'restarting';
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_17rem]">
      <div
        ref={box}
        tabIndex={0}
        onKeyDown={onKey}
        onClick={() => {
          setMenu(null);
          setQuick(false);
          setStartOpen(false);
        }}
        className="relative aspect-[16/10] w-full select-none overflow-hidden rounded-2xl border-[6px] border-ink bg-gradient-to-br from-[#1d4f91] via-[#2c6cb0] to-[#e8a93c] text-ink outline-none focus:ring-4 focus:ring-gold/50"
      >
        {restarting ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black text-sm text-white">
            <span className="h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
            Restarting… working on updates
          </div>
        ) : (
          <>
            <div className="absolute left-3 top-3 flex flex-col gap-3 text-[0.65rem] text-white">
              {[
                ['🗑️', 'Recycle Bin', () => say('Not needed for this task.')],
                ['📁', 'File Explorer', () => setWin('explorer')],
                ['🌐', 'Edge', () => setWin('edge')],
              ].map(([icon, label, fn]) => (
                <button key={label as string} type="button" onDoubleClick={fn as () => void} onClick={(e) => e.stopPropagation()} className="flex w-16 flex-col items-center gap-0.5 rounded p-1 hover:bg-white/15">
                  <span className="text-2xl">{icon as string}</span>
                  {label as string}
                </button>
              ))}
            </div>

            {win === 'explorer' && explorer}
            {win === 'settings' && settings}
            {win === 'edge' && edge}
            {win === 'paint' && showPaint && paint}
            {taskMgr && taskManager}
            {quick && quickPanel}

            {startOpen && (
              <div className="absolute bottom-[11%] left-1/2 z-20 w-[52%] max-w-xs -translate-x-1/2 rounded-xl bg-[#f3f3f3] p-3 shadow-2xl ring-1 ring-black/10" onClick={(e) => e.stopPropagation()}>
                <p className="text-[0.7rem] font-semibold text-ink/60">Pinned</p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[0.65rem]">
                  {[
                    ['⚙️', 'Settings', () => setWin('settings')],
                    ['📁', 'File Explorer', () => setWin('explorer')],
                    ['🌐', 'Edge', () => setWin('edge')],
                    ['🎨', 'Paint', () => (frozen ? setWin('paint') : say('Paint opens and works fine now.'))],
                    ['🧮', 'Calculator', () => say('Not needed for this task.')],
                    ['📝', 'Notepad', () => say('Not needed for this task.')],
                  ].map(([icon, label, fn]) => (
                    <button
                      key={label as string}
                      type="button"
                      onClick={() => {
                        (fn as () => void)();
                        setStartOpen(false);
                      }}
                      className="flex flex-col items-center gap-0.5 rounded p-1.5 hover:bg-white"
                    >
                      <span className="text-xl">{icon as string}</span>
                      {label as string}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex justify-end border-t border-black/10 pt-2 text-[0.7rem]">
                  <button type="button" onClick={() => say('Restarting helps with many problems, but first try the fix for this task.')} className="rounded px-2 py-1 hover:bg-white">
                    ⏻ Power
                  </button>
                </div>
              </div>
            )}

            {/* Taskbar */}
            <div
              className="absolute inset-x-0 bottom-0 flex h-[10%] min-h-8 items-center gap-1 bg-[#f3f3f3]/95 px-2 text-sm"
              onContextMenu={(e) => context(e, [['Task Manager', openTaskManager], ['Taskbar settings', () => setMenu(null)]])}
            >
              <span className="flex-1" />
              <button
                type="button"
                aria-label="Start"
                onClick={(e) => {
                  e.stopPropagation();
                  setStartOpen((s) => !s);
                  setQuick(false);
                }}
                className="rounded px-2 py-1 text-base text-[#0078d4] hover:bg-black/5"
              >
                ⊞
              </button>
              <button type="button" aria-label="File Explorer" onClick={(e) => (e.stopPropagation(), setWin('explorer'))} className={`rounded px-2 py-1 hover:bg-black/5 ${win === 'explorer' ? 'bg-black/5' : ''}`}>
                📁
              </button>
              <button type="button" aria-label="Edge" onClick={(e) => (e.stopPropagation(), setWin('edge'))} className={`rounded px-2 py-1 hover:bg-black/5 ${win === 'edge' ? 'bg-black/5' : ''}`}>
                🌐
              </button>
              {showPaint && (
                <button type="button" aria-label="Paint" onClick={(e) => (e.stopPropagation(), setWin('paint'))} className="rounded bg-black/5 px-2 py-1">
                  🎨
                </button>
              )}
              <span className="flex flex-1 items-center justify-end gap-1 text-xs">
                {usbIn && (
                  <button type="button" aria-label="Safely remove USB drive" onClick={(e) => context(e, [['Eject USB Drive (E:)', eject]])} className="rounded px-1.5 py-1 hover:bg-black/5">
                    🔌
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Network and sound"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuick((q) => !q);
                    setStartOpen(false);
                    setNetworks(false);
                  }}
                  className="flex items-center gap-1 rounded px-1.5 py-1 hover:bg-black/5"
                >
                  <span>{airplane ? '✈' : network && wifiOn ? '📶' : '🌐✕'}</span>
                  <span>{muted || volume === 0 ? '🔇' : '🔊'}</span>
                </button>
                <span className="px-1 tabular-nums">10:24</span>
              </span>
            </div>
          </>
        )}

        {menu && (
          <div className="absolute z-30 min-w-[11rem] rounded-md bg-white py-1 text-xs shadow-2xl ring-1 ring-black/15" style={{ left: menu.x, top: menu.y }} onClick={(e) => e.stopPropagation()}>
            {menu.items.map(([label, fn]) => (
              <button key={label} type="button" onClick={fn} className="block w-full px-3 py-1.5 text-left hover:bg-[#e5f1fb]">
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div>
        <TaskList tasks={tasks} doneCount={done} />
        {!finished && <p className="mt-3 text-sm text-ink/60">Use the computer like a real one: click, double-click, right-click. Keyboard shortcuts work when you click the screen first.</p>}
        {finished ? <Toast text="All fixed! You solved every problem yourself." tone="good" /> : msg && <Toast text={msg.text} tone={msg.tone} />}
      </div>
    </div>
  );
}

export function PcFixSim({ instructions, tasks = [], folder, success }: { instructions?: string; tasks?: PcTask[]; folder?: string; success?: string }) {
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title="Fix it yourself" instructions={instructions} done={finished}>
      <PcFix tasks={tasks} folder={folder} onAllDone={() => setFinished(true)} />
      {finished && success && <Toast text={success} tone="good" />}
    </PracticeFrame>
  );
}
