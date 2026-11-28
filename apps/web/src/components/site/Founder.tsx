import { SITE } from '@/content/site';

/** Regan's name, always linking to his website. */
export function FounderName({ className = '' }: { className?: string }) {
  return (
    <a href={SITE.founder.url} target="_blank" rel="noreferrer" className={`underline decoration-gold decoration-2 underline-offset-4 hover:text-amber ${className}`}>
      {SITE.founder.name}
    </a>
  );
}

/** Regan's photo, cropped round on his face. */
export function FounderPhoto({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={SITE.founder.photo} alt={SITE.founder.name} className={`shrink-0 rounded-full object-cover ring-2 ring-gold ${className}`} style={{ objectPosition: '58% 30%' }} />
  );
}
