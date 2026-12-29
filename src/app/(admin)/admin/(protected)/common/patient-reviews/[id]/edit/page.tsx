import {listTerms} from '@/app/_lib/admin/common/patient-reviews/queries.server'
import ReviewForm from '@/app/_ui/admin/common/patient-reviews/review-form';
import { readReview } from '@/app/_lib/admin/common/patient-reviews/queries.server';
import { listRelatedDoctors } from '@/app/_lib/admin/common/doctors/queries.server';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [review, doctors] = await Promise.all([readReview(id), listRelatedDoctors()]);
  return <ReviewForm terms={await listTerms()} key={review.id} review={review} doctors={doctors} today={review.review_date} />;
}
