'use client';

import { useState } from 'react';
import type { Mail } from './state';
import { mailIsGood, uid } from './state';
import { AppBar, Menu, Modal, ghost, input, primary, type AppProps } from './ui';

type Draft = { to: string; subject: string; text: string; attachments: { name: string; fromDrive: boolean }[]; replyAll: boolean };
const empty: Draft = { to: '', subject: '', text: '', attachments: [], replyAll: false };

/** Gmail look-alike: search, labels, read, reply all, compose with attachments from the computer or Drive. */
export function GmailApp({ ws, update, say }: AppProps) {
  const [box, setBox] = useState<'inbox' | 'sent' | string>('inbox');
  const [q, setQ] = useState('');
  const [active, setActive] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pick, setPick] = useState<null | 'drive' | 'computer'>(null);
  const [labelName, setLabelName] = useState('');
  const labels = [...new Set(ws.mail.inbox.flatMap((m) => m.labels))];
  const match = (m: Mail) => !active || `${m.from} ${m.subject} ${m.text}`.toLowerCase().includes(active);
  const list = (box === 'sent' ? ws.mail.sent : box === 'inbox' ? ws.mail.inbox : ws.mail.inbox.filter((m) => m.labels.includes(box))).filter(match);
  const opened = [...ws.mail.inbox, ...ws.mail.sent].find((m) => m.id === openId);

  const send = () => {
    if (!draft) return;
    const to = draft.to.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
    const mail: Mail = { id: uid('m'), from: 'you', to, subject: draft.subject, text: draft.text, labels: [], attachments: draft.attachments, sent: true, replyAll: draft.replyAll };
    if (!to.length || !to.every((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))) return say('Check the To address: it must be a full email address.', 'bad');
    update((w) => {
      w.mail.sent.push(mail);
      if (draft.replyAll) w.mail.replyAll = true;
    });
    setDraft(null);
    say(mailIsGood(mail) ? 'Sent!' : 'Sent. Next time start with a greeting (Dear …), write a full sentence, and end with a sign-off (Kind regards, your name).', mailIsGood(mail) ? 'good' : 'info');
  };

  return (
    <div className="relative bg-white">
      <AppBar app="gmail">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const term = q.trim().toLowerCase();
            setActive(term);
            setBox('inbox');
            update((w) => void (w.mail.search = { q: term, count: term ? w.mail.inbox.filter((m) => `${m.from} ${m.subject} ${m.text}`.toLowerCase().includes(term)).length : 0 }));
          }}
          className="w-full max-w-sm"
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search mail" className={`${input} rounded-full bg-[#f1f3f4]`} aria-label="Search mail" />
        </form>
      </AppBar>
      <div className="flex min-h-[22rem]">
        <aside className="w-40 shrink-0 space-y-1 border-r border-[#eee7da] p-2 text-sm">
          <button type="button" className="mb-2 w-full rounded-2xl bg-[#c2e7ff] px-3 py-3 text-left font-semibold" onClick={() => setDraft({ ...empty })}>
            ✎ Compose
          </button>
          {['inbox', 'sent', ...labels].map((b) => (
            <button key={b} type="button" onClick={() => (setBox(b), setActive(''), setQ(''))} className={`block w-full rounded-full px-3 py-1.5 text-left ${box === b ? 'bg-[#fce8e6] font-semibold text-[#d93025]' : 'hover:bg-[#f1f3f4]'}`}>
              {b === 'inbox' ? `Inbox (${ws.mail.inbox.length})` : b === 'sent' ? 'Sent' : `🏷 ${b}`}
            </button>
          ))}
        </aside>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#eee7da] px-3 py-1.5 text-sm">
            {active && <span className="text-ink/60">Results for “{active}”: {list.length}</span>}
            <Menu
              label="🏷 Label ▾"
              items={[
                ...labels.map((l) => ({ label: `Add “${l}”`, onClick: () => (picked.length ? (update((w) => w.mail.inbox.forEach((m) => picked.includes(m.id) && !m.labels.includes(l) && m.labels.push(l))), say(`Label ${l} added.`, 'good')) : say('Tick the emails first.', 'bad')) })),
                { label: 'Create new label…', onClick: () => setLabelName(' ') },
              ]}
            />
            <span className="text-xs text-ink/45">Tick emails, then add a label.</span>
          </div>
          <ul>
            {list.map((m) => (
              <li key={m.id} className="flex items-center gap-2 border-b border-[#f1ece2] px-3 py-2 text-sm hover:bg-[#f8f9fa]">
                {box !== 'sent' && <input type="checkbox" checked={picked.includes(m.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)))} aria-label={`Select ${m.subject}`} />}
                <button type="button" onClick={() => setOpenId(m.id)} className="flex min-w-0 flex-1 gap-3 text-left">
                  <span className="w-36 shrink-0 truncate font-semibold">{box === 'sent' ? `To: ${m.to.join(', ')}` : m.from}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {m.labels.map((l) => (
                      <span key={l} className="mr-1 rounded bg-[#e8f0fe] px-1 text-xs">
                        {l}
                      </span>
                    ))}
                    {m.subject} <span className="text-ink/50">· {m.text}</span>
                  </span>
                  {m.attachments.length > 0 && <span>📎</span>}
                </button>
              </li>
            ))}
            {!list.length && <li className="p-6 text-center text-sm text-ink/50">No emails here.</li>}
          </ul>
        </div>
      </div>

      {labelName && (
        <Modal title="New label" onClose={() => setLabelName('')}>
          <input autoFocus value={labelName.trimStart()} onChange={(e) => setLabelName(e.target.value || ' ')} className={input} placeholder="Label name, e.g. Chama" />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              className={primary}
              onClick={() => {
                const l = labelName.trim();
                if (!l) return;
                if (!picked.length) return say('Tick the emails first, then create the label.', 'bad');
                update((w) => w.mail.inbox.forEach((m) => picked.includes(m.id) && !m.labels.includes(l) && m.labels.push(l)));
                say(`Label ${l} created and added to ${picked.length} email(s).`, 'good');
                setLabelName('');
              }}
            >
              Create
            </button>
          </div>
        </Modal>
      )}
      {opened && (
        <Modal title={opened.subject} onClose={() => setOpenId(null)}>
          <p className="text-xs text-ink/55">
            From {opened.from} · to {opened.to.join(', ')}
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm">{opened.text}</p>
          {opened.attachments.length > 0 && <p className="mt-2 text-sm">📎 {opened.attachments.map((a) => a.name).join(', ')}</p>}
          {opened.from !== 'you' && (
            <div className="mt-4 flex gap-2">
              <button type="button" className={ghost} onClick={() => (setDraft({ ...empty, to: opened.from, subject: `Re: ${opened.subject}` }), setOpenId(null))}>
                ↩ Reply
              </button>
              <button type="button" className={primary} onClick={() => (setDraft({ ...empty, to: [opened.from, ...opened.to.filter((t) => t !== 'you')].join(', '), subject: `Re: ${opened.subject}`, replyAll: true }), setOpenId(null))}>
                ↩↩ Reply all
              </button>
            </div>
          )}
        </Modal>
      )}
      {draft && (
        <Modal title={draft.replyAll ? 'Reply all' : 'New message'} onClose={() => setDraft(null)}>
          <div className="space-y-2 text-sm">
            <input value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} placeholder="To" className={input} aria-label="To" />
            <input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} placeholder="Subject" className={input} aria-label="Subject" />
            <textarea value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={6} placeholder={'Dear …,\n\n…\n\nKind regards,\nYour name'} className={input} aria-label="Message" />
            {draft.attachments.length > 0 && <p>📎 {draft.attachments.map((a) => `${a.name}${a.fromDrive ? ' (Drive)' : ''}`).join(', ')}</p>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={primary} onClick={send}>
              Send
            </button>
            <button type="button" className={ghost} onClick={() => setPick('computer')} title="Attach a file from this computer">
              📎 Attach file
            </button>
            <button type="button" className={ghost} onClick={() => setPick('drive')} title="Insert files using Drive">
              ▲ Insert from Drive
            </button>
          </div>
          {pick && (
            <div className="mt-3 rounded-xl border border-[#e3ddd0] p-2">
              <p className="px-2 text-xs font-semibold text-ink/60">{pick === 'drive' ? 'Your Drive' : 'This computer (Downloads)'}</p>
              {(pick === 'drive' ? ws.drive.items.filter((i) => i.kind !== 'folder').map((i) => i.name) : ws.drive.computer).map((n) => (
                <button key={n} type="button" className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[#f1f3f4]" onClick={() => (setDraft({ ...draft, attachments: [...draft.attachments.filter((a) => a.name !== n), { name: n, fromDrive: pick === 'drive' }] }), setPick(null))}>
                  {pick === 'drive' ? '▲' : '📄'} {n}
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
