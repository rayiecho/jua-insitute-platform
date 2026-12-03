'use client';

import { useState } from 'react';
import { btn, btnGhost } from './styles';

type Page = { jpeg: Uint8Array; w: number; h: number; mmW: number; mmH: number };

/** A small PDF with one picture filling each page, so the paper is exactly the size of the document. */
function pdf(pages: Page[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const at: number[] = [];
  let size = 0;
  const put = (x: string | Uint8Array) => {
    const b = typeof x === 'string' ? enc.encode(x) : x;
    parts.push(b);
    size += b.length;
  };
  const obj = (n: number, body: () => void) => {
    at[n] = size;
    put(`${n} 0 obj\n`);
    body();
    put('\nendobj\n');
  };
  const pt = (mm: number) => ((mm * 72) / 25.4).toFixed(2);
  put('%PDF-1.4\n');
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
  pages.forEach((p, i) => {
    const n = 3 + i * 3;
    obj(n, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(p.mmW)} ${pt(p.mmH)}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`));
    const draw = `q ${pt(p.mmW)} 0 0 ${pt(p.mmH)} 0 0 cm /I Do Q`;
    obj(n + 1, () => put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
    obj(n + 2, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
      put(p.jpeg);
      put('\nendstream');
    });
  });
  const xref = size;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${at.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

async function jpegOf(src: HTMLCanvasElement) {
  // JPEG has no transparency: anything see-through becomes white, not black.
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/jpeg', 0.93));
  return new Uint8Array(await blob.arrayBuffer());
}
function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/**
 * Downloads the document itself (everything marked data-sheet), with no print window and no blank
 * paper: cards at card size (picture or PDF), pages as A4.
 */
export function DownloadButtons({ name, card = false, landscape = false, className }: { name: string; card?: boolean; landscape?: boolean; className?: string }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function go(kind: 'pdf' | 'png') {
    setBusy(kind);
    setError('');
    try {
      const { toCanvas } = await import('html-to-image');
      await document.fonts.ready;
      const sheets = [...document.querySelectorAll<HTMLElement>('[data-sheet]')];
      const shots: HTMLCanvasElement[] = [];
      for (const el of sheets) shots.push(await toCanvas(el, { pixelRatio: card ? 4 : 2.2, style: { boxShadow: 'none', margin: '0', ...(card || landscape ? { borderRadius: '0' } : {}) } }));
      if (kind === 'png') {
        // Front and back in one picture.
        const gap = card ? 48 : 0;
        const out = document.createElement('canvas');
        out.width = Math.max(...shots.map((s) => s.width));
        out.height = shots.reduce((h, s) => h + s.height, 0) + gap * (shots.length - 1);
        const g = out.getContext('2d')!;
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, out.width, out.height);
        let y = 0;
        for (const s of shots) {
          g.drawImage(s, 0, y);
          y += s.height + gap;
        }
        save(await new Promise<Blob>((ok, no) => out.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/png')), `${name}.png`);
      } else {
        const pages: Page[] = [];
        for (const s of shots) {
          if (card) {
            pages.push({ jpeg: await jpegOf(s), w: s.width, h: s.height, mmW: 85.6, mmH: 54 });
            continue;
          }
          if (landscape) {
            pages.push({ jpeg: await jpegOf(s), w: s.width, h: s.height, mmW: 297, mmH: Math.round((297 * s.height * 100) / s.width) / 100 });
            continue;
          }
          // A4 pages: a long document is cut into as many as it needs.
          const full = Math.round((s.width * 297) / 210);
          // A little too long: made slightly smaller so that it stays one page.
          if (s.height <= full * 1.12) {
            const c = document.createElement('canvas');
            c.width = s.width;
            c.height = full;
            const g = c.getContext('2d')!;
            g.fillStyle = '#ffffff';
            g.fillRect(0, 0, c.width, c.height);
            const k = Math.min(1, full / s.height);
            g.drawImage(s, (s.width - s.width * k) / 2, 0, s.width * k, s.height * k);
            pages.push({ jpeg: await jpegOf(c), w: c.width, h: c.height, mmW: 210, mmH: 297 });
            continue;
          }
          for (let y = 0; y < s.height - 24; y += full) {
            const c = document.createElement('canvas');
            c.width = s.width;
            c.height = full;
            const g = c.getContext('2d')!;
            g.fillStyle = '#ffffff';
            g.fillRect(0, 0, c.width, c.height);
            g.drawImage(s, 0, -y);
            pages.push({ jpeg: await jpegOf(c), w: c.width, h: c.height, mmW: 210, mmH: 297 });
          }
        }
        save(pdf(pages), `${name}.pdf`);
      }
    } catch {
      setError('The download did not work on this browser. Please use Print instead.');
    } finally {
      setBusy('');
    }
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => go(card ? 'png' : 'pdf')} disabled={Boolean(busy)} className={className ?? btn}>
        {busy ? 'Preparing…' : card ? 'Download picture' : 'Download PDF'}
      </button>
      {card && (
        <button type="button" onClick={() => go('pdf')} disabled={Boolean(busy)} className={btnGhost}>
          Download PDF
        </button>
      )}
      {error && <span className="text-xs font-semibold text-red-700">{error}</span>}
    </span>
  );
}
