import { redirect } from 'next/navigation';

/** Scholarships are decided when learners apply to the Jua Programme, before they get the learning app. */
export default function ApplyMoved() {
  redirect('/dashboard/access');
}
