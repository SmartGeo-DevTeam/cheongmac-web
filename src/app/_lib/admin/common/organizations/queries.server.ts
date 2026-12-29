import 'server-only';
import {cache} from 'react';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import type {PartnerItem} from '@/app/_types/guide/partner';
import {asset,type Organization} from './model';

const read=cache(async(press:boolean)=>{
 const db=createMemberClient(), result:Organization[]=[];
 for(let start=0;;start+=100){
  const query=db.from('common_organizations').select('*');
  const {data,error}=await (press?query.eq('kind','press'):query.neq('kind','press'))
    .order(press?'name':'created_at').order('id').range(start,start+99);
  if(error)throw Error('공통 데이터 조회 실패. SQL 049 적용 상태를 확인해 주세요.');
  result.push(...data);
  if(data.length<100)return result;
 }
});
export async function listOrganizations(press:boolean){
 await requireAdmin();
 return read(press);
}
export async function getPartners():Promise<PartnerItem[]>{
 return (await read(false)).map(r=>({
  id:r.id,name:r.name,category:r.kind,
  imageSrc:asset(r.logo_path)??'',photo:asset(r.photo_path),description:r.description,
  keywords:r.tags,phone:r.phone,websiteHref:r.website??undefined
 }));
}

export async function partnerKinds(){
 const {data,error}=await createMemberClient().from('organization_kinds')
  .select('code,name,color,created_at,updated_at').neq('code','press').order('created_at').order('code');
 if(error)throw Error('의료협약병원 구분을 불러오지 못했습니다.');
 return data as import('./model').PartnerKind[];
}
