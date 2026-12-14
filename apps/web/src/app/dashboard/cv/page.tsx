import Link from 'next/link';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { courseRecords, portalLearner, profileOf } from '@/lib/portal/core';
import { normaliseCv } from '@/lib/cv';

export const dynamic = 'force-dynamic';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR + 6 - 1970 }, (_, i) => THIS_YEAR + 5 - i);
const EXP_SLOTS = 6;
const EDU_SLOTS = 4;

/** Month (optional) and year: "2024-03", "2024" or nothing. */
function When({ name, value, present }: { name: string; value: string; present?: boolean }) {
  const [y, m] = value === 'present' ? ['', ''] : value.split('-');
  const sel = `${field} w-auto py-2`;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <select name={`${name}_m`} defaultValue={m ?? ''} aria-label="Month (optional)" className={sel}>
        <option value="">Month</option>
        {MONTHS.map((mo, i) => (
          <option key={mo} value={String(i + 1).padStart(2, '0')}>
            {mo}
          </option>
        ))}
      </select>
      <select name={`${name}_y`} defaultValue={y ?? ''} aria-label="Year" className={sel}>
        <option value="">Year</option>
        {YEARS.map((yr) => (
          <option key={yr} value={yr}>
            {yr}
          </option>
        ))}
      </select>
      {present && (
        <label className="flex items-center gap-1.5 text-sm text-ink/75">
          <input type="checkbox" name={`${name}_present`} defaultChecked={value === 'present'} className="accent-amber" /> Present
        </label>
      )}
    </span>
  );
}

export default async function CvPage() {
  const { admin, learner } = await portalLearner('/dashboard/cv');
  const [profile, courses] = await Promise.all([profileOf(admin, learner.id), courseRecords(admin, learner.id)]);
  const cv = normaliseCv(profile?.cv);
  const box = 'rounded-3xl border border-border bg-white p-6 space-y-4';
  const label = 'text-xs font-semibold uppercase tracking-wide text-ink/50';
  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-semibold text-ink">My CV</h1>
          <p className="mt-1 text-ink/60">Fill in what you can and save. Anything left empty is simply not shown. Your Jua courses are added for you. Write only what is true.</p>
        </div>
        <Link href="/document/cv/me" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
          See and download my CV
        </Link>
      </div>
      <div className="mt-8">
        <ActionForm url="/api/portal" action="cv" submit="Save my CV" keep className="space-y-6">
          <div className={box}>
            <Field label="Headline" hint="For example: Computer operator and web beginner">
              <input name="headline" maxLength={140} defaultValue={cv.headline} className={field} />
            </Field>
            <Field label="Profile" hint="Two or three sentences about you and the work you want.">
              <textarea name="summary" rows={4} maxLength={1200} defaultValue={cv.summary} className={field} />
            </Field>
          </div>

          <div className={box}>
            <h2 className="font-serif text-lg font-semibold text-ink">Contact</h2>
            <p className="text-sm text-ink/55">Shown under your name. Leave out anything you do not want on your CV.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email to show">
                <select name="contact_email" defaultValue={cv.contact.email} className={field}>
                  <option value="account">{learner.email}</option>
                  <option value="other">Another email (below)</option>
                </select>
              </Field>
              <Field label="Another email (optional)">
                <input name="contact_other_email" type="email" maxLength={200} defaultValue={cv.contact.other_email} className={field} />
              </Field>
              <Field label="Phone (optional)">
                <input name="contact_phone" maxLength={40} defaultValue={cv.contact.phone} className={field} placeholder="+254 712 345 678" />
              </Field>
              <Field label="Town and country (optional)">
                <input name="contact_town" maxLength={120} defaultValue={cv.contact.town} className={field} placeholder="Kisumu, Kenya" />
              </Field>
            </div>
            <Field label="LinkedIn or portfolio link (optional)">
              <input name="contact_link" type="url" maxLength={300} defaultValue={cv.contact.link} className={field} placeholder="https://" />
            </Field>
          </div>

          <div className={box}>
            <h2 className="font-serif text-lg font-semibold text-ink">Experience</h2>
            <p className="text-sm text-ink/55">Jobs, family business, volunteering or community work all count. Most recent first.</p>
            {Array.from({ length: EXP_SLOTS }, (_, i) => {
              const x = cv.experience[i];
              return (
                <details key={i} open={i === 0 || Boolean(x)} className="rounded-2xl bg-card p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-ink">{x ? [x.role, x.organisation].filter(Boolean).join(', ') || 'Experience (add a role)' : `Experience ${i + 1}`}</summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input name={`exp_${i}_role`} aria-label="Role" placeholder="Role, e.g. Shop assistant" maxLength={120} defaultValue={x?.role} className={field} />
                    <input name={`exp_${i}_organisation`} aria-label="Organisation" placeholder="Organisation, e.g. Mama Akinyi's shop" maxLength={140} defaultValue={x?.organisation} className={field} />
                    <input name={`exp_${i}_location`} aria-label="Location (optional)" placeholder="Location (optional)" maxLength={120} defaultValue={x?.location} className={field} />
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className={label}>Start (optional)</p>
                      <When name={`exp_${i}_start`} value={x?.start ?? ''} />
                    </div>
                    <div>
                      <p className={label}>End (optional)</p>
                      <When name={`exp_${i}_end`} value={x?.end ?? ''} present />
                    </div>
                  </div>
                  <textarea name={`exp_${i}_description`} aria-label="Description" placeholder="What you did, and what you achieved. One point per line works well." rows={4} maxLength={2000} defaultValue={x?.description} className={`${field} mt-3`} />
                </details>
              );
            })}
          </div>

          <div className={box}>
            <h2 className="font-serif text-lg font-semibold text-ink">Education</h2>
            {Array.from({ length: EDU_SLOTS }, (_, i) => {
              const x = cv.education[i];
              return (
                <details key={i} open={i === 0 || Boolean(x)} className="rounded-2xl bg-card p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-ink">{x ? [x.qualification, x.institution].filter(Boolean).join(', ') : `Education ${i + 1}`}</summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input name={`edu_${i}_qualification`} aria-label="Qualification" placeholder="Qualification, e.g. KCSE" maxLength={140} defaultValue={x?.qualification} className={field} />
                    <input name={`edu_${i}_institution`} aria-label="Institution" placeholder="School, college or university" maxLength={140} defaultValue={x?.institution} className={field} />
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className={label}>Start (optional)</p>
                      <When name={`edu_${i}_start`} value={x?.start ?? ''} />
                    </div>
                    <div>
                      <p className={label}>End (optional)</p>
                      <When name={`edu_${i}_end`} value={x?.end ?? ''} present />
                    </div>
                  </div>
                  <textarea name={`edu_${i}_details`} aria-label="Details" placeholder="Details (optional), e.g. scholarship, grade, main subjects" rows={2} maxLength={800} defaultValue={x?.details} className={`${field} mt-3`} />
                </details>
              );
            })}
          </div>

          <div className={box}>
            <Field label="Skills" hint="One on each line">
              <textarea name="skills" rows={5} maxLength={1200} defaultValue={cv.skills} className={field} />
            </Field>
            <Field label="Languages" hint="One on each line, e.g. English (fluent)">
              <textarea name="languages" rows={3} maxLength={300} defaultValue={cv.languages} className={field} />
            </Field>
          </div>

          {courses.length > 0 && (
            <div className={box}>
              <h2 className="font-serif text-lg font-semibold text-ink">Training at Jua Institute</h2>
              <p className="text-sm text-ink/55">Courses you completed show with their certificate. A course in progress shows once you are halfway. Untick any course you want to leave off.</p>
              {courses.map((c) => (
                <label key={c.courseId} className="flex items-center gap-3 text-sm text-ink/80">
                  <input type="checkbox" name={`show_${c.courseId}`} defaultChecked={!cv.hide_courses.includes(c.courseId)} className="accent-amber" />
                  <span className="flex-1">{c.title}</span>
                  <span className="text-xs text-ink/50">{c.certificateId ? 'Certificate' : c.pct >= 50 ? 'In progress' : 'Not shown yet (under halfway)'}</span>
                </label>
              ))}
              <input type="hidden" name="course_ids" value={courses.map((c) => c.courseId).join(',')} />
            </div>
          )}

          <div className={box}>
            <Field label="Referees" hint="Ask them first. Name, role and how to reach them.">
              <textarea name="referees" rows={3} maxLength={800} defaultValue={cv.referees} className={field} />
            </Field>
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
