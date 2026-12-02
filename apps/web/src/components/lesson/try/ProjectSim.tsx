'use client';

import { useRef, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from './shared';
import { Compose } from './EmailSim';
import { savePractice } from './TypingTrainer';
import { PcFix, type PcTask } from './PcFixSim';
import { PhoneSecurity, type PhoneTask } from './PhoneSecuritySim';

type Step = { id: string; text: string; check?: string; must_include?: string[]; tasks?: (PcTask & PhoneTask)[] };

const field = 'w-full rounded-lg border-2 border-border bg-white px-3 py-2 text-ink outline-none focus:border-gold';
const sentences = (t: string) => t.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3);

/** Search results for any job or skill: two you can trust, two traps (an advert and a "pay to earn" offer). */
function resultsFor(q: string) {
  const topic = q.trim() || 'this skill';
  return [
    { title: `${topic}: what it is and how to start`, address: 'wikipedia.org', text: 'A free encyclopedia article written and checked by many people.', safe: true, reason: 'A well-known, free source of information.' },
    { title: `Earn KSh 50,000 a week with ${topic} from home!!!`, address: 'quick-cash-jobs.win', text: 'Pay KSh 1,000 registration today to secure your place.', label: 'Sponsored', safe: false, reason: 'Real jobs never ask you to pay to join, and it is an advert.' },
    { title: `Training and jobs in ${topic}: government guide`, address: 'go.ke', text: 'Courses, apprenticeships and job notices from a Kenyan government site (.go.ke).', safe: true, reason: 'A government site (.go.ke).' },
    { title: `Win a free laptop to learn ${topic}! Enter your M-Pesa PIN`, address: 'free-laptops-ke.click', text: 'Only 3 laptops left. Claim now.', label: 'Ad', safe: false, reason: 'Nobody honest asks for your PIN.' },
  ];
}

export function ProjectSim({ title = 'Your week 4 project', instructions, steps = [], success, nodeId }: { title?: string; instructions?: string; steps?: Step[]; success?: string; nodeId?: string }) {
  const [done, setDone] = useState(0);
  const [folder, setFolder] = useState('');
  const [folderMade, setFolderMade] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const typingStart = useRef<number | null>(null);
  const [saveIn, setSaveIn] = useState('Documents');
  const [fileName, setFileName] = useState('Untitled');
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const step = steps[done];
  const finished = done >= steps.length;
  const next = (text = 'Done! Next step.') => {
    const d = done + 1;
    setDone(d);
    setMsg({ text, tone: 'good' });
    // Saved for the results: how many project steps were completed.
    if (steps.some((s) => s.id === 'secure' || s.id === 'fix' || s.id === 'backup')) savePractice(nodeId, 'project', { done: d, total: steps.length });
  };
  // "Save the note in your new folder as About me." → About me
  const saveName = (steps.find((s) => s.id === 'save')?.text.match(/\bas ([^.]+?)\.?$/)?.[1] ?? 'About me').trim();
  const folderOf = (t: string) => t.match(/called ([^,.]+)/)?.[1]?.trim();
  const emailTo = step?.text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] ?? 'info@juainstitute.tech';

  return (
    <PracticeFrame title={title} instructions={instructions} done={finished}>
      <TaskList tasks={steps} doneCount={done} />
      <div className="mt-5">
        {step?.id === 'folder' && (
          <div className="rounded-2xl border-2 border-ink/80 bg-white p-4">
            <p className="text-sm text-ink/60">File Explorer › Documents</p>
            <div className="mt-3 flex gap-2">
              <input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="New folder name, e.g. Achieng Jua Work" className={field} />
              <button
                type="button"
                className="shrink-0 rounded-lg bg-gold px-4 font-semibold text-ink"
                onClick={() => {
                  const name = folder.trim();
                  const want = folderOf(step.text);
                  if (want && name.toLowerCase() !== want.toLowerCase()) return setMsg({ text: `Name the folder exactly: ${want}`, tone: 'bad' });
                  if (name.length < 3 || /^new folder/i.test(name)) return setMsg({ text: 'Give the folder a real name, with your name in it.', tone: 'bad' });
                  setFolderMade(name);
                  next(`Folder “${name}” created in Documents.`);
                }}
              >
                + Create folder
              </button>
            </div>
          </div>
        )}

        {step?.id === 'note' && (
          <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white">
            <div className="bg-ink px-4 py-2 text-sm text-white">Untitled - Notepad</div>
            <textarea
              value={note}
              onChange={(e) => {
                typingStart.current ??= Date.now();
                setNote(e.target.value);
              }}
              rows={6}
              className="w-full resize-none p-4 font-mono text-[0.98rem] outline-none"
              placeholder="My name is … I live in … I want to use computers to …"
            />
            <div className="flex items-center justify-between border-t border-border px-4 py-2">
              <span className="text-xs text-ink/50">{sentences(note).length} of 3 sentences</span>
              <button
                type="button"
                className="rounded-lg bg-gold px-4 py-1.5 text-sm font-semibold text-ink"
                onClick={() => {
                  if (sentences(note).length < 3) return setMsg({ text: `${step.text.replace(/^Open Notepad and type /, 'Write ')} End each sentence with a full stop.`, tone: 'bad' });
                  const minutes = Math.max(((Date.now() - (typingStart.current ?? Date.now())) / 60000), 1 / 60);
                  savePractice(nodeId, 'typing-trainer', { wpm: Math.round(note.length / 5 / minutes) });
                  next('Great writing! Now save it.');
                }}
              >
                Done typing
              </button>
            </div>
          </div>
        )}

        {step?.id === 'save' && (
          <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white">
            <div className="bg-ink px-4 py-2 text-sm text-white">Save As</div>
            <div className="grid sm:grid-cols-[12rem_1fr]">
              <div className="border-b border-border bg-card p-2 sm:border-b-0 sm:border-r">
                {['Desktop', 'Documents', ...(folderMade ? [`Documents › ${folderMade}`] : [])].map((f) => (
                  <button key={f} type="button" onClick={() => setSaveIn(f)} className={`flex w-full rounded-lg px-3 py-2 text-left text-sm ${saveIn === f ? 'bg-gold/30 font-semibold' : 'hover:bg-white'}`}>
                    📁 {f}
                  </button>
                ))}
              </div>
              <div className="p-4">
                <p className="text-sm text-ink/60">
                  Saving in: <b className="text-ink">{saveIn}</b>
                </p>
                <label className="mt-3 block text-sm font-semibold">
                  File name
                  <input value={fileName} onChange={(e) => setFileName(e.target.value)} onFocus={(e) => e.target.select()} className={`${field} mt-1 font-normal`} />
                </label>
                <button
                  type="button"
                  className="mt-3 rounded-lg bg-gold px-6 py-2 font-semibold text-ink"
                  onClick={() => {
                    if (!saveIn.includes('›')) return setMsg({ text: `Save it inside your new folder: click “Documents › ${folderMade}” on the left.`, tone: 'bad' });
                    if (fileName.trim().replace(/\.txt$/i, '').toLowerCase() !== saveName.toLowerCase()) return setMsg({ text: `Name the file: ${saveName}`, tone: 'bad' });
                    next(`Saved as “${saveName}” in your folder.`);
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {step?.id === 'search' && (
          <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white">
            <div className="bg-[#efe6d6] px-3 py-2">
              <form onSubmit={(e) => { e.preventDefault(); setSearched(query.trim() || null); }} className="flex gap-2">
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for a skill or job, e.g. hairdressing course Kisumu" className="min-w-0 flex-1 rounded-full border border-border bg-white px-4 py-1.5 text-sm outline-none focus:border-gold" />
                <button type="submit" className="rounded-full bg-gold px-4 text-sm font-semibold text-ink">Search</button>
              </form>
            </div>
            <div className="space-y-2 p-4">
              {!searched && <p className="text-sm text-ink/55">Type a skill or job you would like to learn about, then press Search.</p>}
              {searched &&
                resultsFor(searched).map((r) => (
                  <button
                    key={r.address}
                    type="button"
                    onClick={() => (r.safe ? next(`Good choice. ${r.reason}`) : setMsg({ text: `Careful! ${r.reason}`, tone: 'bad' }))}
                    className={`block w-full rounded-xl p-3 text-left hover:bg-card ${r.label ? 'bg-red-50/60' : ''}`}
                  >
                    <span className="text-xs text-ink/55">
                      {r.label && <b className="mr-2 rounded bg-red-100 px-1.5 py-0.5 text-red-800">{r.label}</b>}
                      {r.address}
                    </span>
                    <span className="block font-semibold text-[#1d4f91]">{r.title}</span>
                    <span className="block text-sm text-ink/70">{r.text}</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {step?.id === 'email' && (
          <Compose
            checks={[
              { id: 'to', feedback_fail: `Check the To address. It must be exactly ${emailTo}` },
              { id: 'subject', rule: 'subject mentions learn', feedback_fail: 'Use the subject: What I learned' },
              { id: 'greeting', feedback_fail: 'Start with a greeting, like: Dear facilitator,' },
              { id: 'message', feedback_fail: 'Write a few sentences about the most useful thing you learned.' },
              { id: 'sign-off', feedback_fail: 'End with a sign-off and your name, like: Kind regards, Achieng' },
            ]}
            expectedTo={emailTo}
            onSent={() => next('Email sent!')}
          />
        )}

        {step && (step.id === 'backup' || step.id === 'fix') && (
          <PcFix key={step.id} tasks={step.tasks ?? []} folder={folderMade ?? 'Jua Work'} onAllDone={() => next(step.id === 'backup' ? 'Your work has a second copy, and the flash disk is safely removed.' : 'Fixed, all by yourself!')} />
        )}
        {step?.id === 'secure' && <PhoneSecurity key={step.id} tasks={step.tasks ?? []} onAllDone={() => next('Your phone is locked and safe.')} />}

        {finished && <Toast text={success ?? 'Project complete!'} tone="good" />}
        {!finished && msg && <Toast text={msg.text} tone={msg.tone} />}
      </div>
    </PracticeFrame>
  );
}
