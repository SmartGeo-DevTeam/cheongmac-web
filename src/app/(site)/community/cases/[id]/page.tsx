import {hospital} from '@/app/_lib/hospital/queries.server';
import PageHeader from '@/app/_components/common/page-header';
import { notFound, redirect } from 'next/navigation';
import CasesDetail from '@/app/_ui/community/cases/[id]/case-detail';
import { signedIn } from '@/app/_lib/auth/member.server';
import { getMemberReviews } from '@/app/_lib/community/cases/reviews.server';
import { casePosts } from '@/app/_data/community/cases/cases';
import { getPublicCaseDetail } from '@/app/_lib/community/cases/public-detail';

export async function generateMetadata(){
  const h=await hospital();
  return {title:`치료 사례 | ${h.name}`,robots:{index:false,follow:false}};
}
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!await signedIn()) redirect('/signin?callbackURL='+encodeURIComponent('/community/cases/'+id));
  const rows=await getMemberReviews(), i=rows.findIndex(r=>r.post.id===id);
  if(i<0){const legacy=casePosts.find(p=>p.id===id);if(legacy)redirect('/community/cases?category='+encodeURIComponent(legacy.category)+'&tab='+legacy.kind);notFound();}
  const r=rows[i];
  return <><PageHeader title="치료 사례" desc="치료 사례와 후기를 확인하세요."/>
    <CasesDetail post={r.post} body={r.body} detail={{...getPublicCaseDetail(r.post),diagnosticBeforeImage:r.diagnosticBefore}} protectedDetail={{afterTreatment:r.afterTreatment,afterImageUrl:r.after,diagnosticAfterImageUrl:r.diagnosticAfter}} previous={rows[i-1]?.post??null} next={rows[i+1]?.post??null}/></>;
}
