import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { SmallBanner } from './model';
export async function listSmallBanners(){
 await requireAdmin();
 const result:SmallBanner[]=[];
 for(let i=0;;i+=100){
  const {data,error}=await createMemberClient().from('home_small_banners').select('*').order('sort_order').order('id').range(i,i+99);
  if(error)throw Error('띠배너 목록을 불러오지 못했습니다. SQL 044 적용 상태를 확인해 주세요.');
  result.push(...data as SmallBanner[]);if(data.length<100)return result;
 }
}
export async function getHomeSmallBanners(){
 try{
  const {data,error}=await createMemberClient().from('home_small_banners').select('id,title,background_color,image_path,link_label,link_url').eq('is_active',true).order('sort_order').order('id').limit(3);
  if(error)throw error;
  return data as Pick<SmallBanner,'id'|'title'|'background_color'|'image_path'|'link_label'|'link_url'>[];
 }catch{console.error('Small banners query failed');return [];}
}
