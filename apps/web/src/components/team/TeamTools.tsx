'use client';

import { useState } from 'react';
import qrcode from 'qrcode-generator';
import { downloadUrl } from '@/lib/fileLinks';

const ghost = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-gold disabled:opacity-50';

/** Copy a link or a message, with a short "Copied" for feedback. */
export function CopyButton({ text, label = 'Copy', className = ghost }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Older phones: select the text in a temporary box and copy it.
          const t = document.createElement('textarea');
          t.value = text;
          document.body.appendChild(t);
          t.select();
          document.execCommand('copy');
          t.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? '✓ Copied' : label}
    </button>
  );
}

/** Share to WhatsApp (opens the app on a phone, WhatsApp Web on a computer). */
export function WhatsAppShare({ text }: { text: string }) {
  return (
    <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white">
      Share on WhatsApp
    </a>
  );
}

/** Draw a QR code on a canvas: dark squares on white, with a quiet border. */
function drawQr(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  const q = qrcode(0, 'M');
  q.addData(value);
  q.make();
  const n = q.getModuleCount();
  const cell = size / (n + 4);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#17140F';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + 2) * cell), Math.floor(y + (r + 2) * cell), Math.ceil(cell), Math.ceil(cell));
}

function save(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob(
    (blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
    name.endsWith('.jpg') ? 'image/jpeg' : 'image/png',
    0.92,
  );
}

/** Save the QR code as a picture (for printing on flyers, or sending on WhatsApp), with the link written under it. */
export function SaveQr({ value, caption, file }: { value: string; caption: string; file: string }) {
  return (
    <button
      type="button"
      className={ghost}
      onClick={() => {
        const c = document.createElement('canvas');
        c.width = 1000;
        c.height = 1160;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        drawQr(ctx, value, 40, 40, 920);
        ctx.fillStyle = '#17140F';
        ctx.textAlign = 'center';
        ctx.font = '600 44px system-ui, sans-serif';
        ctx.fillText(caption, 500, 1030, 920);
        ctx.font = '32px system-ui, sans-serif';
        ctx.fillStyle = '#6b6357';
        ctx.fillText(value.replace(/^https:\/\//, ''), 500, 1090, 920);
        save(c, file);
      }}
    >
      ⬇ Save the QR code
    </button>
  );
}

/**
 * Save a poster with the lead's own QR code and link printed on it (bottom corner, on a white card),
 * so applicants who scan it are counted for that lead. Drawn in the browser; nothing is uploaded.
 */
export function PosterWithQr({ src, link, file }: { src: string; link: string; file: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        className="inline-flex items-center justify-center rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink hover:bg-amber hover:text-white disabled:opacity-50"
        onClick={async () => {
          setBusy(true);
          setErr('');
          try {
            // Through Jua's own address, so the browser lets the page draw on it.
            const res = await fetch(downloadUrl(src, 'poster.jpg'));
            if (!res.ok) throw new Error();
            const img = await createImageBitmap(await res.blob());
            const c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const ctx = c.getContext('2d')!;
            ctx.drawImage(img, 0, 0);
            const short = Math.min(img.width, img.height);
            const qr = Math.round(short * 0.24);
            const pad = Math.round(qr * 0.08);
            const label = Math.round(qr * 0.2);
            const w = qr + pad * 2;
            const h = qr + pad * 2 + label;
            const x = img.width - w - Math.round(short * 0.035);
            const y = img.height - h - Math.round(short * 0.035);
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, Math.round(pad * 1.2));
            ctx.fill();
            drawQr(ctx, link, x + pad, y + pad, qr);
            ctx.fillStyle = '#17140F';
            ctx.textAlign = 'center';
            ctx.font = `700 ${Math.round(label * 0.5)}px system-ui, sans-serif`;
            ctx.fillText('Scan to apply', x + w / 2, y + pad + qr + label * 0.55, w - pad * 2);
            save(c, file);
          } catch {
            setErr('Could not make it. Check your internet and try again.');
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Making…' : '⬇ Poster with my QR code'}
      </button>
      {err && <span className="text-xs font-semibold text-red-700">{err}</span>}
    </span>
  );
}
