/**
 * Regan's positioning statement. The full version is on About ("Who we are"); the short one
 * (its first and last paragraphs, in his words) is under "What is the Jua Programme?" on the
 * homepage and /apply. "employers, not employees" stays in bold.
 */
export const POSITIONING = [
  'Jua is a foundation for students and young founders who want to create impact in their own lives and communities.',
  'We take learners from never having thought about their mission to having a real, working foundation for it. In the first two months, you build serious, practical skills in the track you choose. Then we help you turn your idea into something real: a clear plan with real numbers, ready for MVP development.',
  'From there, we prepare you for what comes next. That might be a place at a leading university, where you can build your idea further alongside experienced peers, or support from partners and funders who back ideas that solve real problems in society.',
  'At Jua, we believe we are raising employers, not employees: a generation of young Africans who will create opportunities for the generations that come after them.',
];
export const POSITIONING_SHORT = [POSITIONING[0], POSITIONING[3]];
export const HONESTY = "We open doors and walk with you, but we can't promise admission, funding or jobs. What we promise is to prepare you well and connect you to real chances.";

const BOLD = 'employers, not employees';

export function Positioning({ short = false, className = 'space-y-4 text-lg leading-relaxed text-ink/75', boldClass = 'text-ink' }: { short?: boolean; className?: string; boldClass?: string }) {
  return (
    <div className={className}>
      {(short ? POSITIONING_SHORT : POSITIONING).map((p) => {
        const i = p.indexOf(BOLD);
        return (
          <p key={p.slice(0, 24)}>
            {i < 0 ? (
              p
            ) : (
              <>
                {p.slice(0, i)}
                <b className={boldClass}>{BOLD}</b>
                {p.slice(i + BOLD.length)}
              </>
            )}
          </p>
        );
      })}
    </div>
  );
}
