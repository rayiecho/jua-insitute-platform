import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { longDate, portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
const STATUS: Record<string, [string, string]> = { open: ['Received', 'bg-gold/20 text-ink'], in_progress: ['Being looked at', 'bg-blue-50 text-blue-800'], resolved: ['Resolved', 'bg-emerald-50 text-emerald-800'] };

/** Complaints and help. Staff answer here. */
export default async function SupportPage() {
  const { admin, learner } = await portalLearner('/dashboard/support');
  const { data } = await admin.from('complaints').select('*').eq('user_id', learner.id).order('created_at', { ascending: false });
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Support</h1>
      <p className="mt-1 text-ink/60">Send a complaint, report a problem or make a suggestion. Only you and Jua staff can see it.</p>
      <section className="mt-8 rounded-3xl border border-border bg-white p-6">
        <ActionForm url="/api/portal" action="complaint" submit="Send">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="What is it about?">
              <select name="category" required className={field} defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                {['Complaint', 'A lesson or video', 'A facilitator or class', 'Certificates and documents', 'Fees and receipts', 'My account', 'Safety or behaviour', 'A suggestion'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="In a few words">
              <input name="subject" required maxLength={140} className={field} />
            </Field>
          </div>
          <Field label="Tell us what happened">
            <textarea name="body" required rows={5} maxLength={3000} className={field} />
          </Field>
        </ActionForm>
      </section>
      <div className="mt-8 space-y-4">
        {(data ?? []).map((c) => (
          <article key={c.id} className="rounded-3xl border border-border bg-white p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="min-w-0 flex-1 font-serif text-lg font-semibold text-ink">{c.subject}</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[c.status]?.[1]}`}>{STATUS[c.status]?.[0]}</span>
            </div>
            <p className="text-xs text-ink/50">
              {c.category} · {longDate(c.created_at)}
            </p>
            <p className="mt-3 whitespace-pre-line text-ink/80">{c.body}</p>
            {c.response && (
              <div className="mt-4 rounded-2xl bg-card p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-tan">Answer from Jua</p>
                <p className="mt-1 whitespace-pre-line text-ink/85">{c.response}</p>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
