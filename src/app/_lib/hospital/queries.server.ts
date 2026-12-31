import 'server-only';
import {cache} from 'react';
import {connection} from 'next/server';
import {unstable_cache} from 'next/cache';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import type {Info,Entry,Tour} from './model';

export async function readInfo():Promise<Entry<Info>>{
 await connection();
 const {data,error}=await createMemberClient().from('hospital_directory').select('id,created_at,updated_at,parent_id,payload').eq('id','main').single();
 if(error)throw Error('병원 정보 조회 실패. SQL 059를 확인하세요.');
 return data;
}
const cachedInfo=unstable_cache(async()=>{
 const {data,error}=await createMemberClient().from('hospital_directory').select('payload').eq('id','main').single();
 if(error)throw Error('병원 정보 조회 실패');
 return data.payload as Info;
},['hospital-info-v1'],{tags:['hospital-info'],revalidate:300});
export const hospital=cache(async()=>{
 await connection();
 try{return await cachedInfo()}catch{
  console.error('병원 정보 조회 실패. SQL 059를 확인하세요.');
  return (await import('@/app/_data/site/hospital-defaults')).hospitalDefaults as Info;
 }
});
export const tour=cache(async():Promise<Tour>=>{
 await connection();
 const db=createMemberClient(),all=[];
 for(let start=0;;start+=100){
  const {data,error}=await db.from('hospital_directory').select('id,board,parent_id,payload,created_at,updated_at')
   .in('board',['floors','facilities','facility-types']).order('board').order('sort_order').range(start,start+99);
  if(error)throw Error('시설 정보 조회 실패. SQL 059를 확인하세요.');
  all.push(...data);
  if(data.length<100)break;
 }
 return {types:all.filter(x=>x.board==='facility-types'),floors:all.filter(x=>x.board==='floors'),facilities:all.filter(x=>x.board==='facilities')};
});
export async function publicFacilities(){
 const {floors,facilities,types}=await tour();
 return {facilityCategories:[{id:"all",label:"전체"},...types.map(t=>({id:t.id,label:t.payload.name}))],facilities:facilities.map(({id,parent_id,payload})=>{
  const floor=floors.find(f=>f.id===parent_id)!.payload;
  return {...payload,id,floor:{code:floor.floor,label:floor.label}};
 })};
}
