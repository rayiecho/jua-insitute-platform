'use client';

import { useEffect, useState } from 'react';

/** The Jua sun rising over the hills: shown for a moment while the suggested option is worked out. */
export function SunRise({ label = 'Finding the option that fits you…' }: { label?: string }) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setUp(true));
    return () => cancelAnimationFrame(t);
  }, []);
  return (
    <div className="overflow-hidden rounded-3xl bg-ink text-white" role="status" aria-live="polite">
      <div className="relative h-56">
        <div className={`absolute left-1/2 top-6 -ml-[90px] h-[180px] w-[180px] transition-transform duration-[1800ms] ease-out ${up ? 'translate-y-0' : 'translate-y-40'}`}>
          <svg viewBox="0 0 180 180" className="h-full w-full" aria-hidden>
            <g className="origin-center animate-[spin_14s_linear_infinite]" style={{ transformBox: 'fill-box' }}>
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x="86" y="4" width="8" height="30" rx="4" fill="#E8A93C" opacity="0.85" transform={`rotate(${i * 30} 90 90)`} />
              ))}
            </g>
            <circle cx="90" cy="90" r="44" fill="#E8A93C" />
          </svg>
        </div>
        <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-20 w-full" aria-hidden>
          <path d="M0 50 Q 80 20 160 45 T 320 40 T 400 35 V80 H0Z" fill="#2c2823" />
          <path d="M0 65 Q 100 40 200 62 T 400 55 V80 H0Z" fill="#3a352d" />
        </svg>
      </div>
      <p className="px-6 pb-6 pt-2 text-center font-serif text-xl">{label}</p>
    </div>
  );
}
