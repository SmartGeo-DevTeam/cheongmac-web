import 'server-only';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
export type AuditRow = {source:string;id:number;actor_user_id:string|null;actor_email:string|null;entity:string;entity_id:string;action:string;before_data:Record<string,unknown>|null;after_data:Record<string,unknown>|null;created_at:string};
export async function listAuditHistory(page:number, filters:{q:string;from:string;to:string;target:string}) {
 const actor=await requireAdmin('super_admin');
 const {data,error}=await createMemberClient().rpc('admin_search_audit_history_v3',{p_actor:actor.id,p_page:page,p_email:filters.q,p_from:filters.from||null,p_to:filters.to||null,p_target:filters.target||null});
 if(error || !data) throw new Error('변경 히스토리를 조회하지 못했습니다.');
 return data as {total:number;page:number;rows:AuditRow[];targets:string[];actors:string[]};
}
