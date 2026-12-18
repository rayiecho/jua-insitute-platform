import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { fundingLabel, isFlagged, statusOf, when, WAITING } from '@/components/admin/programme/labels';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { orderCourses } from '@/content/courses';
import { AGREEMENTS, ATTEND, COHORT, HOURS, REFERRAL_ACK, SKILLS, ageOn, occupationLabel, tierOf } from '@/content/programme';
import { emailTemplates, kesOf, type ProgrammeApp } from '@/lib/programme';
import { EmailApplicant } from '@/components/admin/programme/EmailApplicant';
import { leadByCode } from '@/lib/team';

export const dynamic = 'force-dynamic';

const lbl = (list: readonly { v: string; l: string }[], v: string | null | undefined) => list.find((x) => x.v === v)?.l ?? v ?? '—';
const wa = (phone: string | null) => (phone ?? '').replace(/\D/g, '');

/** One row of answers: the question as the form asks it, and what they answered. */
function Row({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border py-3 first:border-t-0 sm:grid-cols-[220px_1fr] sm:gap-4">
      <dt className="text-sm text-ink/55">{q}</dt>
      <dd className="text-ink">{children ?? <span className="text-ink/40">—</span>}</dd>
    </div>
  );
}

function Section({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-white p-5 sm:p-6">
      <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-tan">{t}</h2>
      <dl>{children}</dl>
    </section>
  );
}

/** One application, laid out in the same order as the form at /apply, with the decision on the side. */
export default async function ProgrammeApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  await assertAdminPage('admissions');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const admin = createAdminClient();
  const { data } = await admin.from('programme_applications').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const a = data as ProgrammeApp;
  const to = a.email.toLowerCase().replace(/[",()]/g, '');
  const [{ data: live }, { data: payments }, lead, { data: mails }, p80, p50, second] = await Promise.all([
    admin.from('courses').select('slug, title').eq('status', 'live'),
    admin.from('programme_payments').select('id, amount, currency, amount_usd, method, reference, status, created_at').eq('application_id', a.id).order('created_at'),
    a.referral ? leadByCode(admin, a.referral) : Promise.resolve(null),
    admin.from('inbox_emails').select('id, direction, subject, body, attachments, created_at, sent_by').or(`to_address.eq.${to},from_address.eq.${to}`).order('created_at', { ascending: false }).limit(30),
    kesOf(admin, 10),
    kesOf(admin, 25),
    kesOf(admin, 25),
  ]);
  const templates = emailTemplates(a, { p80, p50, second });
  const startWith =
    a.status === 'offered' && a.award ? a.award : a.status === 'awaiting_payment' ? 'self_pay' : a.status === 'admitted' ? 'welcome' : a.status === 'conditional' ? 'conditional' : ['waitlisted', 'declined', 'disqualified'].includes(a.status) ? (a.status === 'waitlisted' ? 'waitlist' : a.status) : 'blank';
  const courses = orderCourses((live ?? []).filter((c) => c.slug)) as { slug: string; title: string }[];
  const title = (slug: string) => courses.find((c) => c.slug === slug)?.title ?? slug;
  const sign = async (p: string | null) => (p ? ((await admin.storage.from('scholarship-voice').createSignedUrl(p, 3600)).data?.signedUrl ?? null) : null);
  const [voiceUrl, guardianUrl] = await Promise.all([sign(a.voice_path), sign(a.guardian_path)]);
  const st = statusOf(a.status);
  const waiting = WAITING.includes(a.status);
  const sentAt = a.submitted_at ?? a.created_at;
  const days = Math.floor((new Date().getTime() - new Date(sentAt).getTime()) / 86_400_000);
  const age = a.dob ? ageOn(a.dob) : null;
  const interests = a.interests ?? [];
  const agreed = (a.agreements ?? {}) as Record<string, unknown>;

  return (
    <div className="w-full max-w-6xl">
      <Link href="/admin/programme" className="text-sm font-semibold text-tan hover:text-ink">
        ← All applications
      </Link>

      <header className="mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-semibold text-ink">{a.name || 'Name not given yet'}</h1>
          <p className="mt-1 text-ink/60">
            {a.status === 'draft' ? `Started ${when(a.created_at)}, not sent` : `Sent ${when(sentAt)}`} · {COHORT.name}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone={st.tone}>{st.l}</Badge>
            {a.award && <Badge tone="dark">{tierOf(a.award)?.name}</Badge>}
            {a.status !== 'draft' && <Badge tone="neutral">{fundingLabel(a)}</Badge>}
            {waiting && days >= 3 && <Badge tone="amber">{days} days waiting</Badge>}
            {a.repeat_attempts > 0 && <Badge tone="red">Tried to apply again ×{a.repeat_attempts}</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <EmailApplicant id={a.id} email={a.email} templates={templates} startWith={startWith} />
          {wa(a.phone) && (
            <a href={`https://wa.me/${wa(a.phone)}`} target="_blank" rel="noreferrer" className="rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white">
              WhatsApp
            </a>
          )}
          {a.phone && (
            <a href={`tel:${a.phone}`} className="rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
              Call
            </a>
          )}
        </div>
      </header>

      {isFlagged(a) && (
        <ul className="mb-5 space-y-1.5">
          {(a.flags ?? []).map((f) => (
            <li key={f} className="rounded-2xl bg-gold/15 px-4 py-2 text-sm font-semibold text-[#8a4f12]">
              ⚑ {f}
            </li>
          ))}
          {a.repeat_attempts > 0 && <li className="rounded-2xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">⚑ Tried to send another application with this email {a.repeat_attempts} time{a.repeat_attempts > 1 ? 's' : ''}.</li>}
        </ul>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Section t="About you">
            <Row q="Email">{a.email}</Row>
            <Row q="Full name">{a.name}</Row>
            <Row q="WhatsApp number">{a.phone}</Row>
            <Row q="Date of birth">{a.dob ? `${a.dob}${age != null ? ` · ${age} on ${COHORT.startsLabel}` : ''}` : null}</Row>
            <Row q="Country">{a.country}</Row>
            <Row q="County or district">{a.district}</Row>
            <Row q="Village or town">{a.village}</Row>
            <Row q="Occupation">{a.occupation ? occupationLabel(a.occupation) : null}</Row>
          </Section>

          <Section t="Background">
            <Row q="Highest education level">{a.education}</Row>
            <Row q="Current computer skills">{a.computer_skills ? lbl(SKILLS, a.computer_skills) : null}</Row>
            <Row q="How they will attend">{a.attend ? lbl(ATTEND, a.attend) : null}</Row>
          </Section>

          <Section t="Programmes they would like to study">
            <Row q="Chosen on the form">{interests.length ? <ul className="list-inside list-disc">{interests.map((s) => <li key={s}>{title(s)}</li>)}</ul> : <span className="text-ink/50">None chosen</span>}</Row>
          </Section>

          <Section t="Scholarship or paying themselves">
            <Row q="Their choice">{a.funding === 'aid' ? 'Applying for a Jua Foundation Scholarship' : a.funding === 'self' ? (a.pay_plan === 'two' ? 'Paying themselves: 2 instalments of US$25' : 'Paying themselves: US$50 at once') : null}</Row>
            {a.funding === 'aid' && <Row q="Referral promise">{agreed.refer_ack ? `✓ ${REFERRAL_ACK}` : 'Not ticked'}</Row>}
          </Section>

          <Section t="Commitment">
            <Row q="Hours a week they can give">{a.hours ? lbl(HOURS, a.hours) : null}</Row>
            <Row q="Can attend one live class every week and do the weekly work">{a.weekly_ok == null ? null : a.weekly_ok ? 'Yes' : 'No'}</Row>
          </Section>

          <Section t="Essay">
            {a.essay ? <p className="whitespace-pre-line py-2 leading-relaxed text-ink">{a.essay}</p> : null}
            {voiceUrl && (
              <div className="py-2">
                <p className="text-sm text-ink/55">Voice note ({a.voice_seconds ?? '?'} seconds)</p>
                <audio controls preload="none" src={voiceUrl} className="mt-1 w-full max-w-md" />
              </div>
            )}
            {!a.essay && !voiceUrl && <p className="py-2 text-ink/45">No essay or voice note.</p>}
          </Section>

          <Section t="Pledge and agreements">
            <Row q="Signed as">{a.pledge_name}</Row>
            <Row q="Agreements">
              <ul className="space-y-1 text-sm">
                {AGREEMENTS.map((x) => (
                  <li key={x.key} className={agreed[x.key] ? 'text-ink/80' : 'text-red-700'}>
                    {agreed[x.key] ? '✓' : '✗'} {x.l}
                  </li>
                ))}
              </ul>
            </Row>
          </Section>

          <Section t="One last thing">
            <Row q="How they heard about Jua">{a.heard}</Row>
            <Row q="Referral code">{a.referral ? `${a.referral}${lead ? ` · brought by ${lead.name}` : ''}` : null}</Row>
          </Section>

          <section className="rounded-3xl border border-border bg-white p-5 sm:p-6">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-tan">Emails with them</h2>
            {(mails ?? []).length ? (
              <ul className="space-y-3">
                {(mails ?? []).map((m) => {
                  const files = (Array.isArray(m.attachments) ? m.attachments : []) as { name: string; path?: string | null }[];
                  return (
                    <li key={m.id} className="rounded-2xl bg-card px-4 py-3">
                      <p className="text-sm">
                        <b className={m.direction === 'out' ? 'text-ink' : 'text-emerald-700'}>{m.direction === 'out' ? 'Sent' : 'Reply'}</b> · <span className="font-semibold text-ink">{m.subject}</span>
                        <span className="text-ink/50">
                          {' '}
                          · {when(m.created_at)}
                          {m.direction === 'out' && m.sent_by ? ` · ${m.sent_by}` : ''}
                        </span>
                      </p>
                      {m.body && (
                        <details className="mt-1 text-sm">
                          <summary className="cursor-pointer text-tan">Read</summary>
                          <p className="mt-2 whitespace-pre-line text-ink/80">{m.body}</p>
                        </details>
                      )}
                      {files.length > 0 && (
                        <p className="mt-1 flex flex-wrap gap-2 text-sm">
                          {files.map((f, i) =>
                            f.path ? (
                              <a key={i} href={`/api/admin/inbox/attachment?path=${encodeURIComponent(f.path)}`} target="_blank" className="text-tan underline">
                                📎 {f.name}
                              </a>
                            ) : (
                              <span key={i} className="text-ink/60">📎 {f.name}</span>
                            ),
                          )}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink/55">No emails yet, apart from the automatic ones (received, decisions). Use Email above to write to them.</p>
            )}
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          {a.status === 'draft' ? (
            <div className="rounded-3xl border border-border bg-white p-5">
              <p className="font-semibold text-ink">Not sent yet</p>
              <p className="mt-1 text-sm text-ink/65">Their answers are kept. The reminder tells them how to finish.</p>
              <div className="mt-3">
                <ActionButton url="/api/admin/programme" action="remind_unfinished" extra={{ id: a.id }} label="Email a reminder" ask={`Send ${a.email} the reminder to finish their application?`} />
              </div>
            </div>
          ) : (
            <>
              {a.status !== 'withdrawn' && (
                <div className="rounded-3xl border-2 border-gold/50 bg-white p-5">
                  <p className="font-semibold text-ink">Decision</p>
                  <ActionForm url="/api/admin/programme" action="decide" extra={{ id: a.id }} submit="Save" keep className="mt-3 space-y-3">
                    <select name="decision" defaultValue="note" aria-label="Decision" className={field}>
                      <option value="note">Keep as it is (note only)</option>
                      {a.status !== 'admitted' && (
                        <>
                          <option value="reviewing">Reviewing</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="full">Award: Full scholarship</option>
                          <option value="p80">Award: 80% scholarship</option>
                          <option value="p50">Award: 50% scholarship</option>
                        </>
                      )}
                      <option value="waitlisted">Waiting list</option>
                      <option value="declined">Declined</option>
                      <option value="disqualified">Disqualified</option>
                    </select>
                    <select name="reason" defaultValue="" aria-label="Reason (if disqualified)" className={field}>
                      <option value="">Reason (if disqualified)</option>
                      <option value="repeat">A repeated application</option>
                      <option value="unverified">Information that could not be verified</option>
                    </select>
                    <textarea name="note" aria-label="Staff note" rows={3} placeholder="Staff note (the applicant does not see it)" defaultValue={a.note ?? ''} className={field} />
                    <label className="flex items-start gap-2 text-sm text-ink/75">
                      <input type="checkbox" name="verify_call" defaultChecked={a.verify_call} className="mt-1 accent-amber" /> Verification call done (needed for a Full scholarship)
                    </label>
                    <label className="flex items-center gap-2 text-sm text-ink/75">
                      <input type="checkbox" name="email" defaultChecked className="accent-amber" /> Email the decision
                    </label>
                  </ActionForm>
                  {a.offer_expires_at && a.status === 'offered' && <p className="mt-3 text-sm text-ink/60">Offer open until {when(a.offer_expires_at)}.</p>}
                  <p className="mt-3 text-xs text-ink/50">{a.status === 'admitted' ? 'Admitted: their award stays. Waiting list, Declined or Disqualified changes their status; their account stays open until you remove it in Enrolments.' : 'Any decision can be changed later, including awarding someone who was declined or disqualified.'}</p>
                </div>
              )}

              {!['withdrawn', 'declined', 'disqualified'].includes(a.status) && (
                <div className="rounded-3xl border border-border bg-white p-5">
                  <p className="font-semibold text-ink">Programmes they will study</p>
                  <p className="mt-1 text-sm text-ink/60">{(a.programmes ?? []).length ? 'Assigned. Up to 2.' : 'Not assigned yet: needed before an award. Up to 2.'} ★ marks the ones they chose.</p>
                  <ActionForm url="/api/admin/programme" action="programmes" extra={{ id: a.id }} submit="Save programmes" keep className="mt-3 space-y-2 text-sm">
                    {courses.map((c) => (
                      <label key={c.slug} className="flex items-start gap-2 text-ink/85">
                        <input type="checkbox" name={`prog.${c.slug}`} defaultChecked={(a.programmes ?? []).includes(c.slug)} className="mt-0.5 accent-amber" />
                        <span>
                          {c.title} {interests.includes(c.slug) && <span className="font-semibold text-tan">★</span>}
                        </span>
                      </label>
                    ))}
                  </ActionForm>
                </div>
              )}
            </>
          )}

          {a.conditions?.length > 0 && (
            <div className="rounded-3xl border border-border bg-white p-5 text-sm">
              <p className="font-semibold text-ink">Admitted on condition</p>
              <p className="mt-1 text-ink/75">{a.conditions.map((c) => (c === 'guardian' ? 'Guardian consent (under 18)' : 'Confirm 5 hours a week')).join(' · ')}</p>
              <p className="mt-1">{a.conditions_met_at ? <b className="text-emerald-700">Met {when(a.conditions_met_at)}</b> : <b className="text-amber">Not met yet</b>}</p>
              {guardianUrl && (
                <a href={guardianUrl} target="_blank" className="mt-2 inline-block font-semibold text-tan underline">
                  Guardian consent ↗
                </a>
              )}
            </div>
          )}

          {(payments ?? []).length > 0 && (
            <div className="rounded-3xl border border-border bg-white p-5 text-sm">
              <p className="font-semibold text-ink">Payments</p>
              <ul className="mt-2 space-y-1.5 text-ink/75">
                {(payments ?? []).map((p) => (
                  <li key={p.id}>
                    {p.currency} {Number(p.amount).toLocaleString('en-GB')} · {p.method === 'momo' ? 'MTN MoMo' : p.method === 'card' ? 'Card' : 'M-Pesa'} <span className="font-mono">{p.reference}</span> · <b>{p.status}</b> · {when(p.created_at)}
                  </li>
                ))}
              </ul>
              {(payments ?? []).some((p) => p.status === 'pending') && <p className="mt-2 text-ink/55">Confirm pending payments on the applications list.</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
