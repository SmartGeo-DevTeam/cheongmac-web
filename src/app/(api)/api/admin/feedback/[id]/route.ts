import {authorizeAdminApi} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {serveImage,resourceError} from '@/app/_lib/resources/image.server';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {response}=await authorizeAdminApi();
 if(response)return response;
 const {data}=await createMemberClient().from('community_feedback').select('attachment').eq('id',(await params).id).maybeSingle();
 if(!data?.attachment||!/^feedback\/[a-f0-9-]{36}\.(webp|gif)$/.test(data.attachment))return resourceError(404);
 const res=await serveImage(data.attachment,false);
 res.headers.set('Cache-Control','private, no-store');
 return res;
}
