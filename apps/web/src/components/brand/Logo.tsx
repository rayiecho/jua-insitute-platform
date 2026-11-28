// The Jua Institute mark, redrawn as SVG from the real logo
// (public/brand/jua-logo.jpg): a burnt-amber sun with a warm-gold rim, a
// charcoal hexagonal "cube" in its centre, and rounded gold rays — with the
// gaps above and below where the wordmark sits in the full logo.
const RAY_ANGLES = [-62, -38, -14, 0, 14, 38, 62, 118, 142, 166, 180, 194, 218, 242];

// Math.cos/Math.sin can differ in the last decimal between server and browser
// (a real hydration-mismatch warning was seen before); 3 decimals is invisible
// at this scale and makes the markup byte-identical.
const round = (n: number) => Math.round(n * 1000) / 1000;

export function LogoMark({ className = '', rays = true }: { className?: string; rays?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={`shrink-0 ${className}`} aria-hidden>
      {rays &&
        RAY_ANGLES.map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={round(24 + 16.5 * Math.cos(a))}
              y1={round(24 + 16.5 * Math.sin(a))}
              x2={round(24 + 22 * Math.cos(a))}
              y2={round(24 + 22 * Math.sin(a))}
              stroke="#E8A93C"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          );
        })}
      <circle cx="24" cy="24" r="13" fill="#C97A2B" stroke="#E8A93C" strokeWidth="1.2" />
      <path d="M24 15.5 L31 19.3 V28.7 L24 32.5 L17 28.7 V19.3 Z" fill="none" stroke="#17140F" strokeWidth="1.7" strokeLinejoin="round" />
      <line x1="24" y1="15.5" x2="24" y2="32.5" stroke="#17140F" strokeWidth="1.7" />
    </svg>
  );
}

export function Logo({ className = '', light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-9 w-9" />
      <span className="flex items-baseline gap-1.5">
        <span className={`font-serif text-xl font-semibold leading-none ${light ? 'text-white' : 'text-ink'}`}>Jua</span>
        <span className={`text-[0.65rem] font-medium uppercase leading-none tracking-[0.2em] ${light ? 'text-gold' : 'text-tan'}`}>
          Institute
        </span>
      </span>
    </div>
  );
}
