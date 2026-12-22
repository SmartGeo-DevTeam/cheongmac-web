'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { uploadAsset } from '@/app/_lib/azure/blob.server';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { serveImage } from '@/app/_lib/resources/image.server';
import { validateSpecialtyRoute } from '@/app/_lib/admin/common/specialties/route-validation.server';
import { revalidatePath } from 'next/cache';
export async function saveHomeSpecialty(form: FormData): Promise<{ok:boolean;message?:string}> {
 const access=await checkAdminAccess(); if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const id=String(form.get('id')??''), version=String(form.get('updated_at')??''), visible=form.get('visible')==='true', order=visible?Number(form.get('home_order')):null;
 if(!/^[0-9a-f-]{36}$/.test(id)||!version||(visible&&(!Number.isInteger(order)||Number(order)<1||Number(order)>10000)))return {ok:false,message:'입력값을 확인해 주세요.'};
 const client=createMemberClient(); let uploaded=''; let attempted=false;
 const cleanup=(paths:string[])=>cleanupUnreferencedImages(paths,async path=>{const {count,error}=await client.from('specialties').select('id',{count:'exact',head:true}).eq('image_asset_path',path);if(error||count===null)throw new Error('Reference check failed');return count>0;},['specialties/home']);
 try {
 const {data:row,error}=await client.from('specialties').select('id,href,parent_id,is_active,is_published,image_asset_path').eq('id',id).eq('updated_at',version).maybeSingle();
 if(error||!row||!row.parent_id||!/^\/(vascular|general)\//.test(row.href))return {ok:false,message:'메뉴 또는 최신 변경 여부를 확인해 주세요.'};
 if(visible){const result=await validateSpecialtyRoute(row.href);if(!result.ok)return result;}
 let path=row.image_asset_path??''; const file=form.get('specialty_file');
 if(file instanceof File&&file.size>0){uploaded=await uploadAsset('specialties/home',file,'specialtySquare');path=uploaded;}
 if(!/^specialties\/home\/[0-9a-f-]{36}\.webp$/.test(path))return {ok:false,message:'대표 이미지를 선택해 주세요.'};
 if(visible&&!(await serveImage(path,false)).ok)return {ok:false,message:'이미지를 확인할 수 없습니다.'};
 attempted=true;
 const {error:saveError}=await client.rpc('admin_save_home_specialty',{p_actor:access.admin.id,p_id:id,p_version:version,p_visible:visible,p_order:order,p_asset:path});
 if(saveError)return {ok:false,message:saveError.code==='23505'?'이미 사용 중인 노출 순서입니다.':'저장 실패: 최신 데이터와 입력값을 확인해 주세요.'};
 if(row.image_asset_path&&row.image_asset_path!==path)await cleanup([row.image_asset_path]);
 revalidatePath('/');revalidatePath('/admin/home/specialties');revalidatePath('/admin/common/specialties');return {ok:true};
 }catch{return {ok:false,message:'저장 요청에 실패했습니다.'};}finally{if(uploaded&&!attempted)await cleanup([uploaded]);}
}
