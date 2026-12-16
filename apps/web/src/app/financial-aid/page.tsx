import { redirect } from 'next/navigation';

/** Fees and Jua Foundation Scholarships now live on the Jua Programme page. */
export default function FinancialAid() {
  redirect('/scholarships');
}
