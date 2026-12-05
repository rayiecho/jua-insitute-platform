/**
 * Paystack (the same Kenyan merchant account as AfriVid Studio). Payments are started on the
 * server (amounts are always worked out here, never taken from the browser) and checked on the
 * server with Paystack's verify call. Jua does not use Paystack's webhook: the account has one
 * webhook address and AfriVid uses it.
 *
 * Needs the Cloudflare secret PAYSTACK_SECRET_KEY. KES payments offer M-Pesa, bank and card;
 * USD offers card only.
 */
const BASE = 'https://api.paystack.co';
const secret = () => process.env.PAYSTACK_SECRET_KEY ?? '';
export const paystackReady = () => /^sk_(live|test)_/.test(secret());

type Init = { email: string; amountMinor: number; currency: 'KES' | 'USD'; reference: string; callbackUrl: string; metadata?: Record<string, unknown> };

/** Start a payment; returns the Paystack page to send the payer to. */
export async function startPayment(p: Init): Promise<{ url: string } | { error: string }> {
  if (!paystackReady()) return { error: 'Online payment is not switched on yet.' };
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: p.email, amount: p.amountMinor, currency: p.currency, reference: p.reference, callback_url: p.callbackUrl, metadata: { ...p.metadata, site: 'juainstitute.tech' } }),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null);
  const d = res ? ((await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: { authorization_url?: string } }) : {};
  if (!res?.ok || !d.status || !d.data?.authorization_url) return { error: d.message ?? 'Paystack could not start this payment. Please try again.' };
  return { url: d.data.authorization_url };
}

export type Verified = { paid: boolean; amountMinor: number; currency: string; channel: string | null; status: string };

/** Ask Paystack whether a payment went through. */
export async function verifyPayment(reference: string): Promise<Verified | null> {
  if (!paystackReady()) return null;
  const res = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret()}` }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!res) return null;
  const d = (await res.json().catch(() => ({}))) as { status?: boolean; data?: { status?: string; amount?: number; currency?: string; channel?: string } };
  if (!d.status || !d.data) return { paid: false, amountMinor: 0, currency: '', channel: null, status: res.status === 404 ? 'not_found' : 'unknown' };
  return { paid: d.data.status === 'success', amountMinor: Number(d.data.amount ?? 0), currency: String(d.data.currency ?? ''), channel: d.data.channel ?? null, status: String(d.data.status ?? '') };
}
