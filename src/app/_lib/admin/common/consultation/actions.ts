'use server';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {viewer} from '@/app/_lib/community/consultation/queries.server';
import {parseBody} from '../parse-editor';
import {revalidatePath} from 'next/cache';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';

const fail=(message:string)=>({ok:false,message});
export async function linkDoctor(account:string,prior:string|null,doctor:string|null){
 const access=await checkAdminAccess('super_admin');
 if(!access.ok)return fail('최고 관리자만 변경할 수 있습니다.');
 const {error}=await createMemberClient().rpc('link_clinician',{actor:access.admin.id,account,doctor,prior});
 if(error)return fail(error.code==='23505'?'다른 계정에 연결된 의료진입니다.':'권한을 저장하지 못했습니다. 새로고침해 주세요.');
 revalidatePath('/admin/members/users');revalidatePath('/admin/members/admins');revalidatePath('/admin/common/consultation');
 return {ok:true,message:'저장했습니다.'};
}
export async function changeQuestion(cid:number,version_at:string,op:'assign'|'hide'|'show'|'delete',doctor:string|null=null){
 const access=await checkAdminAccess();
 if(!access.ok||!['assign','hide','show','delete'].includes(op))return fail('권한이 없습니다.');
 const db=createMemberClient();
 const file=op==='delete'?await db.from('medical_consultations').select('attachment').eq('id',cid).eq('updated_at',version_at).maybeSingle():null;
 if(file?.error)return fail('첨부 조회 실패');
 const {error}=await db.rpc('consultation_write',{actor:access.admin.id,cid,version_at,op,doctor,body:null});
 if(error)return fail('변경할 수 없습니다. 담당 의료진과 최신 상태를 확인하세요.');
 if(file?.data?.attachment)await cleanupUnreferencedImages([file.data.attachment],async p=>{
  const {data,error}=await db.from('medical_consultations').select('id').eq('attachment',p).limit(1);
  return !!error||!!data?.length;
 },['consultations']);
 revalidatePath('/admin/common/consultation');revalidatePath('/community/consultation','layout');
 return {ok:true,message:'반영했습니다.'};
}
export async function reply(cid:number,version_at:string,form:FormData){
 const {uid,doctor}=await viewer();
 if(!uid||!doctor)return fail('의료진 계정으로 로그인해 주세요.');
 return saveAnswer(uid,cid,version_at,form);
}
export async function adminReply(cid:number,version_at:string,form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return fail('관리자 권한이 필요합니다.');
 return saveAnswer(access.admin.id,cid,version_at,form);
}
async function saveAnswer(uid:string,cid:number,version_at:string,form:FormData){
 const body=parseBody(String(form.get('body')??''));
 if(body&&JSON.stringify(body).includes('"type":"image"'))return fail('답변에는 환자 사진을 삽입할 수 없습니다.');
 if(!body)return fail('답변 내용과 용량을 확인해 주세요.');
 const {error}=await createMemberClient().rpc('consultation_write',{actor:uid,cid,version_at,op:'reply',doctor:null,body});
 if(error)return fail('담당자나 상담 내용이 변경됐습니다. 새로고침해 주세요.');
 revalidatePath('/community/consultation','layout');revalidatePath('/admin/common/consultation');
 return {ok:true,message:'답변을 저장했습니다.'};
}

export async function findClinicians(email:string){
 const auth=await checkAdminAccess('super_admin');
 if(!auth.ok||typeof email!=='string'||email.length>320)return null;
 const {data,error}=await createMemberClient().rpc('clinician_members',{p_actor:auth.admin.id,p_email:email.trim()});
 if(error)return null;
 return data as {account:string;mail:string|null;linked:string|null}[];
}
