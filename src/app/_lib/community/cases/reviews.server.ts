import 'server-only';
import { cache } from 'react';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { signedIn } from '@/app/_lib/auth/member.server';
import type { CasePost } from '@/app/_data/community/cases/cases';
import { getMedicalFields } from '@/app/_lib/navigation/navigation.server';
import { fieldId } from '@/app/_lib/navigation/medical-fields';
import { maskPatientName } from '@/app/_lib/community/cases/mask-name';
import type { Review } from '@/app/_lib/admin/common/patient-reviews/model';

export const noImage = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450"><rect width="600" height="450" fill="#f0f3f2"/><text x="300" y="225" text-anchor="middle" fill="#82908b" font-family="sans-serif" font-size="24">NO IMAGE</text></svg>');
const url = (path?: string | null) => path ? '/api/resources/' + path : undefined;
type Row = Omit<Review,'specialty'|'patient_review_diagnoses'|'patient_review_terms'|'patient_review_doctors'> & { specialty: {name:string;code:string} | null; is_demo:boolean; patient_review_diagnoses:{specialty_id:string;position:number;specialties:{name:string}|null}[]; patient_review_terms:{position:number;review_terms:{kind:string;name:string}|null}[]; patient_review_doctors:{doctors:{name:string;status:string}|null}[] };
function plain(body:unknown):string {
  const node=body as {root?:unknown;type?:string;text?:string;children?:unknown[]}|null;
  if (!node) return '';
  if(node.root) return plain(node.root);
  if(typeof node.text==='string') return node.text;
  if(node.type==='linebreak') return '\n';
  return (node.children??[]).map(plain).join(node.type==='root'?'\n\n':'');
}
const rows = cache(async (preview=false) => {
  const db=createMemberClient(), result:Row[]=[];
  for(let start=0;;start+=100){
    let q=db.from('patient_reviews').select((preview?'id,title,quote,display_name,age,gender,treatment,is_demo,before_path,after_path':'*')+',specialty:specialties!reviews_specialty_fk(name,code),patient_review_doctors(doctors(name,status)),patient_review_diagnoses(specialty_id,position,specialties(name)),patient_review_terms(position,review_terms(kind,name))').eq('is_published',true);
    const {data,error}=await q.order('is_demo').order('review_date',{ascending:false}).order('id').range(start,start+99);
    if(error){ console.error('Published reviews query failed',error.code);return []; }
    result.push(...data as unknown as Row[]);if(data.length<100)return result;
  }
});
function map(r:Row, available:Set<string>) {
  const category=r.specialty?fieldId(r.specialty.code):'other';
  const diagnosis=r.patient_review_diagnoses.slice().sort((a,b)=>a.position-b.position).map(d=>d.specialties?.name).filter(Boolean).join(', ');
  const treatment=r.patient_review_terms.filter(t=>t.review_terms?.kind==='treatment').sort((a,b)=>a.position-b.position).map(t=>t.review_terms?.name).filter(Boolean).join(', ') || r.treatment || undefined;
  const base={id:r.id,category:available.has(category)?category:'other', title:r.is_demo && !r.title.startsWith('[예시]')?'[예시] '+r.title:r.title, description:r.is_demo?'화면 확인용 가상 데이터입니다. 실제 치료 사례가 아닙니다.':r.summary??'',date:r.review_date,patient:r.is_demo?undefined:maskPatientName(r.display_name),age:r.is_demo?undefined:r.age??undefined,sex:!r.is_demo&&(r.gender==='남성'||r.gender==='여성')?(r.gender as '남성'|'여성'):undefined,diagnosis:diagnosis||undefined,treatmentInfo:treatment,beforeTreatment:r.prior_treatment??undefined};
  const body=plain(r.body);
  const post:CasePost = r.kind==='interviews'?{...base,kind:'interviews',youtubeId:r.youtube_id??undefined,interviewBody:body}:r.kind==='reviews'?{...base,kind:'reviews',image:url(r.image_path)??noImage,imageAlt:'후기 대표 이미지',reviewBody:body}:{...base,kind:'before-after',image:url(r.before_path??r.image_path)??noImage,imageAlt:'치료 전 이미지',afterImage:url(r.after_path)??noImage,loginRequired:false};
  return {post, demo:r.is_demo, quote:r.quote, keywords:r.keywords, before:url(r.before_path??r.image_path),after:url(r.after_path),diagnosticBefore:url(r.diagnostic_before_path),diagnosticAfter:url(r.diagnostic_after_path),afterTreatment:r.after_treatment??'', doctors:r.patient_review_doctors.filter(d=>d.doctors?.status==='active').map(d=>d.doctors?.name).filter(Boolean).join(', '),body:r.body};
}
export async function getMemberReviews() {
  if(!await signedIn()) return [];
  const {categories}=await getMedicalFields();
  const available=new Set(categories.map(c=>c.id));
  return (await rows()).map(r=>map(r,available));
}
async function featuredReviews() {
  const [{fields}, previews] = await Promise.all([getMedicalFields(), rows(true)]);
  const available=new Set(fields.filter(f=>f.leaf||f.id==='dialysis-access').map(f=>f.id));
  const selected=new Map<string,Row>();
  for(const row of previews){
    if(!row.specialty)continue;
    const key=fieldId(row.specialty.code);
    if(available.has(key)&&!selected.has(key))selected.set(key,row);
  }
  return selected;
}

export async function homePhotoPath(id:string,phase:'before'|'after'){
  const row=Array.from((await featuredReviews()).values()).find(r=>r.id===id);
  return phase==='before'?row?.before_path:row?.after_path;
}

export async function getHomeReviewData() {
  const [member,featured]=await Promise.all([signedIn(),featuredReviews()]);
  const available=new Set(featured.keys());
  const cards=Array.from(featured,([category,row])=>{
    const {post,demo,quote,doctors}=map(row,available);
    const preview='/api/home/review-preview/'+row.id+'/';
    return {category,id:row.id,demo,quote,title:post.title,doctors,patient:post.patient,
      age:post.age,sex:post.sex,treatment:post.treatmentInfo,
      before:row.before_path?preview+'before':undefined,
      after:row.after_path?(member?url(row.after_path):preview+'after'):undefined};
  });
  if(!member)return {member,cards,motion:[]};
  const {data,error}=await createMemberClient().from('patient_reviews').select('id,motion_path,title,keywords').eq('is_published',true).not('home_motion_order','is',null).not('motion_path','is',null).order('home_motion_order').limit(100);
  if(error)console.error('Home review media query failed',error.code);
  const motion=(data??[]).map(r=>({id:r.id,image:url(r.motion_path)!,title:r.title,keywords:r.keywords as string[]}));
  return {member,cards,motion};
}

export async function getDoctorReviews(doctorId:string){
  if(!await signedIn())return null;
  const db=createMemberClient();
  type Preview=Pick<Row,'id'|'display_name'|'age'|'gender'|'treatment'|'is_demo'|'image_path'|'before_path'|'motion_path'|'patient_review_terms'>;
  const sample:Preview[]=[];
  let seen=0;
  for(let start=0;;start+=100){
    const {data,error}=await db.from('patient_reviews')
      .select('id,display_name,age,gender,treatment,is_demo,image_path,before_path,motion_path,patient_review_doctors!inner(doctor_id),patient_review_terms(position,review_terms(kind,name))')
      .eq('patient_review_doctors.doctor_id',doctorId).eq('is_published',true)
      .order('id').range(start,start+99);
    if(error){console.error('Doctor reviews query failed',error.code);return [];}
    for(const row of data as unknown as Preview[]){
      const index=seen<8?seen:Math.floor(Math.random()*(seen+1));
      if(index<8)sample[index]=row;
      seen++;
    }
    if(data.length<100)break;
  }
  for(let i=sample.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [sample[i],sample[j]]=[sample[j],sample[i]];
  }
  return sample.map(r=>({
    id:r.id,demo:r.is_demo,name:r.is_demo?'예시':maskPatientName(r.display_name),
    info:r.is_demo?'':[r.age==null?'':r.age+'세',r.gender].filter(Boolean).join(' · '),
    treatment:r.patient_review_terms.filter(t=>t.review_terms?.kind==='treatment').sort((a,b)=>a.position-b.position).map(t=>t.review_terms?.name).filter(Boolean).join(', ')||r.treatment||'—',
    image:url(r.image_path??r.before_path??r.motion_path)??noImage
  }));
}
