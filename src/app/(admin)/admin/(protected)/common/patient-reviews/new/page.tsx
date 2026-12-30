import {listReviewTypes,listTerms, reviewSpecialties} from '@/app/_lib/admin/common/patient-reviews/queries.server'
import ReviewForm from '@/app/_ui/admin/common/patient-reviews/review-form';
import { listRelatedDoctors } from '@/app/_lib/admin/common/doctors/queries.server';
export default async function Page() {
  const doctors = await listRelatedDoctors();
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const [terms, specialties] = await Promise.all([listTerms(), reviewSpecialties()]);
  return <ReviewForm types={await listReviewTypes()} specialties={specialties} terms={terms} doctors={doctors} today={today} />;
}
