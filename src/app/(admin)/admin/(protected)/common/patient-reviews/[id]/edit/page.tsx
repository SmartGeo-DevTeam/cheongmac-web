import {listReviewTypes,listTerms, reviewSpecialties} from '@/app/_lib/admin/common/patient-reviews/queries.server'
import ReviewForm from '@/app/_ui/admin/common/patient-reviews/review-form';
import { readReview } from '@/app/_lib/admin/common/patient-reviews/queries.server';
import { listRelatedDoctors } from '@/app/_lib/admin/common/doctors/queries.server';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [review, doctors] = await Promise.all([readReview(id), listRelatedDoctors()]);
  const [terms, specialties] = await Promise.all([listTerms(), reviewSpecialties(review.specialty_id, review.patient_review_diagnoses.map(d=>d.specialty_id))]);
  return <ReviewForm types={await listReviewTypes()} specialties={specialties} terms={terms} key={review.id} review={review} doctors={doctors} today={review.review_date} />;
}
