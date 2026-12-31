import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {feedbackKinds} from '@/app/_lib/admin/common/feedback/queries.server';
import Manager from '@/app/_ui/admin/common/feedback/manager';
export default async function Page(){
 await requireAdmin();
 const db=createMemberClient();
 const {data:doctors,error}=await db.from('doctors').select('id,name,status').order('name');
 if(error)throw Error('의료진 조회 실패');
 const rows=[];
 for(let i=0;;i+=100){
  const {data,error}=await db.from('community_feedback').select('id,category,title,content,name,phone,doctor_id,attachment,consent,published,is_demo,created_at,updated_at').order('created_at',{ascending:false}).order('id').range(i,i+99);
  if(error)throw Error('고객의 소리 조회 실패');
  rows.push(...data.map(r=>({...r,attachment:!!r.attachment})));
  if(data.length<100)break;
 }
 return <Manager kinds={await feedbackKinds()} rows={rows} doctors={doctors}/>;
}
