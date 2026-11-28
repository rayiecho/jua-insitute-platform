'use client';

import { useState } from 'react';
import { HELP_OPTIONS } from '@/content/site';
import { Icon } from './blocks';

type Kind = 'get_involved' | 'hub_request' | 'contact';

const input =
  'w-full rounded-xl border border-border bg-white px-4 py-3 text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-gold focus:ring-2 focus:ring-gold/25';
const label = 'mb-1.5 block text-sm font-semibold text-ink/80';

/** One form component for the three public forms, each with the fields the brief asks for. */
export function InquiryForm({ kind, defaultTopic = '' }: { kind: Kind; defaultTopic?: string }) {
  const [f, setF] = useState<Record<string, string>>({ topic: defaultTopic, country: kind === 'hub_request' ? 'Kenya' : '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, kind }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong.');
      setState('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setState('idle');
    }
  }

  if (state === 'sent') {
    return (
      <div className="rounded-3xl border border-gold/50 bg-gold/10 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink">
          <Icon name="check" className="h-7 w-7" />
        </div>
        <h3 className="mt-4 font-serif text-2xl font-semibold text-ink">Thank you, {f.name?.split(' ')[0]}.</h3>
        <p className="mt-2 text-ink/70">We have your message and will get back to you soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
      {/* Hidden from people; bots fill it. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" value={f.website ?? ''} onChange={set('website')} aria-hidden />

      {kind === 'get_involved' && (
        <div>
          <label className={label} htmlFor="topic">How do you want to help?</label>
          <select id="topic" className={input} value={f.topic} onChange={set('topic')} required>
            <option value="" disabled>Choose one</option>
            {HELP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="name">Your name</label>
          <input id="name" className={input} value={f.name ?? ''} onChange={set('name')} required autoComplete="name" />
        </div>
        {kind === 'get_involved' ? (
          <div>
            <label className={label} htmlFor="organisation">Organisation <span className="font-normal text-ink/45">(optional)</span></label>
            <input id="organisation" className={input} value={f.organisation ?? ''} onChange={set('organisation')} autoComplete="organization" />
          </div>
        ) : (
          <div>
            <label className={label} htmlFor="phone">Phone</label>
            <input id="phone" className={input} inputMode="tel" value={f.phone ?? ''} onChange={set('phone')} autoComplete="tel" placeholder="07…" />
          </div>
        )}
      </div>

      {kind === 'hub_request' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="village">Village</label>
            <input id="village" className={input} value={f.village ?? ''} onChange={set('village')} required />
          </div>
          <div>
            <label className={label} htmlFor="county">County</label>
            <input id="county" className={input} value={f.county ?? ''} onChange={set('county')} placeholder="e.g. Kisumu" />
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="email">Email {kind === 'hub_request' && <span className="font-normal text-ink/45">(optional)</span>}</label>
          <input id="email" type="email" className={input} value={f.email ?? ''} onChange={set('email')} autoComplete="email" />
        </div>
        {kind === 'get_involved' ? (
          <div>
            <label className={label} htmlFor="phone">Phone</label>
            <input id="phone" className={input} inputMode="tel" value={f.phone ?? ''} onChange={set('phone')} autoComplete="tel" />
          </div>
        ) : kind === 'contact' ? (
          <div className="hidden sm:block" />
        ) : (
          <div>
            <label className={label} htmlFor="country">Country</label>
            <input id="country" className={input} value={f.country ?? ''} onChange={set('country')} />
          </div>
        )}
      </div>

      {kind === 'get_involved' && (
        <div>
          <label className={label} htmlFor="country">Country</label>
          <input id="country" className={input} value={f.country ?? ''} onChange={set('country')} autoComplete="country-name" />
        </div>
      )}

      <div>
        <label className={label} htmlFor="message">
          {kind === 'hub_request' ? 'Why does your village need a Jua hub?' : 'Message'}
        </label>
        <textarea id="message" rows={5} className={input} value={f.message ?? ''} onChange={set('message')} required={kind !== 'get_involved'} />
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={state === 'sending'}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white disabled:opacity-60 sm:w-auto"
      >
        {state === 'sending' ? 'Sending…' : kind === 'hub_request' ? 'Tell us about your village' : 'Send'}
        <Icon name="arrow" className="h-4 w-4" />
      </button>
      <p className="text-xs text-ink/50">We only use your details to reply to you.</p>
    </form>
  );
}
