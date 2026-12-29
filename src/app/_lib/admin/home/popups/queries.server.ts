import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { HomePopup } from '@/app/_types/admin/home-popup';
export async function listPopups() {
  await requireAdmin();
  const { data, error } = await createMemberClient().from('home_cover_popups').select('*').order('sort_order').order('id');
  if (error) throw new Error('팝업 목록을 불러오지 못했습니다.');
  return data as HomePopup[];
}

export async function popupEnabled(){
 const {data,error}=await createMemberClient().from('home_popup_settings').select('enabled').eq('id',1).single();
 if(error)console.error('Popup setting unavailable',error.code);
 return data?.enabled===true;
}
