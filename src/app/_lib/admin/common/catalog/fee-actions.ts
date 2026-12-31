'use server';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {revalidatePath} from 'next/cache';

export async function updateFeeOrder(scope:string,id:string,version:string,direction:number,neighbor?:string,stamp?:string,color?:string){
 const access=await checkAdminAccess();
 if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const {error}=await createMemberClient().rpc('admin_fee_order',{
  actor:access.admin.id,scope_id:scope,item:id,stamp:version,step_by:direction,
  neighbor:neighbor??null,neighbor_stamp:stamp??null,tint:color??null,
 });
 if(error)return {ok:false,message:error.code==='40001'?'목록이 변경되었습니다. 새로고침 후 다시 시도하세요.':'변경하지 못했습니다.'};
 revalidatePath('/non-covered-fees');
 revalidatePath('/admin/common/non-covered-fees');
 return {ok:true,message:'저장했습니다.'};
}
