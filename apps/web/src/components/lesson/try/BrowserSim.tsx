'use client';

import { useEffect, useState } from 'react';
import { PracticeFrame, TaskList, Toast } from './shared';

type Task = { id: string; text: string; check: string };
type Page = { address: string; title: string; text: string; links?: string[] };
type Result = { title: string; address: string; text: string; label?: string; safe: boolean; reason: string };
type Search = { query_match: string[]; results: Result[] };
type Tab = { history: string[]; query?: string };
type FormField = { name: string; label: string; required?: boolean; kind?: 'file' | 'text' };
type PracticeForm = { fields: FormField[] };

/** A form field: a label around its input; a file field is a group (a label around a button would rename the button). */
function Field({ file, children }: { file?: boolean; children: React.ReactNode }) {
  const cls = 'block text-sm font-semibold text-ink';
  return file ? (
    <div role="group" className={cls}>
      {children}
    </div>
  ) : (
    <label className={cls}>{children}</label>
  );
}

/** A field is properly filled: a real-looking date, a phone number, an email, or some text. */
function fieldOk(f: FormField, v: string) {
  const t = v.trim();
  if (!t) return false;
  if (/dob|birth/i.test(f.name + f.label)) return /^\d{4}-\d{2}-\d{2}$/.test(t);
  if (/phone/i.test(f.name + f.label)) return t.replace(/\D/g, '').length >= 9;
  if (/email/i.test(f.name + f.label)) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);
  return t.split(/\s+/).length >= (/name/i.test(f.name) ? 2 : 1);
}

const norm = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');

/**
 * A pretend web browser: tabs, Back, an address bar, a search page with results to judge.
 * Pages and search results come from the lesson file, so nothing real is opened.
 */
export function BrowserSim({ instructions, start, tasks = [], pages = [], searches = [], practice_form }: { instructions?: string; start?: { home_page?: string }; tasks?: Task[]; pages?: Page[]; searches?: Search[]; practice_form?: PracticeForm }) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [picker, setPicker] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [refTyped, setRefTyped] = useState('');
  const [site, setSite] = useState<Result | null>(null);
  const fields = practice_form?.fields ?? [];
  const requiredOk = fields.filter((f) => f.required && f.kind !== 'file').every((f) => fieldOk(f, form[f.name] ?? ''));
  const fileOk = fields.filter((f) => f.kind === 'file').every((f) => !!form[f.name]);
  const searchHome = start?.home_page === 'search';
  const [open, setOpen] = useState(searchHome);
  const [tabs, setTabs] = useState<Tab[]>([{ history: [searchHome ? 'search' : 'blank'] }]);
  const [ti, setTi] = useState(0);
  const [address, setAddress] = useState('');
  const [query, setQuery] = useState('');
  const [safeClicked, setSafeClicked] = useState(0);
  const [verdict, setVerdict] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const tab = tabs[ti];
  const current = tab.history.at(-1)!;
  const page = pages.find((p) => norm(p.address) === current);
  const lastQuery = tabs.map((t) => t.query ?? '').join(' ').toLowerCase();

  const check = (c: string, k: number) => {
    if (c === 'browser_open') return open;
    // Steps are checked in order, so "go back to the first page" only counts after the step before it.
    if (c.startsWith('page_loaded:')) return current === norm(c.slice(12));
    if (c.startsWith('search_contains_all:')) return c.slice(20).split(',').every((w) => lastQuery.includes(w.trim().toLowerCase()));
    if (c === 'clicked_safe_result') return safeClicked >= tasks.slice(0, k + 1).filter((t) => t.check === 'clicked_safe_result').length;
    if (c.startsWith('tabs_open>=')) return tabs.length >= Number(c.slice(11));
    if (c === 'form_required_complete') return requiredOk;
    if (c === 'file_uploaded') return fileOk;
    if (c === 'reference_saved') return !!reference && refTyped.trim().toUpperCase() === reference;
    return false;
  };
  useEffect(() => {
    let n = done;
    while (n < tasks.length && check(tasks[n].check, n)) n++;
    if (n !== done) {
      setDone(n);
      setMsg(n >= tasks.length ? 'All steps done! You used the browser like a pro.' : 'Well done! Next step.');
    }
  });

  const go = (to: string) => {
    setVerdict(null);
    setTabs((ts) => ts.map((t, i) => (i === ti ? { ...t, history: [...t.history, to] } : t)));
  };
  function submitAddress() {
    const a = norm(address);
    if (!a) return;
    if (pages.some((p) => norm(p.address) === a)) go(a);
    else {
      setMsg(`This practice browser only knows: ${pages.map((p) => p.address).join(', ') || 'the search page'}. Check your spelling.`);
    }
  }
  function search(q: string) {
    if (!q.trim()) return;
    setTabs((ts) => ts.map((t, i) => (i === ti ? { ...t, query: q, history: [...t.history, 'results'] } : t)));
    setVerdict(null);
  }
  const results = (() => {
    const q = (tab.query ?? '').toLowerCase();
    return searches.find((s) => s.query_match.every((w) => q.includes(w.toLowerCase())))?.results ?? null;
  })();
  function choose(r: Result) {
    if (r.safe) {
      setSafeClicked((n) => n + 1);
      setVerdict({ text: `Good choice. ${r.reason}`, tone: 'good' });
      // The official service opens its (practice) form.
      if (practice_form) {
        setSite(r);
        go('form');
      }
    } else setVerdict({ text: `Careful! ${r.reason}`, tone: 'bad' });
  }

  return (
    <PracticeFrame title="Practise with a browser" instructions={instructions} done={done >= tasks.length && tasks.length > 0}>
      <TaskList tasks={tasks} doneCount={done} />
      <div className={`relative mt-4 ${current === 'form' ? 'h-[640px]' : 'h-[440px]'} overflow-hidden rounded-2xl bg-gradient-to-br from-[#2b4a6b] to-[#1b2f45]`}>
        {!open && (
          <button type="button" onDoubleClick={() => setOpen(true)} onClick={() => setMsg('Double-click the icon to open the browser.')} className="absolute left-4 top-4 flex w-24 flex-col items-center gap-1 rounded-lg p-2 text-center text-xs text-white hover:bg-white/10">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl" aria-hidden>🌐</span>
            Browser
          </button>
        )}
        {open && (
          <div className="absolute inset-2 flex flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-end gap-1 bg-[#efe6d6] px-2 pt-2">
              {tabs.map((t, i) => (
                <button key={i} type="button" onClick={() => setTi(i)} className={`max-w-[10rem] truncate rounded-t-lg px-3 py-1.5 text-xs ${i === ti ? 'bg-white font-semibold text-ink' : 'text-ink/60 hover:bg-white/60'}`}>
                  {t.history.at(-1) === 'results' ? t.query : pages.find((p) => norm(p.address) === t.history.at(-1))?.title ?? 'New tab'}
                </button>
              ))}
              <button type="button" aria-label="New tab" onClick={() => { setTabs((ts) => [...ts, { history: ['search'] }]); setTi(tabs.length); setQuery(''); }} className="mb-1 rounded px-2 text-lg text-ink/60 hover:bg-white/60">
                +
              </button>
            </div>
            <div className="flex items-center gap-2 border-b border-border px-2 py-2">
              <button type="button" aria-label="Back" disabled={tab.history.length < 2} onClick={() => setTabs((ts) => ts.map((t, i) => (i === ti ? { ...t, history: t.history.slice(0, -1) } : t)))} className="rounded-full px-2 text-xl text-ink disabled:text-ink/25">
                ←
              </button>
              <form className="flex-1" onSubmit={(e) => { e.preventDefault(); submitAddress(); }}>
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Type a web address and press Enter" className="w-full rounded-full border border-border bg-[#f6f1e8] px-4 py-1.5 text-sm outline-none focus:border-gold" aria-label="Address bar" />
              </form>
            </div>
            <div className="flex-1 overflow-auto p-5">
              {(current === 'search' || current === 'blank') && (
                <form className="mx-auto mt-6 max-w-md text-center" onSubmit={(e) => { e.preventDefault(); search(query); }}>
                  <p className="font-serif text-2xl font-semibold text-ink">Search</p>
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type a few keywords…" className="mt-4 w-full rounded-full border-2 border-border px-5 py-2.5 outline-none focus:border-gold" aria-label="Search box" />
                  <button type="submit" className="mt-3 rounded-full bg-gold px-6 py-2 text-sm font-semibold text-ink">Search</button>
                </form>
              )}
              {current === 'results' && (
                <div>
                  <p className="text-sm text-ink/55">Results for “{tab.query}”</p>
                  {results ? (
                    <div className="mt-3 space-y-3">
                      {results.map((r) => (
                        <button key={r.address} type="button" onClick={() => choose(r)} className={`block w-full rounded-xl p-3 text-left hover:bg-card ${r.label ? 'bg-red-50/60' : ''}`}>
                          <span className="text-xs text-ink/55">
                            {r.label && <b className="mr-2 rounded bg-red-100 px-1.5 py-0.5 text-red-800">{r.label}</b>}
                            {r.address}
                          </span>
                          <span className="block font-semibold text-[#1d4f91] underline-offset-2 hover:underline">{r.title}</span>
                          <span className="block text-sm text-ink/70">{r.text}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-ink/70">No results in this practice. Try the keywords from the step, for example: {searches[0]?.query_match.join(' ')}.</p>
                  )}
                  <Toast text={verdict?.text ?? null} tone={verdict?.tone} />
                </div>
              )}
              {current === 'form' && site && (
                <div>
                  <p className="text-xs text-ink/55">🔒 {site.address}</p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-ink">{site.title.split(':')[0]}: practice application</h3>
                  <p className="mt-1 text-sm text-amber">This is a practice form. Nothing is really sent.</p>
                  {!reference ? (
                    <form
                      className="mt-4 space-y-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const missing = fields.find((f) => f.required && (f.kind === 'file' ? !form[f.name] : !fieldOk(f, form[f.name] ?? '')));
                        if (missing) return setMsg(`Check “${missing.label}”: it is required${missing.kind === 'file' ? '' : ' and must be filled in correctly'}.`);
                        setReference(`APP-${Math.floor(100000 + Math.random() * 900000)}`);
                        setMsg('Submitted! Copy your reference number into the box.');
                      }}
                    >
                      {fields.map((f) => (
                        <Field key={f.name} file={f.kind === 'file'}>
                          {f.label}
                          {f.required && <span className="text-red-700"> *</span>}
                          {f.kind === 'file' ? (
                            <span className="mt-1 flex flex-wrap items-center gap-3 font-normal">
                              <button type="button" onClick={() => setPicker(f.name)} className="rounded-lg border border-border bg-[#f6f1e8] px-3 py-1.5 text-sm">
                                Choose file
                              </button>
                              <span className="text-ink/65">{form[f.name] ?? 'No file chosen'}</span>
                            </span>
                          ) : (
                            <input
                              type={/dob|birth/i.test(f.name + f.label) ? 'date' : /email/i.test(f.name) ? 'email' : /phone/i.test(f.name) ? 'tel' : 'text'}
                              value={form[f.name] ?? ''}
                              onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                              className={`mt-1 block w-full rounded-lg border-2 px-3 py-1.5 font-normal outline-none focus:border-gold ${form[f.name] && !fieldOk(f, form[f.name]) ? 'border-red-300' : 'border-border'}`}
                            />
                          )}
                        </Field>
                      ))}
                      <button type="submit" className="rounded-full bg-[#1d4f91] px-6 py-2 text-sm font-semibold text-white">
                        Submit
                      </button>
                    </form>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <p className="rounded-xl bg-emerald-50 p-4 text-emerald-900">
                        Application received. Your reference number is <b className="select-all font-mono text-lg">{reference}</b>. Keep it safe: you need it to follow up.
                      </p>
                      <label className="block text-sm font-semibold text-ink">
                        Type or paste your reference number here
                        <input value={refTyped} onChange={(e) => setRefTyped(e.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border-2 border-border px-3 py-1.5 font-mono font-normal uppercase outline-none focus:border-gold" />
                      </label>
                    </div>
                  )}
                  {picker && (
                    <div className="mt-4 rounded-xl border-2 border-ink/70 bg-white p-3 shadow-lg">
                      <p className="text-sm font-semibold text-ink">Open: Pictures</p>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
                        {['ID_photo.jpg', 'Holiday_beach.jpg', 'Football_team.jpg'].map((fn) => (
                          <button
                            key={fn}
                            type="button"
                            onClick={() => {
                              if (fn !== 'ID_photo.jpg') return setMsg('That is not your ID photo. Choose ID_photo.jpg.');
                              setForm({ ...form, [picker]: fn });
                              setPicker(null);
                            }}
                            className="rounded-lg p-2 hover:bg-card"
                          >
                            <span className="block text-3xl" aria-hidden>
                              🖼️
                            </span>
                            {fn}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {page && (
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-ink">{page.title}</h3>
                  <p className="mt-2 text-ink/75">{page.text}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {(page.links ?? []).map((l) => {
                      const target = pages.find((p) => p.title.toLowerCase().includes(l.toLowerCase().replace(/^our /, '')) || norm(p.address).endsWith(l.toLowerCase().split(' ').at(-1)!));
                      return (
                        <button key={l} type="button" onClick={() => (target ? go(norm(target.address)) : setMsg(`The “${l}” page is not part of this practice.`))} className="font-semibold text-[#1d4f91] underline underline-offset-2">
                          {l}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <Toast text={msg} tone={done >= tasks.length ? 'good' : 'info'} />
    </PracticeFrame>
  );
}
