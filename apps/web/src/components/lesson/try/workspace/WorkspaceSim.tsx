'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from '../shared';
import { savePractice } from '../TypingTrainer';
import { appFor, check, initialState, type AppId, type WS } from './state';
import { APP_NAME, AppMark, input, primary } from './ui';
import { DriveApp } from './DriveApp';
import { DocsApp } from './DocsApp';
import { SheetsApp } from './SheetsApp';
import { SlidesApp } from './SlidesApp';
import { CalendarApp } from './CalendarApp';
import { FormsApp } from './FormsApp';
import { GmailApp } from './GmailApp';

type Task = { id: string; text: string; check?: string; uses?: string };
export type WorkspaceBlock = { sim: string; mode?: string; instructions?: string; start?: Record<string, unknown>; tasks?: Task[]; steps?: Task[]; success?: string };

const TITLES: Record<string, string> = {
  'drive-sim': 'Google Drive practice',
  'docs-sim': 'Google Docs practice',
  'sheets-sim': 'Google Sheets practice',
  'slides-sim': 'Google Slides practice',
  'calendar-sim': 'Google Calendar practice',
  'forms-sim': 'Google Forms practice',
  'email-sim': 'Gmail practice',
  project: 'Your project',
};

/**
 * The Google Workspace practice: the apps a lesson needs, sharing one practice account, with the
 * lesson's tasks ticking in order as their checks come true (content/courses/google-workspace).
 */
export function WorkspaceSim({ block, nodeId }: { block: WorkspaceBlock; nodeId?: string }) {
  const tasks = useMemo(() => (block.tasks ?? block.steps ?? []).map((t) => ({ ...t, check: String(t.check ?? '').replace(/^"|"$/g, '') })), [block]);
  const mainApp = appFor(block.sim, block.mode, undefined, tasks[0]?.check);
  const apps = useMemo(() => {
    const list: AppId[] = [block.sim === 'project' ? appFor('', '', tasks[0]?.uses, tasks[0]?.check) : mainApp];
    for (const t of tasks) if (t.uses) list.push(appFor('', '', t.uses));
    if (block.sim === 'docs-sim' && block.mode === 'data-story') list.unshift('sheets');
    if (block.sim === 'forms-sim' && block.mode === 'link-sheets') list.push('sheets');
    return [...new Set(list)];
  }, [block, tasks, mainApp]);

  const [ws, setWs] = useState<WS>(() => initialState(block.sim, block.start ?? {}, tasks));
  const [app, setApp] = useState<AppId>(apps[0]);
  const [done, setDone] = useState(0);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const [answer, setAnswer] = useState('');
  const latest = useRef({ ws, done });

  /** Every change: apply it, then tick the next tasks whose checks are now true (they stay ticked). */
  const update = useCallback(
    (fn: (w: WS) => void) => {
      const next = structuredClone(latest.current.ws);
      fn(next);
      let d = latest.current.done;
      while (d < tasks.length && check(next, tasks[d].check ?? '')) d++;
      const advanced = d !== latest.current.done;
      latest.current = { ws: next, done: d };
      setWs(next);
      if (!advanced) return;
      setDone(d);
      setMsg({ text: d >= tasks.length ? block.success ?? 'All done! Great work.' : `✓ Done. Next: ${tasks[d].text}`, tone: 'good' });
      if (tasks[d]?.uses) setApp(appFor('', '', tasks[d].uses));
      if (d >= tasks.length) savePractice(nodeId, 'workspace', { done: d, total: tasks.length });
    },
    [tasks, block.success, nodeId],
  );
  const say = useCallback((text: string, tone: 'good' | 'bad' | 'info' = 'info') => setMsg({ text, tone }), []);
  const open = useCallback((a: AppId) => {
    if (apps.includes(a)) setApp(a);
  }, [apps]);

  const current = tasks[done];
  const asks = current?.check?.startsWith('answer_given');
  const props = { ws, update, mode: block.mode, open, say };

  return (
    <PracticeFrame title={TITLES[block.sim] ?? 'Practice'} instructions={block.instructions} done={done >= tasks.length}>
      <TaskList tasks={tasks} doneCount={done} />
      {asks && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update((w) => void (w.answers[current.id] = answer));
            if (!check({ ...ws, answers: { ...ws.answers, [current.id]: answer } }, current.check ?? '')) say('Not quite. Look again at the numbers, then try again.', 'bad');
          }}
        >
          <input value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer" className={input} aria-label="Your answer" />
          <button type="submit" className={primary}>
            Check
          </button>
        </form>
      )}
      <div className="mt-5 overflow-hidden rounded-2xl border-2 border-ink/80 bg-[#f1ece2]">
        <div className="flex items-center gap-1 border-b border-[#d4cbb8] bg-[#e9e2d3] px-2 pt-2">
          {apps.map((a) => (
            <button key={a} type="button" onClick={() => setApp(a)} className={`flex items-center gap-2 rounded-t-lg px-3 py-1.5 text-sm ${app === a ? 'bg-white font-semibold text-ink' : 'text-ink/60 hover:bg-white/60'}`}>
              <AppMark app={a} size={18} />
              {APP_NAME[a]}
            </button>
          ))}
          <span className="ml-auto pb-1 pr-1 text-xs text-ink/45">practice account · nothing here is real</span>
        </div>
        <div className="relative">
          {app === 'drive' && <DriveApp {...props} />}
          {app === 'docs' && <DocsApp {...props} />}
          {app === 'sheets' && <SheetsApp {...props} />}
          {app === 'slides' && <SlidesApp {...props} />}
          {app === 'calendar' && <CalendarApp {...props} />}
          {app === 'forms' && <FormsApp {...props} />}
          {app === 'gmail' && <GmailApp {...props} />}
        </div>
      </div>
      <Toast text={msg?.text ?? null} tone={msg?.tone} />
    </PracticeFrame>
  );
}
