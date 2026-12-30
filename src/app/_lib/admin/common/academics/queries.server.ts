import 'server-only';
import {connection} from 'next/server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import type {ConferenceYearType} from '@/app/_data/academics/conferences/conference-years';
import {imageUrl,type Section,type AcademicPost} from './model';

async function records(section:Section){
 await connection();
 const db=createMemberClient(),rows:AcademicPost[]=[];
 for(let i=0;;i+=100){
  const {data,error}=await db.from('academic_posts').select('*,doctor:doctors(name)').eq('section',section)
   .order('event_date',{ascending:false,nullsFirst:false}).order('created_at').order('id').range(i,i+99);
  if(error)throw Error('학술 자료 조회 실패. SQL 052 적용 상태를 확인해 주세요.');
  for(const {doctor,...row} of data)rows.push({...row,speaker:doctor?.name??row.speaker});
  if(data.length<100)return rows;
 }
}
export async function adminAcademics(section:Section){
 await requireAdmin();
 return (await records(section)).sort(byRank);
}
function byRank(a:AcademicPost,b:AcademicPost){
 return (a.hero_order??Infinity)-(b.hero_order??Infinity);
}
export async function academicDoctors(){
 await requireAdmin();
 const {data,error}=await createMemberClient().from('doctors').select('id,name').eq('status','active').order('name');
 if(error)throw Error('의료진 조회 실패');
 return data as {id:string;name:string}[];
}
export async function collaborationItems(){
 return (await records('collaboration')).map(r=>({heroOrder:r.hero_order,
  id:r.id,title:r.title,description:r.description,date:r.event_date!.replaceAll('-','.'),
  organization:r.organization,image:imageUrl(r.image_path),alt:r.alt||r.title,isHero:r.is_hero
 }));
}
export async function conferenceItems(){
 const rows=await records('conferences');
 const heroes=rows.filter(r=>r.is_hero).sort(byRank);
 const groups=new Map<number,ConferenceYearType>();
 for(const r of rows){
  if(!r.event_date)continue;
  const year=Number(r.event_date.slice(0,4));
  if(!groups.has(year))groups.set(year,{year,items:[]});
  groups.get(year)!.items.push({
   id:r.id,date:r.event_date.replaceAll('-','.'),title:r.title,speaker:r.speaker,
   description:r.description,award:r.award,image:r.image_path?{src:imageUrl(r.image_path),alt:r.alt||r.title}:undefined
  });
 }
 return {years:[...groups.values()],hero:heroes.map(hero=>({
   title:hero.speaker?'['+hero.title+'] '+hero.speaker:hero.title,award:hero.award,
   topic:hero.description,image:imageUrl(hero.image_path),alt:hero.alt||hero.title
 }))};
}
