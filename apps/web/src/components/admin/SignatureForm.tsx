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

const DOCS = { admission: 'Admission letter', receipt: 'Fee receipts', transcript: 'Transcript', certificate: 'Certificates', award: 'Financial aid award letters' } as const;
type Kind = keyof typeof DOCS;
const TITLES = ['Registrar', 'Head of Academic Affairs', 'Head of Administration', 'Finance Officer', 'Director of Studies'];
const DEFAULT_SIGNS: Record<string, Kind[]> = { Registrar: ['admission', 'receipt', 'award'], 'Head of Academic Affairs': ['transcript', 'certificate'], 'Finance Officer': ['receipt'] };
type Person = { id: string; name: string; title: string; signature: string; signs: Kind[] };

/** One person who signs documents: add them, or change or remove them. */
export function SignatureForm({ current }: { current?: Person }) {
  const router = useRouter();
  const [name, setName] = useState(current?.name ?? '');
  const [title, setTitle] = useState(current?.title ?? 'Registrar');
  const [signature, setSignature] = useState(current?.signature ?? '');
  const [signs, setSigns] = useState<Kind[]>(current?.signs ?? DEFAULT_SIGNS.Registrar);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const fid = current?.id ?? 'new';

  const send = async (body: Record<string, unknown>) => {
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/admin/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    setMsg({ t: res?.ok ? d.message : (d.error ?? 'It could not be saved. Check your internet.'), ok: !!res?.ok });
    setBusy(false);
    if (res?.ok) {
      if (!current) {
        setName('');
        setSignature('');
      }
      router.refresh();
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        send({ action: 'signatory_save', id: current?.id, name, title, signature, signs });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          Name, as on documents
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} className={`${field} mt-1`} placeholder="For example: Dr. Grace Achieng" />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Role or title
          <input
            value={title}
            list={`titles-${fid}`}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!current && DEFAULT_SIGNS[e.target.value]) setSigns(DEFAULT_SIGNS[e.target.value]);
            }}
            maxLength={80}
            className={`${field} mt-1`}
            placeholder="Choose or type a role"
          />
          <datalist id={`titles-${fid}`}>
            {TITLES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold text-ink">Signs these documents</legend>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(DOCS) as Kind[]).map((k) => (
            <label key={k} className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={signs.includes(k)} onChange={() => setSigns((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} className="h-4 w-4 accent-[#E8A93C]" />
              {DOCS[k]}
            </label>
          ))}
        </div>
      </fieldset>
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
          {busy ? 'Saving…' : current ? 'Save changes' : 'Add this person'}
        </button>
        {current && (
          <button type="button" disabled={busy} onClick={() => confirm(`Remove ${current.name} from all documents?`) && send({ action: 'signatory_remove', id: current.id })} className="rounded-xl px-3 py-2.5 text-sm text-ink/60 hover:text-red-700">
            Remove
          </button>
        )}
        {msg && <span className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.t}</span>}
      </div>
    </form>
  );
}
