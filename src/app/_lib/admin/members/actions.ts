'use server';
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
  revalidatePath('/admin/members/users');
  return { ok: true };
}
