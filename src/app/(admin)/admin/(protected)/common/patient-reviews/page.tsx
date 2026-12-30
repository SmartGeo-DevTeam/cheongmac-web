import ReviewTabs from '@/app/_ui/admin/common/patient-reviews/review-tabs'
import {listReviewTypes,listTerms} from '@/app/_lib/admin/common/patient-reviews/queries.server'
import PatientReviewTable from '@/app/_ui/admin/common/patient-reviews/data-table';
import { listReviews } from '@/app/_lib/admin/common/patient-reviews/queries.server';
import { listRelatedDoctors } from '@/app/_lib/admin/common/doctors/queries.server';
export default async function Page() {
  const types=await listReviewTypes();
  const [result, doctors] = await Promise.all([listReviews(), listRelatedDoctors()]);
  return (
    <section className="min-w-0 space-y-4">
      <h1 className="text-2xl font-semibold">치료 사례</h1>
      {result.rows ? (
        <ReviewTabs types={types} terms={await listTerms()}><PatientReviewTable types={types} rows={result.rows} doctors={doctors} /></ReviewTabs>
      ) : (
        <div role="alert" className="rounded-md border p-5 text-sm">
          <p>{result.message}</p>
          <a
            href="/admin/common/patient-reviews"
            className="mt-3 inline-block font-medium underline underline-offset-4"
          >
            다시 조회
          </a>
        </div>
      )}
    </section>
  );
}
