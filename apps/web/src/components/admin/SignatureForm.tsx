'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { field } from '@/components/portal/styles';

/** Turn a photo of a signature on white paper into a trimmed PNG with a clear background. */
async function cleanSignature(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      // Paper (bright) becomes clear; ink stays, darker ink more solid.
      const a = Math.max(0, Math.min(255, Math.round(((235 - lum) * 255) / 150)));
      px[i + 3] = a;
      if (a > 40) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
  if (x1 <= x0 || y1 <= y0) throw new Error('No signature was found in that picture. Use dark ink on white paper.');
  ctx.putImageData(data, 0, 0);
  const pad = 8;
  const out = document.createElement('canvas');
  const cw = Math.min(w, x1 - x0 + pad * 2);
  const ch = Math.min(h, y1 - y0 + pad * 2);
  const k = Math.min(1, 900 / cw);
  out.width = Math.round(cw * k);
  out.height = Math.round(ch * k);
  out.getContext('2d')!.drawImage(c, Math.max(0, x0 - pad), Math.max(0, y0 - pad), cw, ch, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
}

export function SignatureForm({ current }: { current: { name: string; title: string; signature: string } | null }) {
  const router = useRouter();
  const [name, setName] = useState(current?.name ?? '');
  const [title, setTitle] = useState(current?.title ?? 'Head of Academic Affairs');
  const [signature, setSignature] = useState(current?.signature ?? '');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (body: Record<string, unknown>) => {
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    setMsg({ t: res?.ok ? d.message : (d.error ?? 'It could not be saved. Check your internet.'), ok: !!res?.ok });
    setBusy(false);
    if (res?.ok) router.refresh();
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        send({ action: 'signatory', name, title, signature });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          Name, as on certificates
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} className={`${field} mt-1`} placeholder="For example: Dr. Grace Achieng" />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={`${field} mt-1`} />
        </label>
      </div>
      <div>
        <p className="text-sm font-semibold text-ink">Signature</p>
        <p className="text-xs text-ink/55">A clear photo or scan of the signature in dark ink on white paper. The paper is removed by itself.</p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <div className="flex h-28 w-64 items-center justify-center rounded-xl border border-dashed border-border bg-[#fbf7f0]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {signature ? <img src={signature} alt="Signature preview" className="max-h-24 max-w-60" /> : <span className="text-xs text-ink/45">No signature yet</span>}
          </div>
          <label className="cursor-pointer rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
            Choose a picture
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setSignature(await cleanSignature(f));
                  setMsg(null);
                } catch (err) {
                  setMsg({ t: (err as Error).message, ok: false });
                }
              }}
            />
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !name || !signature} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
          {busy ? 'Saving…' : 'Save'}
        </button>
        {current && (
          <button type="button" disabled={busy} onClick={() => confirm('Remove this signature from certificates?') && send({ action: 'signatory_clear' })} className="rounded-xl px-3 py-2.5 text-sm text-ink/60 hover:text-red-700">
            Remove
          </button>
        )}
        {msg && <span className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.t}</span>}
      </div>
    </form>
  );
}
