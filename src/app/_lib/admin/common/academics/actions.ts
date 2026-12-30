'use server';
import {revalidatePath} from 'next/cache';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';
import {isRegisteredImage} from '@/app/_lib/resources/publication.server';

const cleanup=(path:string)=>cleanupUnreferencedImages([path],p=>isRegisteredImage(p,false),['academics']);
const fail=(message:string)=>({ok:false,message});
export async function saveAcademic(form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return fail('권한이 없습니다.');
 const get=(key:string)=>String(form.get(key)??'').trim();
 const section=get('section'),operation=get('operation'),id=get('id')||null,version=get('updated_at')||null;
 if(!['collaboration','conferences'].includes(section)||!['save','delete','up','down'].includes(operation)||
   !!id!==!!version||(!id&&operation!=='save'))return fail('요청 내용을 확인해 주세요.');
 const db=createMemberClient();
 let old:string|null=null,fresh:string|null=null;
 if(id){
  const {data,error}=await db.from('academic_posts').select('image_path').eq('id',id).eq('section',section).eq('updated_at',version).maybeSingle();
  if(error||!data)return fail('변경된 자료입니다. 새로고침해 주세요.');
  old=data.image_path;
 }
 const is_hero=get('is_hero')==='on', title=get('title'),description=get('description'),event_date=get('event_date')||null;
 if(operation==='save'){
  if(!title||!description||(!id&&!event_date))return fail('제목, 내용, 일자를 확인해 주세요.');
  const file=form.get('image');
  if(file instanceof File&&file.size){
   try{fresh=(await uploadManagedImage('academics',file,'still')).path;}
   catch{return fail('이미지 형식 및 용량을 확인해 주세요.');}
  }
 }
 if(operation==='save'&&(section==='collaboration'||is_hero)&&!fresh&&!old)return fail('상단 노출에는 이미지가 필요합니다. 수정에서 등록해 주세요.');
 const {error}=await db.rpc('admin_academic_post',{
  p_actor:access.admin.id,p_id:id,p_version:version,p_section:section,p_operation:operation,
  p_data:{title,description,event_date,organization:get('organization'),speaker_id:get('speaker_id')==='legacy'?null:get('speaker_id')||null,keep_speaker:get('speaker_id')==='legacy',neighbor:get('neighbor'),neighbor_version:get('neighbor_version'),award:get('award'),alt:get('alt'),is_hero,image_path:fresh||old}
 });
 if(error){
  if(fresh&&/^(22|23|40|42)/.test(error.code))await cleanup(fresh);
  return fail(error.code==='40001'?'다른 변경 사항이 있습니다. 새로고침해 주세요.':'저장하지 못했습니다. 입력값을 확인해 주세요.');
 }
 if(old&&(operation==='delete'||fresh))await cleanup(old);
 for(const path of ['/admin/common/'+section,'/academics/'+section,'/admin/audit-logs'])revalidatePath(path);
 return {ok:true,message:'저장했습니다.'};
}
