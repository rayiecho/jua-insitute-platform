'use client';

import { useEffect, useState } from 'react';
import { uid } from './state';
import { AppBar, Menu, Modal, ensureItem, ghost, primary, renameItem, type AppProps } from './ui';

const THEMES: Record<string, { bg: string; fg: string; accent: string; name: string }> = {
  '': { bg: '#ffffff', fg: '#17140F', accent: '#5f6368', name: 'Simple light' },
  sunrise: { bg: '#fbf6ec', fg: '#17140F', accent: '#C97A2B', name: 'Sunrise' },
  night: { bg: '#17140F', fg: '#ffffff', accent: '#E8A93C', name: 'Night' },
  forest: { bg: '#e6f4ea', fg: '#0d3b1e', accent: '#188038', name: 'Forest' },
};

/** Google Slides look-alike. */
export function SlidesApp({ ws, update, say }: AppProps) {
  const sl = ws.slides;
  const [cur, setCur] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [dialog, setDialog] = useState<null | 'image' | 'theme'>(null);
  const [show, setShow] = useState<null | { at: number; seen: number[] }>(null);
  const theme = THEMES[sl.theme] ?? THEMES[''];
  const slide = sl.list[Math.min(cur, sl.list.length - 1)];

  const endShow = () => {
    const all = show && new Set(show.seen).size >= sl.list.length;
    if (all) update((w) => void (w.slides.showDone = true));
    say(all ? 'Slideshow finished. Well presented!' : 'You left before the last slide. Use the arrow key to show every slide.', all ? 'good' : 'info');
    setShow(null);
  };

  useEffect(() => {
    if (!show) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') setShow((s) => s && { at: Math.min(sl.list.length - 1, s.at + 1), seen: [...new Set([...s.seen, Math.min(sl.list.length - 1, s.at + 1)])] });
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') setShow((s) => s && { ...s, at: Math.max(0, s.at - 1) });
      if (e.key === 'Escape') endShow();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });


  if (!sl.title && !sl.list.length) {
    return (
      <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 bg-[#f8f9fa] p-6 text-center">
        <p className="text-ink/70">Start a new presentation.</p>
        <button
          type="button"
          onClick={() => update((w) => {
            Object.assign(w.slides, { title: 'Untitled presentation', list: [{ id: uid('s'), title: '', body: '', notes: '' }] });
            ensureItem(w, 'Untitled presentation', 'slides');
          })}
          className="flex h-32 w-48 flex-col items-center justify-center gap-2 rounded-lg border-2 border-[#dadce0] bg-white text-sm font-semibold text-ink hover:border-[#f4b400]"
        >
          <span className="text-4xl text-[#f4b400]">＋</span>
          Blank presentation
        </button>
      </div>
    );
  }

  const setSlide = (i: number, patch: Partial<(typeof sl.list)[number]>) => update((w) => Object.assign(w.slides.list[i], patch));
  const reorder = (from: number, to: number) => {
    if (from === to) return;
    update((w) => {
      const [m] = w.slides.list.splice(from, 1);
      w.slides.list.splice(to, 0, m);
    });
    setCur(to);
    say('Slide moved.', 'good');
  };

  return (
    <div className="relative bg-[#f8f9fa]">
      <AppBar app="slides" title={sl.title} placeholder="Untitled presentation" onTitle={(t) => update((w) => (renameItem(w, w.slides.title, t, 'slides'), void (w.slides.title = t)))}>
        <Menu
          label="▶ Slideshow ▾"
          items={[
            { label: 'Presenter view', onClick: () => (update((w) => void (w.slides.presenter = true)), setShow({ at: 0, seen: [0] })) },
            { label: 'Start from beginning', onClick: () => setShow({ at: 0, seen: [0] }) },
          ]}
        />
      </AppBar>
      <div className="flex flex-wrap items-center gap-1 border-b border-[#e3ddd0] bg-white px-2 py-1">
        <button type="button" className={ghost} onClick={() => (update((w) => void w.slides.list.splice(cur + 1, 0, { id: uid('s'), title: '', body: '', notes: '' })), setCur(cur + 1))}>
          ＋ New slide
        </button>
        <Menu label="Layout" items={[{ label: 'Title slide', onClick: () => say('Title slide: a big title only.', 'info') }, { label: 'Title and body', onClick: () => say('Title and body: a title with points under it.', 'good') }]} />
        <Menu label="Insert" items={[{ label: 'Image', onClick: () => setDialog('image') }]} />
        <button type="button" className={ghost} onClick={() => setDialog('theme')}>
          🎨 Theme
        </button>
        <button type="button" className={ghost} disabled={cur === 0} onClick={() => reorder(cur, cur - 1)} aria-label="Move slide up">
          ↑
        </button>
        <button type="button" className={ghost} disabled={cur >= sl.list.length - 1} onClick={() => reorder(cur, cur + 1)} aria-label="Move slide down">
          ↓
        </button>
        <button type="button" className={`${ghost} text-red-700`} disabled={sl.list.length < 2} onClick={() => (update((w) => void w.slides.list.splice(cur, 1)), setCur(Math.max(0, cur - 1)))}>
          Delete slide
        </button>
      </div>
      <div className="flex min-h-[22rem]">
        <ol className="w-36 shrink-0 space-y-2 overflow-y-auto border-r border-[#e3ddd0] bg-white p-2">
          {sl.list.map((s, i) => (
            <li
              key={s.id}
              draggable
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => (drag !== null ? reorder(drag, i) : null, setDrag(null))}
              className="flex items-start gap-1"
            >
              <span className="w-4 pt-1 text-xs text-ink/50">{i + 1}</span>
              <button type="button" onClick={() => setCur(i)} className={`aspect-video w-full overflow-hidden rounded border-2 p-1 text-left text-[0.55rem] leading-tight ${i === cur ? 'border-[#f4b400]' : 'border-[#e3ddd0]'}`} style={{ background: theme.bg, color: theme.fg }}>
                <b className="block truncate">{s.title || 'Click to add title'}</b>
                {s.image && <span className="block">🖼</span>}
              </button>
            </li>
          ))}
        </ol>
        {slide && (
          <div className="min-w-0 flex-1 p-4">
            <div className="mx-auto aspect-video w-full max-w-xl rounded shadow ring-1 ring-black/10" style={{ background: theme.bg, color: theme.fg }}>
              <div className="flex h-full flex-col p-6">
                <input value={slide.title} onChange={(e) => setSlide(cur, { title: e.target.value })} placeholder="Click to add title" aria-label="Slide title" className="w-full border border-dashed border-transparent bg-transparent text-2xl font-semibold outline-none placeholder:opacity-50 hover:border-current" style={{ color: theme.fg }} />
                <div className="mt-2 h-1 w-16 rounded" style={{ background: theme.accent }} />
                <div className="mt-3 flex min-h-0 flex-1 gap-3">
                  {cur > 0 && (
                    <textarea value={slide.body} onChange={(e) => setSlide(cur, { body: e.target.value })} placeholder={'Click to add text\n(one point per line)'} aria-label="Slide points" className="min-h-0 flex-1 resize-none border border-dashed border-transparent bg-transparent text-sm leading-relaxed outline-none placeholder:opacity-50 hover:border-current" style={{ color: theme.fg }} />
                  )}
                  {slide.image && <div className="flex w-2/5 items-center justify-center rounded bg-gradient-to-br from-[#f6e7c8] to-[#e8a93c]/50 text-xs text-ink/70">🖼 {slide.image}</div>}
                </div>
              </div>
            </div>
            <label className="mx-auto mt-3 block max-w-xl text-xs font-semibold text-ink/60">
              Speaker notes (only you see these when presenting)
              <textarea value={slide.notes} onChange={(e) => setSlide(cur, { notes: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-[#d4cbb8] bg-white p-2 text-sm font-normal text-ink outline-none focus:border-[#f4b400]" placeholder="Click to add speaker notes" />
            </label>
          </div>
        )}
      </div>

      {dialog === 'image' && (
        <Modal title="Insert image" onClose={() => setDialog(null)}>
          {(sl.imagesAvailable.length ? sl.imagesAvailable : ['clean-up-day.jpg', 'football-team.jpg', 'tree-planting.jpg']).map((img) => (
            <button key={img} type="button" className="mb-1 block w-full rounded-lg px-3 py-2 text-left hover:bg-[#f1f3f4]" onClick={() => (setSlide(cur, { image: img }), setDialog(null), say(`${img} added to slide ${cur + 1}.`, 'good'))}>
              🖼 {img}
            </button>
          ))}
        </Modal>
      )}
      {dialog === 'theme' && (
        <Modal title="Themes" onClose={() => setDialog(null)}>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(THEMES).filter(([k]) => k).map(([k, t]) => (
              <button key={k} type="button" onClick={() => (update((w) => void (w.slides.theme = k)), setDialog(null), say(`Theme ${t.name} applied to every slide.`, 'good'))} className="aspect-video rounded-lg border-2 border-[#e3ddd0] p-2 text-left text-sm font-semibold hover:border-[#f4b400]" style={{ background: t.bg, color: t.fg }}>
                {t.name}
                <span className="mt-1 block h-1 w-10 rounded" style={{ background: t.accent }} />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {show && (
        <div className="absolute inset-0 z-50 flex flex-col bg-ink/95 p-4 text-white">
          <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[2fr_1fr]">
            <div className="flex aspect-video items-center justify-center rounded p-8 text-center" style={{ background: theme.bg, color: theme.fg }}>
              <div>
                <p className="text-3xl font-semibold">{sl.list[show.at]?.title || 'Untitled slide'}</p>
                <ul className="mt-4 space-y-1 text-left text-lg">
                  {sl.list[show.at]?.body.split('\n').filter(Boolean).map((b) => <li key={b}>• {b}</li>)}
                </ul>
              </div>
            </div>
            {ws.slides.presenter && (
              <div className="rounded bg-white/10 p-3 text-sm">
                <p className="text-xs font-bold uppercase tracking-wide text-[#E8A93C]">Presenter view · notes</p>
                <p className="mt-2 whitespace-pre-wrap">{sl.list[show.at]?.notes || '(no notes on this slide)'}</p>
                <p className="mt-4 text-xs text-white/60">Next: {sl.list[show.at + 1]?.title ?? 'end of the presentation'}</p>
              </div>
            )}
          </div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <button type="button" className={`${ghost} bg-white/10 text-white`} onClick={() => setShow((s) => s && { ...s, at: Math.max(0, s.at - 1) })}>
              ← Back
            </button>
            <span className="text-sm">
              Slide {show.at + 1} of {sl.list.length}
            </span>
            <button type="button" className={`${ghost} bg-white/10 text-white`} onClick={() => setShow((s) => s && { at: Math.min(sl.list.length - 1, s.at + 1), seen: [...new Set([...s.seen, Math.min(sl.list.length - 1, s.at + 1)])] })}>
              Next →
            </button>
            <button type="button" className={primary} onClick={endShow}>
              End show (Esc)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
