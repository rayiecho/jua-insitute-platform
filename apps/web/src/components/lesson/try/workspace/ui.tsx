'use client';

import { useState } from 'react';
import type { Item, Kind, Role, WS } from './state';
import { uid } from './state';

export type Update = (fn: (ws: WS) => void) => void;
export type AppProps = { ws: WS; update: Update; mode?: string; open: (app: 'drive' | 'docs' | 'sheets' | 'slides' | 'calendar' | 'forms' | 'gmail') => void; say: (text: string, tone?: 'good' | 'bad' | 'info') => void };

export const input = 'w-full rounded-lg border border-[#d4cbb8] bg-white px-3 py-2 text-[0.95rem] text-ink outline-none focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20';
export const btn = 'rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-40';
export const primary = `${btn} bg-[#1a73e8] text-white hover:bg-[#1765cc]`;
export const ghost = `${btn} text-ink/80 hover:bg-black/5`;

const APP_COLOR: Record<string, string> = { drive: '#1a73e8', docs: '#4285f4', sheets: '#0f9d58', slides: '#f4b400', calendar: '#1a73e8', forms: '#7248b9', gmail: '#d93025' };
export const APP_NAME: Record<string, string> = { drive: 'Drive', docs: 'Docs', sheets: 'Sheets', slides: 'Slides', calendar: 'Calendar', forms: 'Forms', gmail: 'Gmail' };

/** The coloured app mark (simple shapes, no real logos). */
export function AppMark({ app, size = 22 }: { app: string; size?: number }) {
  const c = APP_COLOR[app] ?? '#1a73e8';
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-md font-bold text-white" style={{ width: size, height: size, background: c, fontSize: size * 0.5 }} aria-hidden>
      {APP_NAME[app]?.[0] ?? '•'}
    </span>
  );
}

export function KindIcon({ kind, size = 20 }: { kind: Kind; size?: number }) {
  const map: Record<Kind, [string, string]> = { folder: ['#c97a2b', '▰'], doc: ['#4285f4', '≡'], sheet: ['#0f9d58', '▦'], slides: ['#f4b400', '▭'], form: ['#7248b9', '☰'], file: ['#5f6368', '▤'] };
  const [color, ch] = map[kind];
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded" style={{ width: size, height: size, background: color, color: 'white', fontSize: size * 0.62, lineHeight: 1 }} aria-hidden>
      {ch}
    </span>
  );
}

/** Top bar of an app window: mark, editable file name, right-side actions. */
export function AppBar({ app, title, onTitle, placeholder, children }: { app: string; title?: string; onTitle?: (t: string) => void; placeholder?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[#e3ddd0] bg-white px-3 py-2">
      <AppMark app={app} size={28} />
      {onTitle ? (
        <input value={title ?? ''} onChange={(e) => onTitle(e.target.value)} placeholder={placeholder} aria-label="File name" className="min-w-0 flex-1 rounded-md border border-transparent px-2 py-1 text-lg text-ink outline-none hover:border-[#d4cbb8] focus:border-[#1a73e8]" />
      ) : (
        <span className="min-w-0 flex-1 text-lg text-ink">{APP_NAME[app]}</span>
      )}
      {children}
    </div>
  );
}

/** A small drop-down menu: a button that opens a list of actions. */
export function Menu({ label, items, className = '' }: { label: React.ReactNode; items: ({ label: string; onClick: () => void; disabled?: boolean } | null)[]; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} className={`${ghost} ${open ? 'bg-black/5' : ''}`} aria-expanded={open}>
        {label}
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute left-0 z-40 mt-1 min-w-[12rem] rounded-lg border border-[#e3ddd0] bg-white py-1 shadow-xl">
            {items.filter(Boolean).map((it) => (
              <button
                key={it!.label}
                type="button"
                disabled={it!.disabled}
                onClick={() => {
                  setOpen(false);
                  it!.onClick();
                }}
                className="block w-full px-4 py-2 text-left text-sm text-ink hover:bg-[#f1f3f4] disabled:opacity-40"
              >
                {it!.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl" role="dialog" aria-label={title}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-ink">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-full px-2 text-xl text-ink/50 hover:bg-black/5" aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Put a file in Drive (or find it), keeping Docs/Sheets/Slides/Forms and Drive in step. */
export function ensureItem(ws: WS, name: string, kind: Kind, parentName?: string): Item {
  let it = ws.drive.items.find((i) => i.name === name && i.kind === kind);
  if (!it) {
    const parent = parentName ? ws.drive.items.find((i) => i.kind === 'folder' && i.name === parentName) : null;
    it = { id: uid('i'), name, kind, parent: parent?.id ?? null, shares: [], access: 'restricted' };
    ws.drive.items.push(it);
  }
  return it;
}
export function renameItem(ws: WS, from: string, to: string, kind: Kind) {
  const it = ws.drive.items.find((i) => i.name === from && i.kind === kind);
  if (it) it.name = to;
  else ensureItem(ws, to, kind);
}

/** "Share" for any file: add people with a role, and set general access. */
export function ShareDialog({ ws, update, itemName, kind, onClose, say }: { ws: WS; update: Update; itemName: string; kind: Kind; onClose: () => void; say: AppProps['say'] }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('viewer');
  const it = ws.drive.items.find((i) => i.name === itemName);
  return (
    <Modal title={`Share “${itemName}”`} onClose={onClose}>
      <div className="flex gap-2">
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Add people, e.g. mentor@example.com" className={input} aria-label="Email to share with" />
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="rounded-lg border border-[#d4cbb8] bg-white px-2 text-sm" aria-label="Role">
          <option value="viewer">Viewer</option>
          <option value="commenter">Commenter</option>
          <option value="editor">Editor</option>
        </select>
      </div>
      {it && it.shares.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-ink/80">
          {it.shares.map((s) => (
            <li key={s.email + s.role} className="flex justify-between rounded-lg bg-[#f1f3f4] px-3 py-1.5">
              <span>{s.email}</span>
              <span className="capitalize text-ink/60">{s.role}</span>
            </li>
          ))}
        </ul>
      )}
      <label className="mt-4 block text-sm font-semibold text-ink">
        General access
        <select
          value={it?.access ?? 'restricted'}
          onChange={(e) => update((w) => void (ensureItem(w, itemName, kind).access = e.target.value as 'restricted' | 'anyone'))}
          className={`${input} mt-1 font-normal`}
        >
          <option value="restricted">Restricted: only people added can open it</option>
          <option value="anyone">Anyone with the link</option>
        </select>
      </label>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className={ghost} onClick={onClose}>
          Done
        </button>
        <button
          type="button"
          className={primary}
          onClick={() => {
            const e = email.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return say('Type a full email address, like mentor@example.com', 'bad');
            update((w) => {
              const target = ensureItem(w, itemName, kind);
              target.shares = [...target.shares.filter((s) => s.email !== e), { email: e, role }];
            });
            say(`Shared with ${e} as ${role}.`, 'good');
            setEmail('');
          }}
        >
          Send
        </button>
      </div>
    </Modal>
  );
}
