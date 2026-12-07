import { redirect } from 'next/navigation';

/** Moved: financial aid is now Access & scholarships. */
export default function AidMoved() {
  redirect('/admin/access');
}
