'use server';
import {revalidatePath} from 'next/cache';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {deleteManagedImage} from '@/app/_lib/azure/blob.server';
export async function manageFeedback(id:string,version:string,form:FormData|null){
 const auth=await checkAdminAccess();
 const fail=(message:string)=>({ok:false,message});
 if(!auth.ok)return fail('관리자 권한이 필요합니다.');
 const db=createMemberClient(),remove=form===null;
 const get=(key:string)=>String(form?.get(key)??'').trim();
 const op=get('op');
 if(!remove&&!['edit','publish','hide'].includes(op))return fail('요청을 확인하세요.');
 const payload={op,title:get('title'),content:get('content')};
 if(op==='edit'&&(!payload.title||payload.title.length>120||!payload.content||payload.content.length>2000))return fail('제목과 내용을 확인하세요.');
 const file=remove?await db.from('community_feedback').select('attachment').eq('id',id).eq('updated_at',version).single():null;
 if(file?.error)return fail('접수 정보가 변경되었습니다.');
 const {error}=await db.rpc('admin_feedback_write',{p_actor:auth.admin.id,p_id:id,p_version:version,p_delete:remove,p_data:payload});
 if(error)return fail('저장하지 못했습니다. 최신 상태와 공개 동의를 확인하세요.');
 let message=remove?'삭제했습니다.':'저장했습니다.';
 if(file?.data?.attachment)try{await deleteManagedImage(file.data.attachment,['feedback'])}catch{message='접수 글은 삭제했으나 첨부파일 정리가 필요합니다.'}
 revalidatePath('/admin/common/feedback');revalidatePath('/community/feedback');
 return {ok:true,message};
}

export async function saveCategory(code:string,version:string,form:FormData){
 const auth=await checkAdminAccess();
 if(!auth.ok)return {ok:false,message:'관리자 권한이 필요합니다.'};
 const {error}=await createMemberClient().rpc('admin_feedback_category',{
  p_actor:auth.admin.id,p_code:code,p_version:version,p_name:String(form.get('name')??'').trim(),p_color:String(form.get('color')??'')
 });
 if(error)return {ok:false,message:error.code==='23505'?'중복된 이름입니다.':'분류명과 색상 또는 변경된 상태를 확인하세요.'};
 revalidatePath('/admin/common/feedback');revalidatePath('/community/feedback','layout');
 return {ok:true,message:'분류를 저장했습니다.'};
}
