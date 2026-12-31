import {connection} from 'next/server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import FeedbackOverview from '@/app/_ui/community/feedback/feedback-overview';
export default async function CommunityFeedbackPage() {
 await connection();
 const {data,error}=await createMemberClient().from('community_feedback').select('id,public_title,public_text,is_demo')
  .eq('category','praise').eq('published',true).order('created_at',{ascending:false}).limit(50);
 if(error)throw Error('고객의 소리 조회 실패');
 return <FeedbackOverview feedbacks={data.map(r=>({id:r.id,writer:'익명',title:(r.is_demo?'[예시] ':'')+r.public_title,feedback:r.public_text}))}/>;
}
