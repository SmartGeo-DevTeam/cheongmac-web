import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { ManagedCareerItem } from '@/app/_types/admin/career-item';
export async function listCareerItems():Promise<ManagedCareerItem[]>{
 await requireAdmin();const client=createMemberClient();const rows:ManagedCareerItem[]=[];
 for(let offset=0;;offset+=100){const {data,error}=await client.from('career_items').select('id,content,created_at,updated_at,doctor_careers(doctor_id)').order('content').order('id').range(offset,offset+99);if(error)throw new Error('약력 조회 실패');for(const row of data){const {doctor_careers,...item}=row;rows.push({...item,doctorIds:[...new Set<string>(doctor_careers.map((c:{doctor_id:string})=>c.doctor_id))],doctorCount:new Set(doctor_careers.map((c:{doctor_id:string})=>c.doctor_id)).size} as ManagedCareerItem);}if(data.length<100)return rows;}
}
