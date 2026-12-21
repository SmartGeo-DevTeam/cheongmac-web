import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from './privileged.server';
import type { MemberKind, MemberPage } from '@/app/_types/admin/member';
export async function listMembers(kind: MemberKind, page: number, focus: string | null, query: string): Promise<MemberPage> {
  const actor = await requireAdmin('super_admin');
  const { data, error } = await createMemberClient().rpc('admin_search_members', { p_actor: actor.id, p_admins: kind === 'admins', p_page: page, p_focus: focus, p_query: query });
  if (error || !data) throw new Error('회원 목록을 조회하지 못했습니다.');
  return data as MemberPage;
}
