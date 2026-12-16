import { redirect } from 'next/navigation';

/** The Jua Programme page lives at /apply; old /programme links land there. */
export default function ProgrammeRedirect() {
  redirect('/apply#apply');
}
