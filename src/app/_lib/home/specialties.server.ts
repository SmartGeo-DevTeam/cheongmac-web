import 'server-only';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { HomeSpecialty } from '@/app/_types/home/specialty';
export async function getHomeSpecialties():Promise<HomeSpecialty[]> {
 try {const {data,error}=await createMemberClient().from('specialties').select('id,name,href,image_asset_path').eq('show_on_home',true).order('home_order').order('id');if(error)throw error;
 return (data??[]).filter(r=>/^\/(vascular|general)\/[a-z0-9/-]+$/.test(r.href)&&/^specialties\/home\/[0-9a-f-]{36}\.webp$/.test(r.image_asset_path??'')).map(r=>({id:r.id,title:r.name,href:r.href,imageSrc:`/api/resources/${r.image_asset_path}`,alt:r.name}));
 }catch{console.error('Home specialties query failed');return [];}
}
