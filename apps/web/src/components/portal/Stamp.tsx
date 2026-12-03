/**
 * Jua's three office stamps, drawn as round rubber stamps with the date and the document's code:
 *  - registrar:      fees and enrolment (receipts, admission letters)
 *  - academic:       results (transcripts, certificates)
 *  - administration: student IDs and official letters
 */
export type Office = 'registrar' | 'academic' | 'administration';

const OFFICE: Record<Office, { ring: string; color: string }> = {
  registrar: { ring: 'OFFICE OF THE REGISTRAR', color: '#1d4ed8' },
  academic: { ring: 'ACADEMIC AFFAIRS OFFICE', color: '#b3261e' },
  administration: { ring: 'ADMINISTRATION OFFICE', color: '#6d28a8' },
};

export function Stamp({ office, word, date, code, className = 'h-40 w-40' }: { office: Office; word: string; date: string; code: string; className?: string }) {
  const { ring, color } = OFFICE[office];
  const id = `st-${office}-${code}`;
  return (
    <svg viewBox="0 0 200 200" className={`${className} shrink-0 -rotate-[8deg]`} style={{ opacity: 0.86, mixBlendMode: 'multiply' }} role="img" aria-label={`${ring} stamp: ${word}`}>
      <defs>
        <path id={`${id}-t`} d="M 27,100 a 73,73 0 0 1 146,0" />
        <path id={`${id}-b`} d="M 19,100 a 81,81 0 0 0 162,0" />
        {/* Uneven ink, like a real rubber stamp. */}
        <filter id={`${id}-ink`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.72" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-ink)`} fill={color} stroke="none" fontFamily="Georgia, 'Times New Roman', serif">
        <circle cx="100" cy="100" r="95" fill="none" stroke={color} strokeWidth="5" />
        <circle cx="100" cy="100" r="88" fill="none" stroke={color} strokeWidth="1.4" />
        <circle cx="100" cy="100" r="62" fill="none" stroke={color} strokeWidth="1.8" />
        <text fontSize="16.5" fontWeight="700" letterSpacing="3" textAnchor="middle">
          <textPath href={`#${id}-t`} startOffset="50%">
            JUA INSTITUTE
          </textPath>
        </text>
        <text fontSize="10.6" fontWeight="700" letterSpacing="1" textAnchor="middle">
          <textPath href={`#${id}-b`} startOffset="50%">
            {ring}
          </textPath>
        </text>
        {[20, 180].map((x) => (
          <path key={x} transform={`translate(${x === 20 ? 25 : 175} 104) scale(0.55)`} d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.2 L6.2 8.1 L0 4 L-6.2 8.1 L-4.3 1.2 L-10 -3.1 L-2.9 -3.1 Z" />
        ))}
        {/* The Jua sun */}
        <g transform="translate(100 66)">
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="-1.3" y="-17" width="2.6" height="6" rx="1.3" transform={`rotate(${i * 30})`} />
          ))}
          <circle r="8" />
        </g>
        <path d="M42 88 H158 M42 120 H158" stroke={color} strokeWidth="1.6" />
        <text x="100" y="110" textAnchor="middle" fontSize={Math.min(21, 122 / (word.length * 0.86))} fontWeight="800" letterSpacing="1">
          {word}
        </text>
        <text x="100" y="136" textAnchor="middle" fontSize="12" fontWeight="700">
          {date}
        </text>
        <text x="100" y="150" textAnchor="middle" fontSize="9" fontFamily="monospace">
          {code}
        </text>
      </g>
    </svg>
  );
}

export const stampDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }).toUpperCase();
