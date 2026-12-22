"use server";
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
export async function moveHomeOrder(kind:string,id:string,version:string,other:string,otherVersion:string,direction:number):Promise<{ok:boolean}> {
 const access=await checkAdminAccess(); if(!access.ok||!['popups','slides','specialties'].includes(kind)||![-1,1].includes(direction)||![id,other].every(x=>/^[a-zA-Z0-9-]{1,80}$/.test(x))||!version||!otherVersion)return {ok:false};
 const {error}=await createMemberClient().rpc('admin_move_home_order',{p_actor:access.admin.id,p_kind:kind,p_id:id,p_version:version,p_other:other,p_other_version:otherVersion,p_direction:direction});
 if(error)return {ok:false};revalidatePath('/');revalidatePath(`/admin/home/${kind}`);if(kind==='specialties')revalidatePath('/admin/common/specialties');return {ok:true};
}
