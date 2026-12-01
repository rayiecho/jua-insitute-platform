'use client';

import { useState } from 'react';
import type { Item, Kind } from './state';
import { uid } from './state';
import { APP_NAME, AppBar, KindIcon, Menu, Modal, ShareDialog, ensureItem, ghost, input, primary, type AppProps } from './ui';

const APPS = ['drive', 'docs', 'sheets', 'slides', 'forms', 'calendar', 'gmail'] as const;

/** Google Drive look-alike: sign in, apps menu, folders, upload, move, rename, share, search. */
export function DriveApp({ ws, update, open, say }: AppProps) {
  const [folder, setFolder] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | { kind: 'folder' | 'upload' | 'rename' | 'move' | 'share'; item?: Item }>(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [step, setStep] = useState<'email' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [askSave, setAskSave] = useState(false);

  // ---------------------------------------------------------------- sign in
  if (!ws.account.signedIn) {
    return (
      <div className="flex min-h-[26rem] items-center justify-center bg-[#f8f9fa] p-6">
        <div className="w-full max-w-sm rounded-2xl border border-[#dadce0] bg-white p-7">
          <p className="text-center text-2xl font-semibold text-ink">{ws.account.signedOut ? 'Signed out' : 'Sign in'}</p>
          <p className="mb-5 mt-1 text-center text-sm text-ink/60">to continue to Drive</p>
          {step === 'email' ? (
            <>
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className={input} aria-label="Email" />
              <button
                type="button"
                className={`${primary} mt-4 w-full py-2`}
                onClick={() => {
                  if (email.trim().toLowerCase() !== ws.account.email) return say(`Use the practice account: ${ws.account.email}`, 'bad');
                  setStep('password');
                }}
              >
                Next
              </button>
            </>
          ) : (
            <>
              <p className="mb-3 rounded-full border border-[#dadce0] px-3 py-1 text-center text-sm">{ws.account.email}</p>
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password (any practice password)" className={input} aria-label="Password" />
              <button
                type="button"
                className={`${primary} mt-4 w-full py-2`}
                onClick={() => {
                  if (pw.length < 6) return say('A password needs at least 6 characters. In practice, any password works.', 'bad');
                  update((w) => {
                    w.account.signedIn = true;
                    w.account.signedOut = false;
                  });
                  setAskSave(true);
                  setPw('');
                  setStep('email');
                }}
              >
                Next
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const here = ws.drive.items.filter((i) => i.parent === folder);
  const current = folder ? ws.drive.items.find((i) => i.id === folder) : null;
  const shown = searching ? ws.drive.items.filter((i) => i.name.toLowerCase().includes(query.trim().toLowerCase())) : here;

  const newFile = (kind: Kind, app: 'docs' | 'sheets' | 'slides' | 'forms') => {
    const base = { doc: 'Untitled document', sheet: 'Untitled spreadsheet', slides: 'Untitled presentation', form: 'Untitled form' }[kind as 'doc'];
    update((w) => {
      const parentName = current?.name;
      ensureItem(w, base, kind, parentName);
      if (kind === 'doc') Object.assign(w.doc, { exists: true, title: base, lines: [{ id: uid('l'), text: '', style: 'normal', bold: false, size: 11 }] });
      if (kind === 'sheet') Object.assign(w.sheet, { title: base, grid: {} });
      if (kind === 'slides') Object.assign(w.slides, { title: base, list: [{ id: uid('s'), title: '', body: '', notes: '' }] });
      if (kind === 'form') Object.assign(w.form, { title: base, questions: [{ id: uid('q'), text: '', type: 'short_answer', options: [], required: false }] });
    });
    open(app);
  };

  return (
    <div className="relative min-h-[26rem] bg-white">
      {askSave && (
        <div className="flex flex-wrap items-center gap-3 border-b border-[#e3ddd0] bg-[#fef7e0] px-4 py-2 text-sm">
          <span className="flex-1">🔑 Save password for this account in the browser?</span>
          <button type="button" className={ghost} onClick={() => (update((w) => void (w.account.passwordChoice = 'save')), setAskSave(false), say('On a shared hub computer, never save your password: the next person could open your account.', 'bad'))}>
            Save
          </button>
          <button type="button" className={primary} onClick={() => (update((w) => void (w.account.passwordChoice = 'never')), setAskSave(false), say('Good: never save passwords on a shared computer.', 'good'))}>
            Never
          </button>
        </div>
      )}
      <AppBar app="drive">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = query.trim().toLowerCase();
            setSearching(Boolean(q));
            update((w) => void (w.drive.search = { q, found: q ? w.drive.items.filter((i) => i.name.toLowerCase().includes(q)).map((i) => i.name) : [] }));
          }}
          className="flex w-full max-w-xs gap-1 sm:w-auto"
        >
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search in Drive" className={`${input} rounded-full bg-[#f1f3f4]`} aria-label="Search in Drive" />
        </form>
        <div className="relative">
          <button type="button" onClick={() => setAppsOpen((o) => !o)} aria-label="Google apps" className="grid h-9 w-9 grid-cols-3 gap-0.5 rounded-full p-2.5 hover:bg-black/5">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={i} className="h-1 w-1 rounded-full bg-ink/60" />
            ))}
          </button>
          {appsOpen && (
            <div className="absolute right-0 z-40 mt-2 grid w-64 grid-cols-3 gap-2 rounded-2xl border border-[#e3ddd0] bg-white p-3 shadow-xl">
              {APPS.map((a) => (
                <button
                  key={a}
                  type="button"
                  className="flex flex-col items-center gap-1 rounded-xl p-2 text-xs hover:bg-[#f1f3f4]"
                  onClick={() => {
                    setAppsOpen(false);
                    update((w) => void (w.account.apps.includes(APP_NAME[a]) || w.account.apps.push(APP_NAME[a])));
                    say(`${APP_NAME[a]} opened.`, 'good');
                    open(a);
                  }}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: { drive: '#1a73e8', docs: '#4285f4', sheets: '#0f9d58', slides: '#f4b400', forms: '#7248b9', calendar: '#1a73e8', gmail: '#d93025' }[a] }}>
                    {APP_NAME[a][0]}
                  </span>
                  {APP_NAME[a]}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((o) => !o)} aria-label="Your account" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c97a2b] font-bold text-white">
            {ws.account.email[0]?.toUpperCase()}
          </button>
          {profileOpen && (
            <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-[#e3ddd0] bg-white p-4 text-center shadow-xl">
              <p className="text-sm text-ink/70">{ws.account.email}</p>
              <button
                type="button"
                className={`${ghost} mt-3 w-full border border-[#dadce0]`}
                onClick={() => {
                  setProfileOpen(false);
                  update((w) => {
                    w.account.signedIn = false;
                    w.account.signedOut = true;
                  });
                  say('Signed out. Always sign out when you leave a hub computer.', 'good');
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </AppBar>

      <div className="flex min-h-[22rem]">
        <aside className="hidden w-44 shrink-0 border-r border-[#eee7da] p-3 sm:block">
          <Menu
            label={<span className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow ring-1 ring-black/10">＋ New</span>}
            items={[
              { label: 'New folder', onClick: () => (setText(''), setDialog({ kind: 'folder' })) },
              { label: 'File upload', onClick: () => setDialog({ kind: 'upload' }) },
              { label: 'Google Docs', onClick: () => newFile('doc', 'docs') },
              { label: 'Google Sheets', onClick: () => newFile('sheet', 'sheets') },
              { label: 'Google Slides', onClick: () => newFile('slides', 'slides') },
              { label: 'Google Forms', onClick: () => newFile('form', 'forms') },
            ]}
          />
          <button type="button" onClick={() => (setFolder(null), setSearching(false))} className="mt-4 block w-full rounded-full bg-[#e8f0fe] px-3 py-1.5 text-left text-sm font-semibold text-[#1967d2]">
            My Drive
          </button>
        </aside>
        <div className="min-w-0 flex-1 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm text-ink/70">
            <span className="sm:hidden">
              <Menu
                label="＋ New"
                items={[
                  { label: 'New folder', onClick: () => (setText(''), setDialog({ kind: 'folder' })) },
                  { label: 'File upload', onClick: () => setDialog({ kind: 'upload' }) },
                  { label: 'Google Docs', onClick: () => newFile('doc', 'docs') },
                  { label: 'Google Sheets', onClick: () => newFile('sheet', 'sheets') },
                ]}
              />
            </span>
            {searching ? (
              <span>
                Search results for “{query}” ·{' '}
                <button type="button" className="text-[#1a73e8]" onClick={() => setSearching(false)}>
                  clear
                </button>
              </span>
            ) : (
              <>
                <button type="button" onClick={() => setFolder(null)} className="hover:underline">
                  My Drive
                </button>
                {current && <span>› {current.name}</span>}
              </>
            )}
          </div>
          {!shown.length && <p className="rounded-xl border border-dashed border-[#d4cbb8] p-6 text-center text-sm text-ink/55">{searching ? 'No files match.' : 'This folder is empty. Use ＋ New.'}</p>}
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((it) => (
              <li
                key={it.id}
                draggable
                onDragStart={() => setDragId(it.id)}
                onDragOver={(e) => it.kind === 'folder' && e.preventDefault()}
                onDrop={() => {
                  if (it.kind !== 'folder' || !dragId || dragId === it.id) return;
                  const moved = ws.drive.items.find((x) => x.id === dragId);
                  update((w) => void (w.drive.items.find((x) => x.id === dragId)!.parent = it.id));
                  say(`${moved?.name} moved into ${it.name}.`, 'good');
                  setDragId(null);
                }}
                className={`group relative rounded-xl border p-3 ${it.kind === 'folder' && dragId && dragId !== it.id ? 'border-[#1a73e8] bg-[#e8f0fe]' : 'border-[#e3ddd0] bg-white'} hover:shadow`}
              >
                <button type="button" onDoubleClick={() => (it.kind === 'folder' ? (setFolder(it.id), setSearching(false)) : null)} className="flex w-full items-center gap-2 text-left" title={it.kind === 'folder' ? 'Double-click to open' : it.name}>
                  <KindIcon kind={it.kind} />
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">{it.name}</span>
                </button>
                {it.shares.length > 0 && <span className="mt-1 block text-[0.7rem] text-ink/50">Shared</span>}
                <div className="absolute right-1 top-1">
                  <Menu
                    label="⋮"
                    items={[
                      it.kind === 'folder' ? { label: 'Open', onClick: () => setFolder(it.id) } : null,
                      { label: 'Rename', onClick: () => (setText(it.name), setDialog({ kind: 'rename', item: it })) },
                      { label: 'Move to…', onClick: () => setDialog({ kind: 'move', item: it }) },
                      { label: 'Share', onClick: () => setDialog({ kind: 'share', item: it }) },
                    ]}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink/45">Tip: drag a file onto a folder to move it. Use ⋮ on a file to rename, move or share it.</p>
        </div>
      </div>

      {dialog?.kind === 'folder' && (
        <Modal title="New folder" onClose={() => setDialog(null)}>
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} className={input} aria-label="Folder name" placeholder="Folder name" />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className={primary}
              onClick={() => {
                const name = text.trim();
                if (!name) return;
                update((w) => void w.drive.items.push({ id: uid('i'), name, kind: 'folder', parent: folder, shares: [], access: 'restricted' }));
                setDialog(null);
                say(`Folder “${name}” created.`, 'good');
              }}
            >
              Create
            </button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'upload' && (
        <Modal title="Upload from this computer" onClose={() => setDialog(null)}>
          <ul className="space-y-1">
            {ws.drive.computer.map((f) => (
              <li key={f}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-[#f1f3f4]"
                  onClick={() => {
                    update((w) => void (w.drive.items.some((i) => i.name === f) || w.drive.items.push({ id: uid('i'), name: f, kind: 'file', parent: folder, shares: [], access: 'restricted' })));
                    setDialog(null);
                    say(`${f} uploaded to Drive.`, 'good');
                  }}
                >
                  <KindIcon kind="file" /> {f}
                </button>
              </li>
            ))}
            {!ws.drive.computer.length && <li className="text-sm text-ink/55">No files on this computer.</li>}
          </ul>
        </Modal>
      )}
      {dialog?.kind === 'rename' && dialog.item && (
        <Modal title="Rename" onClose={() => setDialog(null)}>
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} className={input} aria-label="New name" />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className={primary}
              onClick={() => {
                const name = text.trim();
                if (!name) return;
                update((w) => {
                  const it = w.drive.items.find((x) => x.id === dialog.item!.id)!;
                  if (it.kind === 'doc' && w.doc.title === it.name) w.doc.title = name;
                  if (it.kind === 'sheet' && w.sheet.title === it.name) w.sheet.title = name;
                  it.name = name;
                });
                setDialog(null);
                say(`Renamed to ${name}.`, 'good');
              }}
            >
              OK
            </button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'move' && dialog.item && (
        <Modal title={`Move “${dialog.item.name}”`} onClose={() => setDialog(null)}>
          <ul className="space-y-1">
            {[{ id: null as string | null, name: 'My Drive' }, ...ws.drive.items.filter((i) => i.kind === 'folder' && i.id !== dialog.item!.id)].map((f) => (
              <li key={f.id ?? 'root'}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-[#f1f3f4]"
                  onClick={() => {
                    update((w) => void (w.drive.items.find((x) => x.id === dialog.item!.id)!.parent = f.id));
                    setDialog(null);
                    say(`Moved to ${f.name}.`, 'good');
                  }}
                >
                  <KindIcon kind="folder" /> {f.name}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {dialog?.kind === 'share' && dialog.item && <ShareDialog ws={ws} update={update} itemName={dialog.item.name} kind={dialog.item.kind} onClose={() => setDialog(null)} say={say} />}
    </div>
  );
}
