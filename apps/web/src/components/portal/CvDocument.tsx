import { dateRange, lines, type CvV2 } from '@/lib/cv';

export type CvCourse = { courseId: string; title: string; pct: number; certificateId: string | null; completedAt: string | null };

const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' });

/** A section: the heading stays with its first entry; entries never split across pages; sections flow. */
const Sec = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="mt-6">
    <h2 className="border-b-2 border-gold pb-1 font-serif text-lg font-bold uppercase tracking-wide [break-after:avoid]">{t}</h2>
    <div className="mt-3">{children}</div>
  </section>
);
const Entry = ({ title, where, dates, text }: { title: string; where?: string; dates: string; text: string }) => (
  <div className="mb-4 [break-inside:avoid]">
    <div className="flex items-baseline justify-between gap-4">
      <p className="min-w-0">
        {title && <b className="text-ink">{title}</b>}
        {where && <span className="text-ink/70">{title ? ' · ' : ''}{where}</span>}
      </p>
      {dates && <span className="shrink-0 text-sm text-ink/60">{dates}</span>}
    </div>
    {text && <p className="mt-0.5 whitespace-pre-line text-ink/80">{text}</p>}
  </div>
);

/** The printable CV (A4): what the learner wrote, and their Jua training. */
export function CvDocument({ cv, name, accountEmail, photo, courses, site }: { cv: CvV2; name: string; accountEmail: string; photo: string | null; courses: CvCourse[]; site: string }) {
  const email = cv.contact.email === 'other' && cv.contact.other_email ? cv.contact.other_email : accountEmail;
  const contact = [email, cv.contact.phone, cv.contact.town].filter(Boolean);
  const skills = lines(cv.skills);
  const languages = lines(cv.languages);
  // Completed courses with their certificate; courses in progress only from halfway; never hidden ones.
  const training = courses.filter((c) => !cv.hide_courses.includes(c.courseId) && (c.certificateId || c.pct >= 50));
  return (
    <article className="mx-auto w-full max-w-[210mm] bg-white p-[16mm] text-[15px] leading-relaxed text-ink shadow-xl print:px-[16mm] print:py-0 print:shadow-none">
      <header className="flex items-center gap-6 [break-inside:avoid]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="" className="h-28 w-28 shrink-0 rounded-2xl object-cover" />}
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-4xl font-bold">{name}</h1>
          {cv.headline && <p className="mt-1 text-lg text-tan">{cv.headline}</p>}
          {contact.length > 0 && <p className="mt-2 text-sm text-ink/70">{contact.join(' · ')}</p>}
          {cv.contact.link && <p className="text-sm text-ink/70">{cv.contact.link.replace(/^https?:\/\/(www\.)?/, '')}</p>}
        </div>
      </header>
      {cv.summary && (
        <Sec t="Profile">
          <p className="whitespace-pre-line">{cv.summary}</p>
        </Sec>
      )}
      {cv.experience.length > 0 && (
        <Sec t="Experience">
          {cv.experience.map((x, i) => (
            <Entry key={i} title={[x.role, x.organisation].filter(Boolean).join(', ')} where={x.location} dates={dateRange(x.start, x.end)} text={x.description} />
          ))}
        </Sec>
      )}
      {cv.education.length > 0 && (
        <Sec t="Education">
          {cv.education.map((x, i) => (
            <Entry key={i} title={[x.qualification, x.institution].filter(Boolean).join(', ')} dates={dateRange(x.start, x.end)} text={x.details} />
          ))}
        </Sec>
      )}
      {training.length > 0 && (
        <Sec t="Training at Jua Institute">
          {training.map((c) => (
            <div key={c.courseId} className="mb-1.5 flex items-baseline justify-between gap-4 [break-inside:avoid]">
              <p className="min-w-0">
                <b>{c.title}</b>
                {c.certificateId && (
                  <a href={`https://${site}/certificate/${c.certificateId}`} className="block break-all text-xs text-ink/55">
                    Verify: {site}/certificate/{c.certificateId}
                  </a>
                )}
              </p>
              <span className="shrink-0 text-sm text-ink/60">{c.certificateId && c.completedAt ? `Certificate, ${longDate(c.completedAt)}` : 'In progress'}</span>
            </div>
          ))}
        </Sec>
      )}
      {skills.length > 0 && (
        <Sec t="Skills">
          <ul className="grid grid-cols-2 gap-x-6 pl-5">
            {skills.map((x) => (
              <li key={x} className="list-disc [break-inside:avoid]">
                {x}
              </li>
            ))}
          </ul>
        </Sec>
      )}
      {languages.length > 0 && (
        <Sec t="Languages">
          <p>{languages.join(' · ')}</p>
        </Sec>
      )}
      {cv.referees && (
        <Sec t="Referees">
          <p className="whitespace-pre-line">{cv.referees}</p>
        </Sec>
      )}
    </article>
  );
}
