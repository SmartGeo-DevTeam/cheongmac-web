import { listReviews } from '@/app/_lib/admin/common/patient-reviews/queries.server';
import HomeReviewManager from '@/app/_ui/admin/home/reviews/manager';
export default async function Page(){
 const result=await listReviews();
 return result.rows?<HomeReviewManager rows={result.rows}/>:<p>{result.message}</p>;
}
