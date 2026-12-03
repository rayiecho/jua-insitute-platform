import Link from 'next/link';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { portalLearner, profileOf } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

export default async function CvPage() {
  const { admin, learner } = await portalLearner('/dashboard/cv');
  const cv = (await profileOf(admin, learner.id))?.cv ?? {};
  const box = 'rounded-3xl border border-border bg-white p-6 space-y-4';
  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-semibold text-ink">My CV</h1>
          <p className="mt-1 text-ink/60">Fill in what you can and save. Your Jua courses and certificates are added for you. Write only what is true.</p>
        </div>
        <Link href="/document/cv/me" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
          See and download my CV
        </Link>
      </div>
      <div className="mt-8">
        <ActionForm url="/api/portal" action="cv" submit="Save my CV" keep className="space-y-6">
          <div className={box}>
            <Field label="Headline" hint="For example: Computer operator and web beginner">
              <input name="headline" maxLength={120} defaultValue={cv.headline} className={field} />
            </Field>
            <Field label="Profile" hint="Two or three sentences about you and the work you want.">
              <textarea name="summary" rows={4} maxLength={900} defaultValue={cv.summary} className={field} />
            </Field>
            <Field label="Skills" hint="One on each line">
              <textarea name="skills" rows={4} maxLength={600} defaultValue={cv.skills} className={field} />
            </Field>
            <Field label="Languages">
              <input name="languages" maxLength={200} defaultValue={cv.languages} className={field} />
            </Field>
          </div>
          <div className={box}>
            <h2 className="font-serif text-lg font-semibold text-ink">Experience</h2>
            <p className="text-sm text-ink/55">Jobs, family business, volunteering or community work all count.</p>
            {[0, 1, 2, 3].map((i) => (
              <details key={i} open={i === 0 || Boolean(cv.experience?.[i])} className="rounded-2xl bg-card p-4">
                <summary className="cursor-pointer text-sm font-semibold text-ink">{cv.experience?.[i]?.role || `Experience ${i + 1}`}</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <input name={`exp_${i}_role`} aria-label="What you did" placeholder="What you did" defaultValue={cv.experience?.[i]?.role} className={field} />
                  <input name={`exp_${i}_place`} aria-label="Where" placeholder="Where" defaultValue={cv.experience?.[i]?.place} className={field} />
                  <input name={`exp_${i}_dates`} aria-label="When" placeholder="When" defaultValue={cv.experience?.[i]?.dates} className={field} />
                </div>
                <textarea name={`exp_${i}_details`} aria-label="Details" placeholder="What you did well there" rows={2} defaultValue={cv.experience?.[i]?.details} className={`${field} mt-3`} />
              </details>
            ))}
          </div>
          <div className={box}>
            <h2 className="font-serif text-lg font-semibold text-ink">Education</h2>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-3">
                <input name={`edu_${i}_award`} aria-label="Level or certificate" placeholder="Level or certificate" defaultValue={cv.education?.[i]?.award} className={field} />
                <input name={`edu_${i}_place`} aria-label="School" placeholder="School" defaultValue={cv.education?.[i]?.place} className={field} />
                <input name={`edu_${i}_dates`} aria-label="Years" placeholder="Years" defaultValue={cv.education?.[i]?.dates} className={field} />
              </div>
            ))}
          </div>
          <div className={box}>
            <Field label="Referees" hint="Ask them first. Name, role and how to reach them.">
              <textarea name="referees" rows={3} maxLength={500} defaultValue={cv.referees} className={field} />
            </Field>
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
