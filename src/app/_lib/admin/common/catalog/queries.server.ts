import 'server-only';
import {cache} from 'react';
import {connection} from 'next/server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import type {EquipmentType} from '@/app/_data/about/equipment/equipment';
import type {NonCoveredFee} from '@/app/_types/non-covered-fees/fee';
import {feeGroups,type Kind,type Entry} from './model';

export const catalog=cache(async(kind:Kind)=>{
 await connection();
 const db=createMemberClient(),rows:Entry[]=[];
 for(let i=0;;i+=100){
  const {data,error}=await db.from('hospital_catalog').select('id,section,sort_order,created_at,updated_at,payload').eq('kind',kind).order('sort_order').order('id').range(i,i+99);
  if(error)throw Error('장비·비급여 자료 조회 실패. SQL 056 적용 여부를 확인하세요.');
  rows.push(...data);
  if(data.length<100)return rows;
 }
});
export async function equipmentList(){return (await catalog('equipment')).map(row=>row.payload as EquipmentType)}

export async function feeCatalog(){
 const [rows,{data,error}]=await Promise.all([
  catalog('non-covered-fees'),
  createMemberClient().from('fee_sections').select('id,color,updated_at').order('sort_order'),
 ]);
 if(error||data?.length!==5)throw Error('비급여 분류 조회 실패. SQL 058 적용 여부를 확인하세요.');
 const labels=new Map(feeGroups.map(([id,label])=>[id,label]));
 const sections=[{id:'room',color:'#374151',updated_at:''},...data as {id:string;color:string;updated_at:string}[]];
 return sections.map(section=>({
  ...section,name:labels.get(section.id)!,
  rows:rows.filter(row=>row.section===section.id).map(row=>({...row,payload:row.payload as NonCoveredFee})),
 }));
}

export async function feeList(){
 const sections=await feeCatalog();
 return sections.filter(s=>s.rows.length).map(s=>({
  id:s.id,title:s.id==='room'?undefined:s.name,rows:s.rows.map(row=>row.payload),
 }));
}
