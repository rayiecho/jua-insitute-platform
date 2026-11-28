// Hero illustration: the Jua sun rising over the hills of rural Kisumu, with a
// small village hub on the hillside, its window lit by a screen. Drawn in the
// brand's own shapes (the logo's rounded rays and hexagon) instead of a stock
// photo, until real photos of the Ogwedhi hub replace it.
const RAYS = [-80, -62, -44, -26, -8, 8, 26, 44, 62, 80];
const round = (n: number) => Math.round(n * 100) / 100;

export function SunriseScene({ className = '' }: { className?: string }) {
  const cx = 300;
  const cy = 300;
  return (
    <svg viewBox="0 0 600 440" className={className} role="img" aria-label="The Jua sun rising over a village hub on the hills">
      <defs>
        <radialGradient id="glow" cx="50%" cy="68%" r="60%">
          <stop offset="0%" stopColor="#E8A93C" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#C97A2B" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#17140F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5a3d1f" />
          <stop offset="100%" stopColor="#3a2814" />
        </linearGradient>
        <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3f2c17" />
          <stop offset="100%" stopColor="#2a1d10" />
        </linearGradient>
        <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a2016" />
          <stop offset="100%" stopColor="#17140F" />
        </linearGradient>
        {/* Fade the picture's left and right edges into the dark page */}
        <linearGradient id="edgeFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.88" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="edges">
          <rect width="600" height="440" fill="url(#edgeFade)" />
        </mask>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <g mask="url(#edges)">
      <rect width="600" height="440" fill="url(#glow)" />

      {/* Rays, rounded like the logo's, breathing slowly */}
      <g className="jua-rays" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {RAYS.map((deg) => {
          const a = ((deg - 90) * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={round(cx + 150 * Math.cos(a))}
              y1={round(cy + 150 * Math.sin(a))}
              x2={round(cx + 205 * Math.cos(a))}
              y2={round(cy + 205 * Math.sin(a))}
              stroke="#E8A93C"
              strokeWidth="13"
              strokeLinecap="round"
              opacity="0.9"
            />
          );
        })}
      </g>

      {/* The sun, with the logo's hexagon */}
      <circle cx={cx} cy={cy} r="126" fill="#E8A93C" opacity="0.35" filter="url(#soft)" />
      <circle cx={cx} cy={cy} r="118" fill="#C97A2B" stroke="#E8A93C" strokeWidth="7" />
      <g transform={`translate(${cx} ${cy - 22})`} opacity="0.55">
        <path d="M0 -52 L45 -27 V27 L0 52 L-45 27 V-27 Z" fill="none" stroke="#17140F" strokeWidth="9" strokeLinejoin="round" />
        <line x1="0" y1="-52" x2="0" y2="52" stroke="#17140F" strokeWidth="9" />
      </g>

      {/* Hills */}
      <path d="M0 300 C 90 262 170 272 250 292 C 340 315 420 262 600 282 L600 440 L0 440 Z" fill="url(#hillFar)" />
      <path d="M0 338 C 110 300 200 318 300 338 C 400 358 480 316 600 326 L600 440 L0 440 Z" fill="url(#hillMid)" />

      {/* Acacia on the far ridge */}
      <g transform="translate(470 270)" fill="#2a1d10">
        <rect x="-2.5" y="0" width="5" height="34" />
        <path d="M-2 4 L-16 -6 M2 4 L14 -8" stroke="#2a1d10" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="0" cy="-10" rx="38" ry="9" />
      </g>

      {/* The village hub: a small building with a lit window (a screen inside) */}
      <g transform="translate(118 318)">
        <path d="M-6 0 L46 -30 L98 0 Z" fill="#C97A2B" />
        <rect x="0" y="0" width="92" height="52" fill="#3a2814" />
        <rect x="14" y="14" width="28" height="22" rx="2" fill="#E8A93C" className="jua-window" />
        <rect x="18" y="18" width="20" height="12" rx="1" fill="#fff6dd" opacity="0.85" className="jua-window" />
        <rect x="58" y="18" width="20" height="34" fill="#17140F" />
        <circle cx="46" cy="-12" r="3" fill="#E8A93C" />
      </g>

      {/* Footpath from the hub down the hill */}
      <path d="M168 372 C 210 392 250 398 300 440" stroke="#5a3d1f" strokeWidth="10" fill="none" strokeLinecap="round" opacity="0.8" />

      {/* Near hill */}
      <path d="M0 382 C 140 356 260 380 360 398 C 450 414 520 388 600 392 L600 440 L0 440 Z" fill="url(#hillNear)" />
      </g>
    </svg>
  );
}
