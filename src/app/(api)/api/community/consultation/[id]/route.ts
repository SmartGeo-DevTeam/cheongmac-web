import {viewer} from '@/app/_lib/community/consultation/queries.server';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {resourceError,serveImage} from '@/app/_lib/resources/image.server';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[1-9][0-9]{0,9}$/.test(id))return resourceError(404);
 const {uid,doctor}=await viewer();
 const {data:r}=await createMemberClient().from('medical_consultations').select('owner_id,doctor_id,attachment').eq('id',id).eq('is_demo',false).maybeSingle();
 if(!r||!(uid&&r.owner_id===uid||doctor&&r.doctor_id===doctor.id||(await checkAdminAccess()).ok)||!/^consultations\/[a-f0-9-]{36}\.webp$/.test(r.attachment))return resourceError(404);
 const res=await serveImage(r.attachment,false);
 if(!res.ok)return resourceError(404);
 return new Response(res.body,{headers:{'Cache-Control':'private, no-store','Content-Type':'image/webp'}});
}
