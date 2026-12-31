import 'server-only';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
export type DoctorChoice={status?:string;id:string;name:string;user_id?:string};
export async function clinicianChoices(superOnly=false){
 await requireAdmin(superOnly?'super_admin':undefined);
 const db=createMemberClient();
 const [links,doctors]=await Promise.all([db.from('clinician_accounts').select('user_id,doctor_id'),db.from('doctors').select('id,name,status').order('name')]);
 if(links.error||doctors.error)throw Error('의료진 연결 조회 실패');
 return doctors.data.map(d=>({...d,user_id:links.data.find(l=>l.doctor_id===d.id)?.user_id})).filter(d=>superOnly?d.status==='active'||d.user_id:d.status==='active'&&d.user_id);
}
export type Row={id:number;title:string;author:string;created_at:string;updated_at:string;is_public:boolean;public_consent:boolean;is_demo:boolean;doctor_id:string|null;answered_at:string|null;specialties:{name:string}|null;doctors:{name:string}|null};
export async function adminQuestions(){
 await requireAdmin();
 const rows:Row[]=[],db=createMemberClient();
 for(let i=0;;i+=100){
  const {data,error}=await db.from('medical_consultations').select('id,title,author,created_at,updated_at,is_public,public_consent,is_demo,doctor_id,answered_at,specialties(name),doctors(name)').order('created_at',{ascending:false}).order('id',{ascending:false}).range(i,i+99);
  if(error)throw Error('상담 조회 실패');
  rows.push(...data as unknown as Row[]);
  if(data.length<100)return rows;
 }
}
export async function adminDetail(id:number){
 const admin=await requireAdmin();
 const {data,error}=await createMemberClient().from('medical_consultations').select('*').eq('id',id).maybeSingle();
 if(error)throw Error('상담 조회 실패');
 if(!data)return null;
 let responder:string|null=null;
 if(data.doctor_id&&!data.is_demo&&(!data.answer||data.answered_by===admin.id)){
  const {data:link,error:linkError}=await createMemberClient().from('clinician_accounts').select('doctor_id').eq('user_id',admin.id).eq('doctor_id',data.doctor_id).maybeSingle();
  if(linkError)throw Error('의료진 권한 조회 실패');
  if(link){
   const {data:doctor}=await createMemberClient().from('doctors').select('name').eq('id',link.doctor_id).eq('status','active').maybeSingle();
   responder=doctor?.name??null;
  }
 }
 return {...data,responder};
}
