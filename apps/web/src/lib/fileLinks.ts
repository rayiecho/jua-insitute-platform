/**
 * Links to Jua's public files that work in the browser too (no server imports here).
 * A file on media.juainstitute.tech (R2) downloads through /api/files; a Supabase storage file with ?download=.
 */
const MEDIA_PUBLIC = 'https://media.juainstitute.tech/lesson-videos/';

/** A link that saves the file under `name` instead of opening it. */
export function downloadUrl(url: string, name: string) {
  const clean = url.split('?')[0];
  if (clean.startsWith(MEDIA_PUBLIC)) return `/api/files?pub=${encodeURIComponent(clean.slice(MEDIA_PUBLIC.length))}&name=${encodeURIComponent(name)}`;
  return `${clean}?download=${encodeURIComponent(name)}`;
}
