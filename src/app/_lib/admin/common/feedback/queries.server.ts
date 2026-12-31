import 'server-only';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
export type Kind={code:'praise'|'suggestion'|'complaint';name:string;color:string;updated_at:string};
export async function feedbackKinds(){
 const {data,error}=await createMemberClient().from('feedback_categories').select('code,name,color,updated_at');
 if(error||data.length!==3)throw Error('고객의 소리 분류 조회 실패. SQL 061을 확인하세요.');
 const order=['praise','suggestion','complaint'];
 return (data as Kind[]).sort((a,b)=>order.indexOf(a.code)-order.indexOf(b.code));
}
