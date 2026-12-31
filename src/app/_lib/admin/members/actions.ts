'use server';
import { getGoogleAdminIdentity } from '@/app/_lib/auth/admin-google.server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from './privileged.server';
import { revalidatePath } from 'next/cache';
export async function changeMemberRole(id: string, grant: boolean): Promise<{ ok: boolean; message?: string }> {
  const access = await checkAdminAccess('super_admin');
  if (!access.ok || typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || typeof grant !== 'boolean' || id === access.admin.id) return { ok: false, message: '권한 변경이 허용되지 않습니다.' };
  try {
    const { error } = await createMemberClient().rpc('admin_change_member_role', { p_actor: access.admin.id, p_target: id, p_grant: grant });
    if (error) return { ok: false, message: '권한을 변경하지 못했습니다. 목록을 새로고침해 주세요.' };
  } catch { return { ok: false, message: '권한 변경 요청에 실패했습니다.' }; }
  revalidatePath('/admin/members/admins');
  return { ok: true };
}

export async function saveAccountName(form: FormData) {
  const access = await checkAdminAccess('super_admin');
  if (!access.ok) return {ok:false,message:'최고 관리자만 수정할 수 있습니다.'};
  const name=String(form.get('name')??'').trim();
  if(name.length>60)return {ok:false,message:'이름은 60자 이내로 입력하세요.'};
  const {error}=await createMemberClient().rpc('admin_edit_account_name',{
    p_actor:access.admin.id,p_target:String(form.get('id')),p_name:name,p_version:String(form.get('updated_at'))
  });
  if(error)return {ok:false,message:'저장하지 못했습니다. 목록을 새로고침해 주세요.'};
  revalidatePath('/admin/members/admins');
  return {ok:true,message:'저장했습니다.'};
}

export async function requestAccess() {
  const access=await checkAdminAccess();
  if(access.ok||access.status!==403)return false;
  const identity=await getGoogleAdminIdentity();
  if(!identity)return false;
  const {data,error}=await createMemberClient().rpc('admin_request_access',{p_actor:identity.id,p_submit:true});
  if(error||data!=='pending')return false;
  revalidatePath('/admin/members/admins');
  revalidatePath('/admin/forbidden');
  return true;
}
