'use client';

import { useState } from 'react';
import type { CalEvent } from './state';
import { uid } from './state';
import { AppBar, Modal, ghost, input, primary, type AppProps } from './ui';

const blank = (today: string): CalEvent => ({ id: '', title: '', date: today, start: '09:00', end: '10:00', location: '', description: '', guests: [], reminder: 'none', repeat: 'none', attachments: [] });
const nice = (d: string) => new Date(`${d}T00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** Google Calendar look-alike: create, edit and open events. */
export function CalendarApp({ ws, update, say }: AppProps) {
  const [edit, setEdit] = useState<CalEvent | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [guest, setGuest] = useState('');
  const today = ws.cal.today;
  // Dates as local YYYY-MM-DD (not toISOString, which shifts a day in UTC+3).
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const days = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 1);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i);
    return ymd(d);
  });
  const opened = ws.cal.events.find((e) => e.id === openId);
  const set = (patch: Partial<CalEvent>) => setEdit((e) => e && { ...e, ...patch });

  return (
    <div className="relative bg-white">
      <AppBar app="calendar">
        <button type="button" className={primary} onClick={() => setEdit(blank(today))}>
          ＋ Create
        </button>
      </AppBar>
      <div className="p-3">
        <p className="mb-2 font-semibold text-ink">{new Date(`${today}T00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-[#e3ddd0] bg-[#e3ddd0] text-xs">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="bg-[#f8f9fa] py-1 text-center font-semibold text-ink/60">
              {d}
            </div>
          ))}
          {days.map((d) => (
            <button key={d} type="button" onDoubleClick={() => setEdit({ ...blank(today), date: d })} className={`min-h-[4.2rem] bg-white p-1 text-left align-top ${d.slice(0, 7) !== today.slice(0, 7) ? 'text-ink/30' : ''}`}>
              <span className={`inline-block rounded-full px-1.5 ${d === today ? 'bg-[#1a73e8] text-white' : ''}`}>{Number(d.slice(8))}</span>
              {ws.cal.events
                .filter((e) => e.date === d || (e.repeat === 'monthly' && e.date.slice(8) === d.slice(8) && d > e.date))
                .map((e) => (
                  <span key={e.id + d} role="button" tabIndex={0} onClick={(ev) => (ev.stopPropagation(), setOpenId(e.id))} className="mt-0.5 block truncate rounded bg-[#1a73e8] px-1 text-[0.65rem] text-white">
                    {e.start} {e.title}
                  </span>
                ))}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink/50">Use ＋ Create (or double-click a day). Click an event to open it.</p>
      </div>

      {edit && (
        <Modal title={edit.id ? 'Edit event' : 'New event'} onClose={() => setEdit(null)}>
          <div className="max-h-[26rem] space-y-2 overflow-y-auto pr-1 text-sm">
            <input value={edit.title} onChange={(e) => set({ title: e.target.value })} placeholder="Add title" className={`${input} text-lg`} aria-label="Event title" />
            <div className="grid grid-cols-3 gap-2">
              <input type="date" value={edit.date} onChange={(e) => set({ date: e.target.value })} className={input} aria-label="Date" />
              <input type="time" value={edit.start} onChange={(e) => set({ start: e.target.value })} className={input} aria-label="Start time" />
              <input type="time" value={edit.end} onChange={(e) => set({ end: e.target.value })} className={input} aria-label="End time" />
            </div>
            <select value={edit.repeat} onChange={(e) => set({ repeat: e.target.value })} className={input} aria-label="Repeat">
              <option value="none">Does not repeat</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <input value={edit.location} onChange={(e) => set({ location: e.target.value })} placeholder="Add location" className={input} aria-label="Location" />
            <textarea value={edit.description} onChange={(e) => set({ description: e.target.value })} placeholder="Add description" rows={2} className={input} aria-label="Description" />
            <select value={edit.reminder} onChange={(e) => set({ reminder: e.target.value })} className={input} aria-label="Reminder">
              <option value="none">No reminder</option>
              <option value="30m">30 minutes before</option>
              <option value="1d">1 day before</option>
            </select>
            <div className="flex gap-2">
              <input value={guest} onChange={(e) => setGuest(e.target.value)} placeholder="Add guests (email)" className={input} aria-label="Guest email" />
              <button type="button" className={ghost} onClick={() => {
                const g = guest.trim().toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g)) return say('Type a full email address for the guest.', 'bad');
                set({ guests: [...new Set([...edit.guests, g])] });
                setGuest('');
              }}>
                Add
              </button>
            </div>
            {edit.guests.length > 0 && <p className="text-ink/70">Guests: {edit.guests.join(', ')}</p>}
            <select value="" onChange={(e) => e.target.value && set({ attachments: [...new Set([...edit.attachments, e.target.value])] })} className={input} aria-label="Attach from Drive">
              <option value="">📎 Attach a file from Drive…</option>
              {ws.drive.items.filter((i) => i.kind !== 'folder').map((i) => (
                <option key={i.id} value={i.name}>
                  {i.name}
                </option>
              ))}
            </select>
            {edit.attachments.length > 0 && <p className="text-ink/70">Attached: {edit.attachments.join(', ')}</p>}
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className={primary}
              onClick={() => {
                if (!edit.title.trim()) return say('Give the event a title.', 'bad');
                update((w) => {
                  const e = { ...edit, id: edit.id || uid('e'), title: edit.title.trim() };
                  const i = w.cal.events.findIndex((x) => x.id === e.id);
                  if (i >= 0) w.cal.events[i] = e;
                  else w.cal.events.push(e);
                });
                say(`Saved: ${edit.title.trim()}, ${nice(edit.date)}, ${edit.start}.`, 'good');
                setEdit(null);
              }}
            >
              Save
            </button>
          </div>
        </Modal>
      )}
      {opened && (
        <Modal title={opened.title} onClose={() => setOpenId(null)}>
          <div className="space-y-1 text-sm text-ink/80">
            <p>
              {nice(opened.date)}, {opened.start} to {opened.end}
              {opened.repeat !== 'none' && ` · repeats ${opened.repeat}`}
            </p>
            {opened.location && <p>📍 {opened.location}</p>}
            {opened.description && <p>📝 {opened.description}</p>}
            {opened.reminder !== 'none' && <p>🔔 {opened.reminder === '1d' ? '1 day before' : '30 minutes before'}</p>}
            {opened.attachments.length > 0 && <p>📎 {opened.attachments.join(', ')}</p>}
          </div>
          {opened.guests.length > 0 && (
            <div className="mt-3 rounded-xl bg-[#f8f9fa] p-3 text-sm">
              <p className="font-semibold">
                {opened.guests.length} guests · {Math.min(1, opened.guests.length)} yes, {Math.max(0, opened.guests.length - 1)} awaiting
              </p>
              <button type="button" className="mt-1 text-[#1a73e8]" onClick={() => (update((w) => void (w.cal.guestListViewed = true)), say('You can see who said yes and who has not answered yet.', 'good'))}>
                See guest answers
              </button>
              {ws.cal.guestListViewed && (
                <ul className="mt-2 space-y-1">
                  {opened.guests.map((g, i) => (
                    <li key={g}>
                      {i === 0 ? '✅' : '⏳'} {g} · {i === 0 ? 'Yes' : 'Awaiting'}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <button type="button" className={ghost} onClick={() => (setEdit(opened), setOpenId(null))}>
              ✎ Edit event
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
