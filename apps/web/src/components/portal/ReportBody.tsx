import type { Report } from '@/lib/portal/meet';

function H({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-5 font-serif text-lg font-semibold text-ink">{children}</h3>;
}

/** The written-up notes of a class, an office hour or an AI tutor session. */
export function ReportBody({ r, short = false }: { r: Report; short?: boolean }) {
  return (
    <div className="leading-relaxed text-ink">
      <p className="whitespace-pre-line">{r.summary}</p>
      {!short && (
        <>
          {r.topics.length > 0 && <H>What was covered</H>}
          {r.topics.map((t, i) => (
            <section key={i} className="mt-3">
              <h4 className="font-semibold">{t.title}</h4>
              <p className="whitespace-pre-line text-ink/85">{t.notes}</p>
            </section>
          ))}
          {r.questions.length > 0 && <H>Questions</H>}
          {r.questions.map((q, i) => (
            <p key={i} className="mt-2">
              <b>{q.question}</b>
              <br />
              {q.answer}
            </p>
          ))}
          {r.agreed.length > 0 && <H>Agreed</H>}
          {r.agreed.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-6">
              {r.agreed.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
        </>
      )}
      {r.next_steps.length > 0 && <H>Next steps</H>}
      {r.next_steps.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-6">
          {r.next_steps.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const AI_WRITTEN = 'Written by AI from what was said, so it can have mistakes. Only the words were kept, never the sound.';
