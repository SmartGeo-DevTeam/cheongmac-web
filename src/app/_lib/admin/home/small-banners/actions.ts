'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { uploadManagedImage } from '@/app/_lib/images/upload.server';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { isRegisteredImage } from '@/app/_lib/resources/publication.server';
import { revalidatePath } from 'next/cache';
const cleanup=(paths:string[])=>cleanupUnreferencedImages(paths,p=>isRegisteredImage(p,false),['home/small-banners']);
export async function saveSmallBanner(form:FormData){
 const access=await checkAdminAccess();if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(k:string)=>String(form.get(k)??'').trim();
 const link_label=get('link_label'),id=get('id'),version=get('updated_at'),remove=get('operation')==='delete',title=get('title'),background_color=get('background_color'),link_url=get('link_url'),sort_order=Number(get('sort_order')),is_active=get('is_active')==='on';
 let valid=/^\/(?!\/)/.test(link_url);
 if(/^https?:\/\//.test(link_url)){
  try{const u=new URL(link_url);valid=!!u.hostname&&!u.username&&!u.password;}catch{valid=false;}
 }
 if((id&&!/^[0-9a-f-]{36}$/i.test(id))||!!id!==!!version||(remove&&!id)||(!remove&&(!title||title.length>120||!/^#[0-9a-f]{6}$/i.test(background_color)||!valid||/[\\\s\x00-\x1f]/.test(link_url)||!link_label||link_label.length>40||link_url.length>500||!Number.isInteger(sort_order)||sort_order<1||sort_order>10000)))return {ok:false,message:'입력값을 확인해 주세요.'};
 const db=createMemberClient();let old='',fresh='';
 if(id){const {data,error}=await db.from('home_small_banners').select('image_path').eq('id',id).eq('updated_at',version).maybeSingle();if(error||!data)return {ok:false,message:'변경된 데이터입니다. 새로고침해 주세요.'};old=data.image_path;}
 try{
  if(!remove){const file=form.get('image');if(file instanceof File&&file.size)fresh=(await uploadManagedImage('home/small-banners',file,'still','specialtySquare')).path;
   }
 }catch{return {ok:false,message:'이미지 형식 또는 용량을 확인해 주세요.'};}
 const {error}=await db.rpc('admin_small_banner',{p_actor:access.admin.id,p_id:id||null,p_version:version||null,p_delete:remove,p_data:remove?{}:{title,background_color,link_url,sort_order,is_active,link_label,image_path:fresh||(get('remove_image')==='on'||old?.startsWith('assets/')?null:old)}});
 if(error){if(fresh&&/^22|^23|^40|^42/.test(error.code))await cleanup([fresh]);return {ok:false,message:error.code==='23514'?'활성 배너는 최대 3개입니다. 입력값을 확인해 주세요.':'저장하지 못했습니다. 최신 상태를 확인해 주세요.'};}
 if(old&&(remove||fresh||get('remove_image')==='on'))await cleanup([old]);
 revalidatePath('/');revalidatePath('/admin/home/strip-banners');revalidatePath('/admin/audit-logs');return {ok:true,message:'저장했습니다.'};
}
