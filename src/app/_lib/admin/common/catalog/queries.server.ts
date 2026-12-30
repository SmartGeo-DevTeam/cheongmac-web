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
export async function feeList(){
 const rows=await catalog('non-covered-fees');
 return feeGroups.map(([id,title])=>({id,title:id==='room'?undefined:title,rows:rows.filter(r=>r.section===id).map(r=>r.payload as NonCoveredFee)})).filter(g=>g.rows.length);
}
