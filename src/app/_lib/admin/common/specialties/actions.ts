'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { validateSpecialtyRoute } from './route-validation.server';
import { revalidatePath } from 'next/cache';
export async function checkSpecialtyRoute(path: string): Promise<{ok:boolean;message?:string}> {
 const access=await checkAdminAccess();
 if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 return validateSpecialtyRoute(path);
}
export async function saveSpecialty(form:FormData):Promise<{ok:boolean;message?:string}>{
 const access=await checkAdminAccess();if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(k:string)=>String(form.get(k)??'').trim();
 const id=get('id'), name=get('name'), href=get('href'), parent_id=get('parent_id')||null, show_on_home=get('show_on_home')==='true', home_order=show_on_home?Number(get('home_order')):null;
 if(!name||name.length>120||!/^\/(about|vascular|general|academics|community|guide)(\/[a-z0-9]+(?:-[a-z0-9]+)*){0,2}$/.test(href)||(show_on_home&&(!Number.isInteger(home_order)||Number(home_order)<1||Number(home_order)>10000)))return {ok:false,message:'입력값을 확인해 주세요.'};
 const route=await validateSpecialtyRoute(href);
 if(!route.ok)return route;
 const client=createMemberClient();
 try {
 const {error}=await client.rpc('admin_save_specialty',{p_actor:access.admin.id,p_id:id||null,p_version:get('updated_at')||null,p_data:{name,href,parent_id,is_active:get('is_active')==='true',is_published:get('is_active')==='true',show_in_navigation:get('is_active')==='true'}});
 if(error)return {ok:false,message:error.code==='23505'?'이미 사용 중인 경로입니다.':'저장할 수 없습니다. 상위 분류 또는 최신 변경 여부를 확인해 주세요.'};
 revalidatePath('/admin/common/specialties');
 revalidatePath('/admin/common/medical-specialties');
 revalidatePath('/admin/common/patient-reviews', 'layout');
 revalidatePath('/(site)', 'layout');
 return {ok:true};
 }catch{return {ok:false,message:'저장 요청을 확인해 주세요.'};}
}

export async function reorderSpecialties(parent:string|null, items:{id:string;version:string}[]):Promise<{ok:boolean;message?:string}>{
 const access=await checkAdminAccess();if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 if(!Array.isArray(items)||items.length<2||items.length>10000)return {ok:false,message:'순서를 확인해 주세요.'};
 const {error}=await createMemberClient().rpc('admin_reorder_specialties',{p_actor:access.admin.id,p_parent:parent,p_items:items});
 if(error)return {ok:false,message:'순서 변경에 실패했습니다. 최신 데이터를 다시 불러와 주세요.'};
 revalidatePath('/admin/common/specialties');
 revalidatePath('/admin/common/medical-specialties');
 revalidatePath('/admin/common/patient-reviews', 'layout');
 revalidatePath('/(site)', 'layout');
 return {ok:true};
}
