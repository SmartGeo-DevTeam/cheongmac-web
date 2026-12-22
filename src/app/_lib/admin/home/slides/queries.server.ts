import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { HomeSlide } from '@/app/_types/admin/home-slide';
export async function listSlides() {
  await requireAdmin();
  const { data, error } = await createMemberClient().from('home_hero_slides').select('*').order('sort_order').order('id');
  if (error) throw new Error('슬라이드 목록을 불러오지 못했습니다.');
  return data as HomeSlide[];
}
