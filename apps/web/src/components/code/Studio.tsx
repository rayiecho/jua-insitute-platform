'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Files } from '@/components/lesson/try/web/checks';
import { CodeArea } from './CodeArea';
import { TEMPLATES } from './templates';

/**
 * Code studio: the learner's own projects in the Jua code editor. Saved to their account
 * (/api/code-projects) so they open on any computer; on this device until that table exists.
 */
type Project = { id: string; name: string; files: Files; updated_at: string };
type Status = { text: string; bad?: boolean };
export const IMPORT_KEY = 'jua-studio-import';

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

export function Studio({ userId }: { userId: string }) {
  const localKey = `jua-studio:${userId}`;
  const [ready, setReady] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [open, setOpen] = useState<Project | null>(null);
  const [status, setStatus] = useState<Status>({ text: '' });
  const [busy, setBusy] = useState(false);
  const dirty = useRef(false);
  const saving = useRef<Promise<void> | null>(null);

  const readLocal = useCallback((): Project[] => {
    try {
      return JSON.parse(localStorage.getItem(localKey) ?? '[]') as Project[];
    } catch {
      return [];
    }
  }, [localKey]);
  const writeLocal = (list: Project[]) => localStorage.setItem(localKey, JSON.stringify(list.slice(0, 30)));

  const create = useCallback(
    async (name: string, files: Files, isReady: boolean) => {
      const fresh: Project = { id: `local-${Date.now()}`, name, files, updated_at: new Date().toISOString() };
      if (isReady) {
        const res = await fetch('/api/code-projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', name, files }) });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(d.error ?? 'The project could not be made. Check your internet and try again.');
          return;
        }
        fresh.id = d.id;
      } else writeLocal([fresh, ...readLocal()]);
      setProjects((l) => [fresh, ...l]);
      setOpen(fresh);
      setStatus({ text: isReady ? 'Saved to your account' : 'Saved on this computer' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [readLocal],
  );

  // Load the list, then open anything a lesson sent here ("Copy to Code studio").
  useEffect(() => {
    let gone = false;
    (async () => {
      const d = await fetch('/api/code-projects')
        .then((r) => r.json())
        .catch(() => ({ ready: false, projects: [] }));
      if (gone) return;
      const isReady = d.ready === true;
      setReady(isReady);
      setProjects(isReady ? d.projects : readLocal());
      const sent = sessionStorage.getItem(IMPORT_KEY);
      if (sent) {
        sessionStorage.removeItem(IMPORT_KEY);
        try {
          const { name, files } = JSON.parse(sent) as { name: string; files: Files };
          await create(name, files, isReady);
        } catch {
          // Nothing usable was sent.
        }
      }
    })();
    return () => {
      gone = true;
    };
  }, [readLocal, create]);

  // Save a moment after the last change.
  const save = useCallback(
    async (p: Project) => {
      dirty.current = false;
      if (!ready || p.id.startsWith('local-')) {
        writeLocal([{ ...p, updated_at: new Date().toISOString() }, ...readLocal().filter((x) => x.id !== p.id)]);
        setStatus({ text: 'Saved on this computer' });
        return;
      }
      setStatus({ text: 'Saving…' });
      const res = await fetch('/api/code-projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', id: p.id, name: p.name, files: p.files }) }).catch(() => null);
      const d = res ? await res.json().catch(() => ({})) : {};
      setStatus(res?.ok ? { text: 'Saved to your account' } : { text: `Not saved: ${d.error ?? 'no internet. Keep this page open; it saves when you change something again.'}`, bad: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, readLocal],
  );
  useEffect(() => {
    if (!open || !dirty.current) return;
    const t = setTimeout(() => (saving.current = save(open)), 1200);
    return () => clearTimeout(t);
  }, [open, save]);
  // Leaving with unsaved work: save it first.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const change = (p: Partial<Project>) => {
    dirty.current = true;
    setStatus({ text: 'Changed…' });
    setOpen((o) => (o ? { ...o, ...p } : o));
  };
  const close = async () => {
    if (open && dirty.current) await save(open);
    await saving.current;
    if (open) setProjects((l) => [{ ...open, updated_at: new Date().toISOString() }, ...l.filter((x) => x.id !== open.id)]);
    setOpen(null);
  };
  const remove = async (p: Project) => {
    if (!confirm(`Delete "${p.name}" and all its files? This cannot be undone.`)) return;
    setBusy(true);
    if (ready && !p.id.startsWith('local-')) {
      const res = await fetch('/api/code-projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', id: p.id }) }).catch(() => null);
      if (!res?.ok) {
        setBusy(false);
        return alert('It could not be deleted. Check your internet and try again.');
      }
    } else writeLocal(readLocal().filter((x) => x.id !== p.id));
    setProjects((l) => l.filter((x) => x.id !== p.id));
    setBusy(false);
  };

  if (open)
    return (
      <div className="flex h-[calc(100dvh-8.5rem)] min-h-[34rem] flex-col gap-2 sm:gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={close} className="rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-gold">
            ← All projects
          </button>
          <label className="sr-only" htmlFor="project-name">
            Project name
          </label>
          <input id="project-name" value={open.name} maxLength={80} onChange={(e) => change({ name: e.target.value })} className="order-last w-full min-w-0 rounded-xl border border-transparent bg-transparent px-2 py-1 font-serif text-lg sm:order-none sm:w-auto sm:flex-1 sm:py-1.5 sm:text-xl font-semibold text-ink hover:border-border focus:border-gold focus:bg-white focus:outline-none" />
          <span className={`ml-auto text-xs sm:ml-0 sm:text-sm ${status.bad ? 'text-red-700' : 'text-ink/55'}`} role="status">
            {status.text}
          </span>
        </div>
        <div className="min-h-0 flex-1">
          <CodeArea key={open.id} title={open.name || 'Project'} files={open.files} onFiles={(files) => change({ files })} canAdd locked={['index.html']} widths={[360, 768]} saveNote={status.text || (ready ? 'Saved to your account' : 'Saved on this computer')} zipName={`${(open.name || 'project').replace(/[^\w-]+/g, '-').toLowerCase()}.zip`} fill />
        </div>
      </div>
    );

  return (
    <div className="max-w-5xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Code studio</h1>
      <p className="mt-1 max-w-2xl text-ink/65">Practise HTML, CSS, JavaScript and Python in a real code editor, the same one inside VS Code. Your web page shows beside your code as you type; Python programs print their answers when you press Run.</p>
      {ready === false && <p className="mt-3 max-w-2xl rounded-xl bg-gold/15 px-4 py-2.5 text-sm text-ink">Projects are kept on this computer for now. Download a .zip from the editor to keep a copy.</p>}
      {ready && <p className="mt-2 text-sm text-ink/55">Projects are saved to your account, so you can open them on any computer.</p>}

      <h2 className="mt-8 font-serif text-xl font-semibold text-ink">Start a new project</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {TEMPLATES.map((t) => (
          <button key={t.id} type="button" disabled={ready === null || busy} onClick={() => create(t.name, t.files, !!ready)} className="rounded-2xl border border-border bg-white p-4 text-left hover:border-gold disabled:opacity-50">
            <span className="flex items-center gap-2 font-semibold text-ink">
              <span className="rounded-md bg-ink px-1.5 py-0.5 font-mono text-[11px] text-gold">{'</>'}</span>
              {t.name}
            </span>
            <span className="mt-1 block text-sm text-ink/60">{t.text}</span>
          </button>
        ))}
      </div>

      <h2 className="mt-9 font-serif text-xl font-semibold text-ink">My projects</h2>
      {ready === null && <p className="mt-3 text-sm text-ink/55">Loading…</p>}
      {ready !== null && !projects.length && <p className="mt-3 text-sm text-ink/55">No projects yet. Start one above, or press &ldquo;Copy to Code studio&rdquo; in a coding lesson.</p>}
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {projects.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4">
            <button type="button" onClick={() => setOpen(p)} className="min-w-0 flex-1 text-left">
              <span className="block truncate font-semibold text-ink">{p.name}</span>
              <span className="block text-sm text-ink/55">
                {Object.keys(p.files).length} file{Object.keys(p.files).length === 1 ? '' : 's'} · changed {ago(p.updated_at)}
              </span>
            </button>
            <button type="button" onClick={() => setOpen(p)} className="rounded-xl bg-ink px-3 py-1.5 text-sm font-semibold text-white">
              Open
            </button>
            <button type="button" disabled={busy} onClick={() => remove(p)} className="rounded-xl px-2 py-1.5 text-sm text-ink/50 hover:text-red-700" aria-label={`Delete ${p.name}`}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
