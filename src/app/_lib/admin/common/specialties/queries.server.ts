import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { Specialty } from '@/app/_types/admin/specialty';
export async function listSpecialties(): Promise<Specialty[]> {
  await requireAdmin();
  const { data, error } = await createMemberClient().from('specialties').select('*').order('navigation_order').order('id');
  if (error) throw new Error('진료분야 목록을 불러오지 못했습니다.');
  return data as Specialty[];
}
