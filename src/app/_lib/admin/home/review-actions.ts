'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
export async function setHomeReview(id:string,version:string,order:number|null){
 const access=await checkAdminAccess();
 if(!access.ok||! /^[0-9a-f-]{36}$/i.test(id)||!version||(order!==null&&(!Number.isInteger(order)||order<1||order>10000)))return {ok:false,message:'입력값 또는 권한을 확인해 주세요.'};
 const {error}=await createMemberClient().rpc('admin_home_review_motion',{p_actor:access.admin.id,p_id:id,p_version:version,p_order:order});
 if(error)return {ok:false,message:error.code==='23505'?'이미 사용 중인 노출 순서입니다.':'이미지 등록 및 최신 변경 여부를 확인해 주세요.'};
 revalidatePath('/');revalidatePath('/admin/home/reviews');revalidatePath('/admin/common/patient-reviews');revalidatePath('/admin/audit-logs');return {ok:true,message:'저장했습니다.'};
}
