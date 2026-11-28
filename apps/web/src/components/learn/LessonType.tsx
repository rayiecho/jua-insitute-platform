// Lesson type: label and icon, used on the course page, the lesson page and its outline.
export const LESSON_TYPE_LABEL: Record<string, string> = {
  video: 'Video',
  reading: 'Reading',
  case_study: 'Case study',
  quiz: 'Quiz',
  puzzle: 'Exercise',
  exercise: 'Exercise',
};

export function LessonTypeIcon({ type, className = 'h-4 w-4' }: { type: string; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const icons: Record<string, React.ReactNode> = {
    video: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" {...p} />
        <path d="m10 9 5 3-5 3z" {...p} />
      </>
    ),
    reading: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20M8 7h8M8 11h6" {...p} />,
    case_study: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" {...p} />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" {...p} />
      </>
    ),
    quiz: (
      <>
        <circle cx="12" cy="12" r="9" {...p} />
        <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01" {...p} />
      </>
    ),
    puzzle: <path d="M8 4h3a2 2 0 1 1 4 0h3a1 1 0 0 1 1 1v3a2 2 0 1 1 0 4v3a1 1 0 0 1-1 1h-3a2 2 0 1 0-4 0H8a1 1 0 0 1-1-1v-3a2 2 0 1 0 0-4V5a1 1 0 0 1 1-1Z" {...p} />,
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {icons[type] ?? icons.puzzle ?? icons.reading}
    </svg>
  );
}

export function LockIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function CheckCircle({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="#E8A93C" />
      <path d="m7.5 12.5 3 3 6-6" fill="none" stroke="#17140F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Circular progress (percentage), brand gold on a soft track. */
export function ProgressRing({ pct, size = 64, light = false }: { pct: number; size?: number; light?: boolean }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={`${pct}% complete`}>
      <circle cx="32" cy="32" r={r} fill="none" stroke={light ? 'rgba(255,255,255,0.15)' : '#eadcc3'} strokeWidth="7" />
      <circle cx="32" cy="32" r={r} fill="none" stroke="#E8A93C" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 32 32)" />
      <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="700" fill={light ? '#fff' : '#17140F'}>
        {pct}%
      </text>
    </svg>
  );
}
