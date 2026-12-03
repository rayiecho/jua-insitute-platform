import { ActionButton, ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { createAdminClient } from '@/lib/supabase/admin';
import { receiptNo, studentNo } from '@/lib/portal/core';

/** On a learner's admin page: student number, fee payments (receipts), and resetting their work. */
export async function LearnerRecords({ userId, name, courses }: { userId: string; name: string; courses: { courseId: string; courseTitle: string }[] }) {
  const admin = createAdminClient();
  const [{ data: payments, error }, { data: profile }, { data: left }] = await Promise.all([
    admin.from('payments').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    admin.from('learner_profiles').select('student_no, created_at').eq('user_id', userId).maybeSingle(),
    admin.from('withdrawals').select('created_at, course:courses(title)').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);
  const box = 'rounded-3xl border border-border bg-white p-5';
  return (
    <>
      <section className={box}>
        <h2 className="font-serif text-lg font-semibold text-ink">Fees</h2>
        <p className="text-sm text-ink/60">{profile ? `Student number ${studentNo(profile)}` : 'Student number: given when they first open their documents.'}</p>
        {error ? (
          <p className="mt-2 text-sm text-red-700">Run 0022_student_portal.sql in Supabase first.</p>
        ) : (
          <>
            <ul className="mt-3 space-y-2 text-sm">
              {(payments ?? []).map((p) => (
                <li key={p.id} className={`rounded-xl bg-card px-3 py-2 ${p.voided ? 'line-through opacity-50' : ''}`}>
                  <b>{receiptNo(p.receipt_no)}</b> · {p.currency} {Number(p.amount).toLocaleString('en-GB')} · {p.method} · {p.paid_on}
                  {!p.voided && (
                    <span className="ml-2">
                      <ActionButton url="/api/admin/portal" action="void_payment" extra={{ id: p.id }} label="Cancel receipt" ask="Cancel this receipt? It will no longer be valid." className="text-xs font-semibold text-red-700" />
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-tan">Record a payment</summary>
              <div className="mt-3">
                <ActionForm url="/api/admin/portal" action="payment" extra={{ user_id: userId }} submit="Save and give receipt" className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Amount">
                      <input name="amount" type="number" min="1" step="0.01" required className={field} />
                    </Field>
                    <Field label="Currency">
                      <select name="currency" className={field}>
                        {['KES', 'RWF', 'USD'].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Paid by">
                      <select name="method" className={field}>
                        {['M-Pesa', 'MoMo', 'Cash', 'Bank', 'Sponsor'].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Date">
                      <input name="paid_on" type="date" className={field} />
                    </Field>
                  </div>
                  <Field label="Course">
                    <select name="course_id" className={field}>
                      <option value="">No course</option>
                      {courses.map((c) => (
                        <option key={c.courseId} value={c.courseId}>
                          {c.courseTitle}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="For">
                    <input name="description" defaultValue="Course fee" maxLength={160} className={field} />
                  </Field>
                  <Field label="Reference (e.g. M-Pesa code)">
                    <input name="reference" maxLength={80} className={field} />
                  </Field>
                </ActionForm>
              </div>
            </details>
          </>
        )}
      </section>
      <section className={`${box} border-red-200`}>
        <h2 className="font-serif text-lg font-semibold text-ink">Reset progress</h2>
        <p className="mt-1 text-sm text-ink/60">Deletes lessons done, quiz scores, practice and assignments, so the learner starts again. Certificates from that work stop being valid. This cannot be undone. The account, profile and payments stay.</p>
        <div className="mt-4 flex flex-col items-start gap-2">
          {courses.map((c) => (
            <ActionButton key={c.courseId} url="/api/admin/portal" action="reset" extra={{ user_id: userId, course_id: c.courseId }} label={`Reset ${c.courseTitle}`} ask={`Reset ${name}'s work in ${c.courseTitle}? This cannot be undone.`} typeToConfirm="RESET" />
          ))}
          <ActionButton url="/api/admin/portal" action="reset" extra={{ user_id: userId }} label="Reset everything" ask={`Reset ALL of ${name}'s work in every course? This cannot be undone.`} typeToConfirm="RESET" className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white" />
        </div>
        {left?.length ? (
          <p className="mt-4 text-xs text-ink/55">
            Withdrew from: {left.map((w) => (Array.isArray(w.course) ? w.course[0] : (w.course as unknown as { title: string } | null))?.title).join(', ')}
          </p>
        ) : null}
      </section>
    </>
  );
}
