'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
export async function saveCareerItem(form:FormData):Promise<{ok:boolean;message?:string}>{
 const access=await checkAdminAccess();if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(k:string)=>String(form.get(k)??'').trim();
 const id=get('id'),version=get('updated_at'),content=get('content');
 if(!content||content.length>2000||!!id!==!!version||(id&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))return {ok:false,message:'입력값을 확인해 주세요.'};
 try{const {error}=await createMemberClient().rpc('admin_save_career_item',{p_actor:access.admin.id,p_id:id||null,p_version:version||null,p_content:content});if(error)return {ok:false,message:error.code==='23505'?'이미 등록된 약력입니다.':error.code==='40001'?'다른 변경 사항이 있습니다. 새로고침해 주세요.':'저장하지 못했습니다.'};revalidatePath('/admin/common/career-items');revalidatePath('/admin/common/doctors');revalidatePath('/admin/audit-logs');revalidatePath('/about/doctors');revalidatePath('/about/doctors/[slug]','page');revalidatePath('/');return {ok:true};}catch{return {ok:false,message:'저장 결과를 확인하지 못했습니다.'};}
}
