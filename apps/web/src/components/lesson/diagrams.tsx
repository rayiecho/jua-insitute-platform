// Lesson diagrams drawn in code: sharp on every screen and a few hundred bytes each.
// Named by the picture file the lesson asks for (see DIAGRAMS in scripts/load-content.mjs).

const INK = '#17140F';
const GOLD = '#E8A93C';
const AMBER = '#C97A2B';
const CREAM = '#fbf6ec';
const LINE = '#eadcc3';

/** Where each part sits in the computer drawing (viewBox 0 0 800 450); the label exercise drops words here. */
export const PART_ZONES: Record<string, { x: number; y: number; w: number; h: number }> = {
  Monitor: { x: 170, y: 24, w: 340, h: 250 },
  'System unit': { x: 610, y: 110, w: 120, h: 280 },
  Keyboard: { x: 160, y: 318, w: 360, h: 74 },
  Mouse: { x: 540, y: 318, w: 60, h: 84 },
};

export function ComputerParts({ labels = true, className = '' }: { labels?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 800 450" className={className} role="img" aria-label="A desktop computer: monitor, system unit, keyboard and mouse">
      <rect x="0" y="0" width="800" height="450" rx="24" fill={CREAM} />
      <rect x="40" y="400" width="720" height="16" rx="8" fill="#d9b98a" />
      {/* monitor */}
      <rect x="180" y="30" width="320" height="210" rx="16" fill={INK} />
      <rect x="196" y="46" width="288" height="168" rx="6" fill="#fff3dc" />
      <circle cx="340" cy="130" r="30" fill={GOLD} />
      <rect x="320" y="240" width="40" height="34" fill={INK} />
      <rect x="276" y="270" width="128" height="12" rx="6" fill={INK} />
      {/* system unit */}
      <rect x="620" y="120" width="100" height="270" rx="12" fill={INK} />
      <circle cx="670" cy="160" r="10" fill={GOLD} />
      <rect x="640" y="200" width="60" height="8" rx="4" fill="#3a342b" />
      <rect x="640" y="218" width="60" height="8" rx="4" fill="#3a342b" />
      {/* keyboard */}
      <rect x="170" y="326" width="340" height="58" rx="10" fill={INK} />
      {Array.from({ length: 3 }).map((_, r) =>
        Array.from({ length: 13 }).map((__, k) => <rect key={`${r}-${k}`} x={180 + k * 25.5} y={334 + r * 15} width="21" height="11" rx="2" fill="#4a4338" />),
      )}
      {/* mouse */}
      <path d="M570 326c16 0 24 12 24 32v14c0 16-10 26-24 26s-24-10-24-26v-14c0-20 8-32 24-32z" fill="#fff" stroke={INK} strokeWidth="4" />
      <path d="M570 327v26M547 353h46" stroke={INK} strokeWidth="3" />
      {labels &&
        (
          [
            ['Monitor', 340, 18],
            ['System unit', 670, 104],
            ['Keyboard', 340, 440],
            ['Mouse', 570, 440],
          ] as const
        ).map(([t, x, y]) => (
          <g key={t}>
            <rect x={x - t.length * 6 - 14} y={y - 16} width={t.length * 12 + 28} height="28" rx="14" fill={GOLD} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="16" fontWeight="700" fill={INK} fontFamily="system-ui, sans-serif">
              {t}
            </text>
          </g>
        ))}
    </svg>
  );
}

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'],
];

export function KeyboardMainKeys({ className = '' }: { className?: string }) {
  const U = 58;
  const key = (x: number, y: number, w: number, label: string, fill: string) => (
    <g key={`${label}-${x}-${y}`}>
      <rect x={x} y={y} width={w} height={50} rx="8" fill={fill} stroke={INK} strokeWidth="2" />
      <text x={x + w / 2} y={y + 32} textAnchor="middle" fontSize={label.length > 2 ? 14 : 18} fontWeight="700" fill={INK} fontFamily="system-ui, sans-serif">
        {label}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 800 330" className={className} role="img" aria-label="A keyboard: letter keys in gold; Space bar, Enter, Backspace and Shift in amber">
      <rect x="0" y="0" width="800" height="330" rx="24" fill={CREAM} />
      <rect x="30" y="30" width="740" height="270" rx="18" fill={INK} />
      {ROWS[0].map((k, i) => key(60 + i * U, 46, U - 6, k, '#fff3dc'))}
      {key(60 + 10 * U, 46, U * 1.6, 'Backspace', AMBER)}
      {ROWS[1].map((k, i) => key(76 + i * U, 46 + U, U - 6, k, k === ';' ? '#fff' : '#fff3dc'))}
      {key(76 + 10 * U, 46 + U, U * 1.3, 'Enter', AMBER)}
      {key(44, 46 + 2 * U, U * 1.2, 'Shift', AMBER)}
      {ROWS[2].map((k, i) => key(118 + i * U, 46 + 2 * U, U - 6, k, k.match(/[A-Z]/) ? '#fff3dc' : '#fff'))}
      {key(220, 46 + 3 * U, U * 6, 'Space bar', AMBER)}
      <g transform="translate(560 262)">
        <rect width="14" height="14" rx="3" fill="#fff3dc" />
        <text x="22" y="12" fontSize="14" fill="#fff" fontFamily="system-ui, sans-serif">letters</text>
        <rect x="90" width="14" height="14" rx="3" fill={AMBER} />
        <text x="112" y="12" fontSize="14" fill="#fff" fontFamily="system-ui, sans-serif">special keys</text>
      </g>
    </svg>
  );
}

export function WindowButtons({ className = '' }: { className?: string }) {
  const items = [
    ['—', 'Minimise', 'hides the window'],
    ['□', 'Maximise', 'fills the screen'],
    ['✕', 'Close', 'closes the app'],
  ];
  return (
    <svg viewBox="0 0 800 330" className={className} role="img" aria-label="The top right corner of a window: minimise, maximise and close buttons">
      <rect x="0" y="0" width="800" height="330" rx="24" fill={CREAM} />
      <rect x="120" y="40" width="640" height="250" rx="14" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="120" y="40" width="640" height="56" rx="14" fill={INK} />
      {items.map(([s, name, what], i) => {
        const x = 538 + i * 74;
        return (
          <g key={name}>
            <rect x={x} y="48" width="64" height="40" rx="8" fill={i === 2 ? '#b23b2b' : '#3a342b'} />
            <text x={x + 32} y="76" textAnchor="middle" fontSize="22" fill="#fff" fontFamily="system-ui, sans-serif">
              {s}
            </text>
            <line x1={x + 32} y1="92" x2={x + 32} y2={130 + i * 50} stroke={GOLD} strokeWidth="3" />
            <circle cx={x + 32} cy={130 + i * 50} r="5" fill={GOLD} />
            <text x={x + 22} y={136 + i * 50} textAnchor="end" fontSize="18" fontWeight="700" fill={INK} fontFamily="system-ui, sans-serif">
              {name}: <tspan fontWeight="400">{what}</tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function BrowserParts({ className = '' }: { className?: string }) {
  const tag = (x: number, y: number, t: string) => (
    <g>
      <rect x={x} y={y} width={t.length * 9 + 24} height="28" rx="14" fill={GOLD} />
      <text x={x + 12} y={y + 19} fontSize="15" fontWeight="700" fill={INK} fontFamily="system-ui, sans-serif">
        {t}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 800 400" className={className} role="img" aria-label="A browser window with the tabs, back button, address bar and page labelled">
      <rect x="0" y="0" width="800" height="400" rx="24" fill={CREAM} />
      <rect x="60" y="50" width="680" height="320" rx="14" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="60" y="50" width="680" height="40" rx="14" fill="#efe6d6" />
      <rect x="80" y="58" width="150" height="32" rx="8" fill="#fff" stroke={LINE} />
      <text x="96" y="80" fontSize="14" fill={INK} fontFamily="system-ui, sans-serif">Jua Institute</text>
      <text x="100" y="124" fontSize="24" fill={INK}>←</text>
      <text x="134" y="124" fontSize="24" fill="#b8ad9a">→</text>
      <rect x="180" y="102" width="520" height="32" rx="16" fill="#f6f1e8" stroke={LINE} />
      <text x="200" y="124" fontSize="15" fill={INK} fontFamily="system-ui, sans-serif">juainstitute.tech</text>
      <rect x="90" y="160" width="300" height="18" rx="9" fill="#e8dcc6" />
      <rect x="90" y="190" width="560" height="10" rx="5" fill="#f0e7d8" />
      <rect x="90" y="210" width="520" height="10" rx="5" fill="#f0e7d8" />
      <rect x="90" y="246" width="120" height="14" rx="7" fill={AMBER} opacity="0.6" />
      {tag(236, 14, 'Tab')}
      {tag(30, 132, 'Back')}
      {tag(560, 142, 'Address bar')}
      {tag(420, 300, 'The web page')}
    </svg>
  );
}

export function SearchResults({ className = '' }: { className?: string }) {
  const results = [
    { t: 'Market prices for maize, beans and rice', a: 'kilimo.go.ke', ad: false },
    { t: 'WIN KSh 10,000! Claim your prize', a: 'maize-prize-now.win', ad: true },
    { t: 'Kisumu market prices this week', a: 'kisumu-farmers-news.co.ke', ad: false },
  ];
  return (
    <svg viewBox="0 0 800 400" className={className} role="img" aria-label="A search results page for maize price Kisumu, with an advert marked Sponsored">
      <rect x="0" y="0" width="800" height="400" rx="24" fill={CREAM} />
      <rect x="60" y="30" width="680" height="340" rx="14" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="90" y="54" width="460" height="38" rx="19" fill="#f6f1e8" stroke={GOLD} strokeWidth="3" />
      <text x="112" y="79" fontSize="16" fill={INK} fontFamily="system-ui, sans-serif">maize price Kisumu</text>
      {results.map((r, i) => (
        <g key={r.a} transform={`translate(90 ${120 + i * 80})`}>
          {r.ad && <rect x="-12" y="-10" width="620" height="66" rx="10" fill="#fdeaea" />}
          {r.ad && (
            <text x="0" y="6" fontSize="12" fontWeight="700" fill="#b23b2b" fontFamily="system-ui, sans-serif">
              Sponsored
            </text>
          )}
          <text x={r.ad ? 76 : 0} y="6" fontSize="13" fill="#6b6256" fontFamily="system-ui, sans-serif">
            {r.a}
          </text>
          <text x="0" y="32" fontSize="18" fontWeight="700" fill={r.ad ? '#b23b2b' : '#1d4f91'} fontFamily="system-ui, sans-serif">
            {r.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function Diagram({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'parts-of-a-computer':
      return <ComputerParts className={className} />;
    case 'keyboard-main-keys':
      return <KeyboardMainKeys className={className} />;
    case 'window-buttons':
      return <WindowButtons className={className} />;
    case 'browser-parts':
      return <BrowserParts className={className} />;
    case 'search-results':
      return <SearchResults className={className} />;
    default:
      return null;
  }
}
