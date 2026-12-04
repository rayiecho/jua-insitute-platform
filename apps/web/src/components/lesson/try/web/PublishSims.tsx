'use client';

import { useEffect, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from '../shared';
import { useTaskRunner, type MobileTask } from '../mobile/shared';
import { CodeEditorPanel } from './CodeEditorSim';

/**
 * Web basics, week 6 and the project: tidying a website folder (file-explorer-sim "website"),
 * publishing with a pretend GitHub Pages (browser-sim "github-pages"), and the final project.
 */

// ---------------------------------------------------------------- website folder
type Entry = { path: string; folder?: boolean };
export function WebsiteFolderSim({ instructions, start, tasks = [], success }: { instructions?: string; start?: { folder?: string; files?: string[]; html_refs?: Record<string, string[]> }; tasks?: MobileTask[]; success?: string }) {
  const root = start?.folder ?? 'my-site';
  const [entries, setEntries] = useState<Entry[]>(() => (start?.files ?? []).map((f) => ({ path: `${root}/${f}` })));
  const [here, setHere] = useState(root);
  const [sel, setSel] = useState<string | null>(null);
  const [rename, setRename] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [previewed, setPreviewed] = useState<string[] | null>(null);
  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [finished, setFinished] = useState(false);
  const runner = useTaskRunner(tasks, facts, {}, () => setFinished(true));
  const exists = (p: string) => entries.some((e) => e.path === p);
  const update = (next: Entry[]) => {
    setEntries(next);
    setFacts((x) => new Set([...x, ...next.map((e) => `file_exists:${e.path}`)]));
  };
  const kids = entries.filter((e) => e.path.slice(0, e.path.lastIndexOf('/')) === here);
  const folders = [root, ...entries.filter((e) => e.folder).map((e) => e.path)];
  const name = (p: string) => p.slice(p.lastIndexOf('/') + 1);
  return (
    <PracticeFrame title="Organise your website files" instructions={instructions} done={finished}>
      <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white">
          <div className="flex items-center gap-2 bg-ink px-3 py-2 text-sm text-white">
            <button type="button" disabled={here === root} onClick={() => setHere(here.slice(0, here.lastIndexOf('/')))} className="rounded px-1 disabled:opacity-30" aria-label="Up">
              ↑
            </button>
            <span className="font-mono">📁 {here}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 p-3 sm:grid-cols-4">
            {kids.map((e) => (
              <button
                key={e.path}
                type="button"
                onClick={() => (setSel(e.path), setRename(name(e.path)))}
                onDoubleClick={() => e.folder && (setHere(e.path), setSel(null))}
                className={`flex flex-col items-center gap-1 rounded-xl p-2 text-center text-xs ${sel === e.path ? 'bg-gold/25 ring-2 ring-gold' : 'hover:bg-card'}`}
              >
                <span className="text-3xl">{e.folder ? '📁' : /\.(jpe?g|png)$/i.test(e.path) ? '🖼️' : /\.html$/i.test(e.path) ? '🌐' : /\.css$/i.test(e.path) ? '🎨' : '📄'}</span>
                <span className="break-all font-mono">{name(e.path)}</span>
              </button>
            ))}
            {!kids.length && <p className="col-span-full text-sm text-ink/50">This folder is empty.</p>}
          </div>
          <div className="space-y-2 border-t border-border bg-card p-3 text-sm">
            {sel && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{name(sel)}:</span>
                <input value={rename} onChange={(e) => setRename(e.target.value)} aria-label="New name" className="min-w-0 flex-1 rounded-lg border-2 border-border px-2 py-1 font-mono text-sm" />
                <button
                  type="button"
                  onClick={() => {
                    const n = rename.trim();
                    if (!n || /[\\/]/.test(n)) return runner.say('Type a name without slashes.', 'bad');
                    const to = `${sel.slice(0, sel.lastIndexOf('/'))}/${n}`;
                    if (exists(to)) return runner.say('Something already has that name.', 'bad');
                    update(entries.map((e) => (e.path === sel || e.path.startsWith(`${sel}/`) ? { ...e, path: to + e.path.slice(sel.length) } : e)));
                    setSel(to);
                  }}
                  className="rounded-lg bg-ink px-3 py-1 font-semibold text-white"
                >
                  Rename
                </button>
                {!entries.find((e) => e.path === sel)?.folder && (
                  <select
                    aria-label="Move to"
                    value=""
                    onChange={(e) => {
                      const dest = e.target.value;
                      if (!dest) return;
                      const to = `${dest}/${name(sel)}`;
                      if (exists(to)) return runner.say('A file with that name is already there.', 'bad');
                      update(entries.map((x) => (x.path === sel ? { ...x, path: to } : x)));
                      setSel(null);
                    }}
                    className="rounded-lg border-2 border-border px-2 py-1"
                  >
                    <option value="">Move to…</option>
                    {folders.filter((f) => f !== sel.slice(0, sel.lastIndexOf('/'))).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
            <div className="flex gap-2">
              <input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder="New folder name" className="min-w-0 flex-1 rounded-lg border-2 border-border px-2 py-1 font-mono text-sm" />
              <button
                type="button"
                onClick={() => {
                  const n = newFolder.trim();
                  if (!n || exists(`${here}/${n}`)) return runner.say('Type a new folder name.', 'bad');
                  update([...entries, { path: `${here}/${n}`, folder: true }]);
                  setNewFolder('');
                }}
                className="rounded-lg border-2 border-border bg-white px-3 py-1 font-semibold"
              >
                + New folder
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const refs = Object.entries(start?.html_refs ?? {}).flatMap(([page, list]) => [page, ...list]);
                const broken = refs.filter((r) => !exists(`${root}/${r}`));
                setPreviewed(broken);
                if (!broken.length) setFacts((x) => new Set([...x, 'no_broken_links']));
              }}
              className="w-full rounded-full bg-gold py-2 font-semibold text-ink"
            >
              🌐 Open the preview
            </button>
            {previewed && (previewed.length ? <p className="text-red-700">Broken: {previewed.join(', ')} (names must match exactly, even capital letters).</p> : <p className="text-emerald-700">✓ The page loads, with its style and both pictures.</p>)}
          </div>
        </div>
        <div>
          <TaskList tasks={tasks} doneCount={runner.done} />
          <p className="mt-3 text-xs text-ink/55">Tap a file to rename or move it. Double-tap a folder to open it. Online, names must match exactly: Style.CSS and style.css are different files.</p>
          {finished ? <Toast text={success ?? 'All done! Well done.'} tone="good" /> : runner.msg && <Toast text={runner.msg.text} tone={runner.msg.tone} />}
        </div>
      </div>
    </PracticeFrame>
  );
}

// ---------------------------------------------------------------- GitHub Pages (pretend)
export function GithubPagesPanel({ start, tasks, onAllDone, onFact }: { start?: { username?: string; local_files?: string[] }; tasks: MobileTask[]; onAllDone?: () => void; onFact?: (f: string) => void }) {
  const user = start?.username ?? 'practice-learner';
  const local = start?.local_files ?? ['index.html', 'style.css', 'script.js', 'images/logo.png'];
  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [uploaded, setUploaded] = useState<string[]>([]);
  const runner = useTaskRunner(tasks, facts, { files_uploaded: uploaded.length }, onAllDone);
  const fact = (...f: string[]) => {
    setFacts((x) => new Set([...x, ...f]));
    f.forEach((x) => onFact?.(x));
  };
  const [screen, go] = useState<'home' | 'new' | 'repo' | 'upload' | 'settings' | 'site'>('home');
  const setScreen = (next: typeof screen) => {
    runner.clear();
    go(next);
  };
  // The name the steps ask for (practice-learner.github.io), so a different name is caught with the reason.
  const wantRepo = tasks.find((t) => t.check.startsWith('repo_created:'))?.check.slice('repo_created:'.length);
  const [repo, setRepo] = useState<{ name: string; public: boolean } | null>(null);
  const [repoName, setRepoName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [branch, setBranch] = useState('None');
  const [folder, setFolder] = useState('/ (root)');
  const [live, setLive] = useState(false);
  const siteUrl = repo ? (repo.name === `${user}.github.io` ? `https://${user}.github.io` : `https://${user}.github.io/${repo.name}`) : '';
  const field = 'w-full rounded-md border border-[#d0d7de] px-3 py-1.5 text-sm outline-none focus:border-[#0969da]';
  const green = 'rounded-md bg-[#1f883d] px-4 py-1.5 text-sm font-semibold text-white';
  let body: React.ReactNode;
  if (screen === 'home')
    body = (
      <div className="p-4">
        <p className="text-sm text-[#59636e]">Signed in as {user}</p>
        <button type="button" onClick={() => setScreen('new')} className={`mt-3 ${green}`}>
          + New repository
        </button>
        {repo && (
          <button type="button" onClick={() => setScreen('repo')} className="ml-2 rounded-md border border-[#d0d7de] px-3 py-1.5 text-sm">
            📘 {repo.name}
          </button>
        )}
      </div>
    );
  if (screen === 'new')
    body = (
      <div className="space-y-3 p-4">
        <p className="text-lg font-semibold">Create a new repository</p>
        <label className="block text-sm font-semibold">
          Repository name
          <input value={repoName} onChange={(e) => setRepoName(e.target.value)} className={`${field} mt-1 font-mono`} placeholder={`${user}.github.io`} />
        </label>
        <div className="flex gap-4 text-sm">
          {[true, false].map((p) => (
            <label key={String(p)} className="flex items-center gap-1.5">
              <input type="radio" checked={isPublic === p} onChange={() => setIsPublic(p)} /> {p ? 'Public' : 'Private'}
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const n = repoName.trim();
            if (!n) return runner.say('Type a repository name.', 'bad');
            if (wantRepo && n.toLowerCase() !== wantRepo.toLowerCase())
              return runner.say(`In this practice your username is ${user}, so name it ${wantRepo}. On real GitHub, use your own username: yourusername.github.io.`, 'bad');
            setRepo({ name: n, public: isPublic });
            if (isPublic) fact(`repo_created:${n}`);
            else runner.say('A free GitHub Pages site needs a Public repository.', 'bad');
            setScreen('repo');
          }}
          className={green}
        >
          Create repository
        </button>
      </div>
    );
  if (screen === 'repo' && repo)
    body = (
      <div className="p-4">
        <div className="flex items-center gap-2">
          <p className="flex-1 font-mono text-lg">
            {user} / <b>{repo.name}</b> <span className="rounded-full border px-2 text-xs">{repo.public ? 'Public' : 'Private'}</span>
          </p>
          <button type="button" onClick={() => setScreen('settings')} className="rounded-md border border-[#d0d7de] px-3 py-1 text-sm">
            ⚙ Settings
          </button>
        </div>
        {uploaded.length ? (
          <ul className="mt-3 divide-y rounded-md border border-[#d0d7de] font-mono text-sm">
            {uploaded.map((f) => (
              <li key={f} className="px-3 py-1.5">
                📄 {f}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 rounded-md border border-[#d0d7de] bg-[#f6f8fa] p-4 text-sm">
            <p className="font-semibold">Quick setup — if you&apos;ve done this kind of thing before</p>
            <p className="mt-2 text-[#59636e]">
              Get started by creating a new file or{' '}
              <button
                type="button"
                onClick={() => {
                  setPicked([]);
                  setScreen('upload');
                }}
                className="text-[#0969da] underline"
              >
                uploading an existing file
              </button>
              .
            </p>
          </div>
        )}
        {uploaded.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPicked([]);
              setScreen('upload');
            }}
            className="mt-3 rounded-md border border-[#d0d7de] px-3 py-1.5 text-sm font-semibold"
          >
            ⬆ Add file → Upload files
          </button>
        )}
      </div>
    );
  if (screen === 'upload')
    body = (
      <div className="space-y-3 p-4">
        <p className="font-semibold">Drag files here, or choose your files</p>
        <div className="rounded-md border-2 border-dashed border-[#d0d7de] p-3">
          {local.map((f) => (
            <label key={f} className="flex items-center gap-2 py-0.5 font-mono text-sm">
              <input type="checkbox" checked={picked.includes(f)} onChange={() => setPicked((p) => (p.includes(f) ? p.filter((x) => x !== f) : [...p, f]))} /> {f}
            </label>
          ))}
          <button type="button" onClick={() => setPicked(local)} className="mt-1 text-xs font-semibold text-[#0969da]">
            Choose all (including the images folder)
          </button>
        </div>
        <label className="block text-sm font-semibold">
          Commit changes
          <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Add my website files" className={`${field} mt-1`} />
        </label>
        <button
          type="button"
          onClick={() => {
            if (!picked.length) return runner.say('Choose the files to upload.', 'bad');
            if (!message.trim()) return runner.say('Write a short commit message: what did you change?', 'bad');
            const all = [...new Set([...uploaded, ...picked])];
            setUploaded(all);
            fact('commit_made');
            setScreen('repo');
          }}
          className={green}
        >
          Commit changes
        </button>
      </div>
    );
  if (screen === 'settings')
    body = (
      <div className="space-y-3 p-4">
        <p className="text-lg font-semibold">Settings → Pages</p>
        <p className="text-sm">Source: Deploy from a branch</p>
        <div className="flex gap-2 text-sm">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Branch" className="rounded-md border border-[#d0d7de] px-2 py-1">
            <option>None</option>
            <option>main</option>
          </select>
          <select value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Folder" className="rounded-md border border-[#d0d7de] px-2 py-1">
            <option>/ (root)</option>
            <option>/docs</option>
          </select>
          <button
            type="button"
            onClick={() => {
              if (branch !== 'main' || folder !== '/ (root)') return runner.say('Choose the main branch and the / (root) folder.', 'bad');
              if (!uploaded.includes('index.html')) return runner.say('Upload index.html first: it is the home page.', 'bad');
              setLive(true);
              fact('pages_enabled');
            }}
            className="rounded-md border border-[#d0d7de] px-3 py-1 font-semibold"
          >
            Save
          </button>
        </div>
        {live && (
          <div className="rounded-md bg-[#dafbe1] p-3 text-sm">
            Your site is live at{' '}
            <button type="button" onClick={() => (fact('site_visited', 'site_url_submitted'), setScreen('site'))} className="font-semibold text-[#0969da] underline">
              {siteUrl}
            </button>
          </div>
        )}
      </div>
    );
  if (screen === 'site')
    body = (
      <div>
        <div className="flex items-center gap-2 border-b bg-[#f6f8fa] px-3 py-1.5 font-mono text-xs">🔒 {siteUrl}</div>
        <div className="p-6">
          <p className="font-serif text-2xl font-semibold">Your website is online!</p>
          <p className="mt-2 text-sm text-ink/70">Anyone can open {siteUrl} on a phone or computer. Share it on WhatsApp.</p>
        </div>
      </div>
    );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
      <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white text-[#1f2328]">
        <div className="flex items-center gap-2 bg-[#24292f] px-3 py-2 text-sm text-white">
          <button type="button" onClick={() => setScreen('home')} className="font-bold">
            🐙 GitHub
          </button>
          <span className="text-white/50">(practice)</span>
        </div>
        <p className="border-b border-[#d0d7de] bg-[#fff8c5] px-3 py-2 text-xs leading-snug text-[#4d2d00]">
          <b>Practice GitHub:</b> nothing is uploaded or published here. The files are pretend copies of your project, so you can practise the clicks. Your username here is <b>{user}</b>. To publish for real, follow the steps on github.com with your own account.
        </p>
        {body}
      </div>
      <div>
        <TaskList tasks={tasks} doneCount={runner.done} />
        {runner.finished ? <Toast text="All done! Well done." tone="good" /> : runner.msg && <Toast text={runner.msg.text} tone={runner.msg.tone} />}
      </div>
    </div>
  );
}
export function GithubPagesSim({ instructions, start, tasks = [], success }: { instructions?: string; start?: { username?: string; local_files?: string[] }; tasks?: MobileTask[]; success?: string }) {
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title="Publish with GitHub Pages" instructions={instructions} done={finished}>
      <GithubPagesPanel start={start} tasks={tasks} onAllDone={() => setFinished(true)} />
      {finished && success && <Toast text={success} tone="good" />}
    </PracticeFrame>
  );
}

// ---------------------------------------------------------------- project
const STARTER = {
  'index.html':
    '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My business</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n\n  <script src="script.js"></script>\n</body>\n</html>\n',
  'style.css': '* { box-sizing: border-box; }\nbody { font-family: Arial, sans-serif; margin: 0; padding: 16px; color: #17140F; background: #FFF6E5; }\nimg { max-width: 100%; }\n',
  'script.js': '// Your JavaScript feature\n\n',
};
export function WebProject({ instructions, steps = [], success, nodeId, assets }: { instructions?: string; steps?: (MobileTask & { uses?: string })[]; success?: string; nodeId?: string; assets?: { name: string; url: string | null }[] }) {
  const editorSteps = steps.filter((s) => s.uses === 'code-editor');
  const publish = steps.find((s) => s.uses === 'browser-sim');
  const [editorDone, setEditorDone] = useState(0);
  const [published, setPublished] = useState(false);
  const [url, setUrl] = useState('');
  const [sim, setSim] = useState(false);
  // Steps (and, once published, the link and the files) go to the learner's project assignment.
  const save = (extra: { url?: string; simulator?: boolean } = {}) => {
    if (!nodeId || nodeId === 'preview') return;
    let files: Record<string, string> | undefined;
    if (extra.url || extra.simulator) {
      try {
        files = JSON.parse(localStorage.getItem(`jua-code:${nodeId}:${Object.keys(STARTER).join(',')}`) ?? 'null') ?? undefined;
      } catch {
        files = undefined;
      }
    }
    const done = editorDone + (extra.url || extra.simulator || published ? 1 : 0);
    fetch('/api/practice-result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId, sim: 'project', data: { done, total: steps.length }, needsLink: true, ...extra, files }) }).catch(() => {});
  };
  useEffect(() => {
    if (editorDone > 0) save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorDone]);
  const finished = editorDone >= editorSteps.length && published;
  return (
    <PracticeFrame title="Your website project" instructions={instructions} done={finished}>
      <CodeEditorPanel mode="html-css-js" start={{ files: STARTER, assets: assets ?? [], preview_widths: [360, 1024] }} tasks={editorSteps} nodeId={nodeId} onProgress={setEditorDone} />
      {/* Always in view, so learners know where the link goes before it opens. */}
      {publish && editorDone < editorSteps.length && (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-border bg-card p-4">
          <p className="font-semibold text-ink">Last step: publish your site and submit the link here</p>
          <p className="mt-1 text-sm text-ink/65">
            This opens when the {editorSteps.length} steps in the editor are done. You have done {editorDone} of {editorSteps.length}: the gold bar at the top of the editor shows the next one.
          </p>
        </div>
      )}
      {publish && editorDone >= editorSteps.length && (
        <div className="mt-6 rounded-2xl border-2 border-gold/60 bg-gold/10 p-4">
          <p className="font-semibold text-ink">{publish.text}</p>
          {!published && (
            <details className="mt-2 rounded-xl bg-white p-3 text-sm text-ink/80" open>
              <summary className="cursor-pointer font-semibold text-ink">How to publish, step by step (free)</summary>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                <li>
                  In the editor above, press <b>.zip</b>. Open your <b>Downloads</b> folder, right-click the .zip and choose <b>Extract All</b>.
                </li>
                <li>
                  Sign in at <b>github.com</b> (or <b>Sign up</b> for a free account).
                </li>
                <li>
                  Click <b>+</b> → <b>New repository</b>. Name it exactly <b>your-username.github.io</b>. Your username is the name at the top left of GitHub, for example <b>aline-uwase</b> gives <b>aline-uwase.github.io</b>. Copy it exactly: no extra dots, no spaces, small letters. Choose <b>Public</b>, then <b>Create repository</b>.
                </li>
                <li>
                  Your new repository is empty. In the <b>Quick setup</b> box, click the link <b>uploading an existing file</b>. Drag in <b>index.html</b>, <b>style.css</b>, <b>script.js</b> (and any images) from the extracted folder, not the .zip. Click <b>Commit changes</b>.
                  <span className="block text-ink/60">Later, to change your site, open the repository and use <b>Add file</b> → <b>Upload files</b>, with the same file names.</span>
                </li>
                <li>
                  Open <b>Settings</b> → <b>Pages</b>. Choose <b>Deploy from a branch</b>, branch <b>main</b>, folder <b>/ (root)</b>, then <b>Save</b>.
                </li>
                <li>
                  Wait 1–2 minutes and open <b>https://your-username.github.io</b>. When your site shows, copy that address and paste it in the box below.
                </li>
              </ol>
              <p className="mt-2">
                This link is yours to share: send it on WhatsApp and add it to your CV.{' '}
                <a href="/learn/web-publish-with-github-pages" target="_blank" rel="noreferrer" className="font-semibold text-tan underline">
                  See the lesson on publishing
                </a>
              </p>
            </details>
          )}
          {!published && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (/^https?:\/\/[\w-]+\.github\.io(\/[\w./-]*)?$/i.test(url.trim())) {
                    setPublished(true);
                    save({ url: url.trim().replace(/^http:/i, 'https:') });
                  }
                  else alert('Paste the link to your site: it ends with .github.io');
                }}
                className="mt-2 flex gap-2"
              >
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://your-name.github.io" className="min-w-0 flex-1 rounded-xl border-2 border-border px-3 py-2 outline-none focus:border-gold" />
                <button type="submit" className="rounded-xl bg-ink px-4 font-semibold text-white">
                  Submit
                </button>
              </form>
              <button type="button" onClick={() => setSim((s) => !s)} className="mt-2 text-sm font-semibold text-tan underline">
                No account or data? Publish in the simulator instead
              </button>
              {sim && (
                <div className="mt-3">
                  <GithubPagesPanel
                    start={{ username: 'practice-learner' }}
                    tasks={[
                      { id: 'repo', text: 'Create a public repository named practice-learner.github.io.', check: 'repo_created:practice-learner.github.io' },
                      { id: 'up', text: 'Upload your files and commit.', check: 'commit_made' },
                      { id: 'pages', text: 'Turn on Pages: main, / (root).', check: 'pages_enabled' },
                      { id: 'visit', text: 'Visit your site.', check: 'site_visited' },
                    ]}
                    onAllDone={() => {
                      setPublished(true);
                      save({ simulator: true });
                    }}
                  />
                </div>
              )}
            </>
          )}
          {published && <p className="mt-2 font-semibold text-emerald-700">✓ Published! Your project is submitted: you can see it under Assignments &amp; feedback in your dashboard.</p>}
        </div>
      )}
      {finished && <Toast text={success ?? 'Project complete!'} tone="good" />}
    </PracticeFrame>
  );
}
