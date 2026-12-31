import 'server-only';
import {cache} from 'react';
import {cookies} from 'next/headers';
import {memberClient} from '@/app/_lib/auth/member.server';
import {memberCookie,isMember} from '@/app/_lib/auth/member';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {getPublicDoctors} from '@/app/_lib/clinic/doctors.server';
import {fieldId} from '@/app/_lib/navigation/medical-fields';
import {maskPatientName} from '@/app/_lib/community/cases/mask-name';
import type {ConsultationItem} from '@/app/_data/community/consultation/consultations';

export const memberId=cache(async()=>{
 const jar=await cookies();
 if(!jar.has(memberCookie.name)&&!jar.has(memberCookie.name+'.0'))return null;
 const {data,error}=await (await memberClient()).auth.getUser();
 return !error&&isMember(data.user)?data.user?.id??null:null;
});
const doctors=cache(getPublicDoctors);
export const viewer=cache(async()=>{
 const uid=await memberId();
 if(!uid)return {uid,doctor:null};
 const {data,error}=await createMemberClient().from('clinician_accounts').select('doctor_id').eq('user_id',uid).maybeSingle();
 if(error)throw Error('의료진 권한 확인 실패');
 return {uid,doctor:data?(await doctors()).find(d=>d.id===data.doctor_id)??null:null};
});
export const dateKR=(s:string)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(s));
type Summary={id:number;title:string;created_at:string;is_public:boolean;answered_at:string|null;doctor_id:string|null;specialties:{name:string;code:string}|null};
async function summary(r:Summary):Promise<ConsultationItem>{
 const d=r.answered_at?(await doctors()).find(d=>d.id===r.doctor_id):null;
 return {id:r.id,answeredDate:r.answered_at?dateKR(r.answered_at):undefined,title:r.title,category:r.specialties?fieldId(r.specialties.code):'other',date:dateKR(r.created_at),isPrivate:!r.is_public,question:'',
 doctor:d?{name:[d.name,d.position].filter(Boolean).join(' '),department:'',photo:d.profilePath?'/api/resources/'+d.profilePath:undefined}:undefined};
}
export const consultationList=cache(async(mode:'all'|'mine'|'assigned'|'public',doctorId?:string)=>{
 const {uid,doctor}=mode==='public'?{uid:null,doctor:null}:await viewer();
 if(mode==='assigned'&&!doctor||mode==='mine'&&!uid)return [];
 const db=createMemberClient(),rows:Summary[]=[];
 for(let i=0;;i+=100){
  let q=db.from('medical_consultations').select('id,title,created_at,is_public,answered_at,doctor_id,specialties(name,code)');
  if(mode==='public'||!uid)q=q.eq('is_public',true);
  else if(mode==='assigned')q=q.eq('doctor_id',doctor!.id).eq('is_demo',false);
  else if(mode==='mine')q=q.eq('owner_id',uid);
  else q=q.or('is_public.eq.true,owner_id.eq.'+uid);
  if(doctorId)q=q.eq('doctor_id',doctorId).not('answered_at','is',null);
  const {data,error}=await q.order('created_at',{ascending:false}).order('id',{ascending:false}).range(i,i+99);
  if(error)throw Error('상담 목록 조회 실패');
  rows.push(...data as unknown as Summary[]);
  if(data.length<100)break;
 }
 return Promise.all(rows.map(summary));
});
export async function consultationDetail(id:number){
 const {uid,doctor}=await viewer();
 const db=createMemberClient();
 let q=db.from('medical_consultations').select('id,title,created_at,updated_at,is_public,is_demo,answered_at,answered_by,doctor_id,owner_id,author,question,answer,attachment,specialties(name,code)').eq('id',id);
 if(!uid)q=q.eq('is_public',true);
 else q=q.or('is_public.eq.true,owner_id.eq.'+uid+(doctor?',and(doctor_id.eq.'+doctor.id+',is_demo.eq.false)':''));
 const {data:r,error}=await q.maybeSingle();
 if(error)throw Error('상담 조회 실패');
 if(!r)return null;
 const assigned=doctor&&doctor.id===r.doctor_id&&!r.is_demo;
 const canReply=assigned&&(!r.answer||r.answered_by===uid);
 return {...await summary(r as unknown as Summary),author:maskPatientName(r.author),body:r.question as object,
  reply:r.answer as object|null,answered:r.answered_at?dateKR(r.answered_at):null,demo:r.is_demo as boolean,
  imageSrc:r.is_demo?r.attachment:r.attachment&&(assigned||uid&&uid===r.owner_id)?'/api/community/consultation/'+id:undefined,
  responder:canReply?{name:doctor!.name,version:String(r.updated_at)}:null};
}
