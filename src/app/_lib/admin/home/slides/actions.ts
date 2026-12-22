'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { uploadAsset } from '@/app/_lib/azure/blob.server';
import { serveImage } from '@/app/_lib/resources/image.server';
import { revalidatePath } from 'next/cache';
export async function mutateSlide(form: FormData): Promise<{ok:boolean;message?:string}> {
 const access = await checkAdminAccess();
 if (!access.ok) return {ok:false,message:'권한이 없습니다.'};
 const get = (key:string) => String(form.get(key) ?? '').trim();
 const id = get('id'), version = get('updated_at'), operation = get('operation');
 if (!['save','delete'].includes(operation) || (id && !/^[a-zA-Z0-9-]{1,80}$/.test(id)) || (id && !version) || (operation==='delete' && !id)) return {ok:false,message:'잘못된 요청입니다.'};
 let desktop_asset_path='', mobile_asset_path='';
 const client=createMemberClient();
 const uploaded:string[]=[];
 let previous:string[]=[];
 let mutationAttempted=false;
 const cleanup=(paths:string[])=>cleanupUnreferencedImages(paths, async path=>{
   const {count,error}=await client.from('home_hero_slides').select('id',{count:'exact',head:true}).or(`desktop_asset_path.eq.${path},mobile_asset_path.eq.${path}`);
   if(error || count===null) throw new Error('Reference check failed');
   return count>0;
 }, ['home/slides/desktop','home/slides/mobile']);
 const title=get('title'), title_highlight=get('title_highlight'), description_lines=get('description_lines').split(/\r?\n/).map(x=>x.trim()), action_type=get('action_type'), action_label=get('action_label'), link_url=action_type==='macgpt'?null:get('link_url'), is_active=get('is_active')==='on', sort_order=is_active?Number(get('sort_order')):null;
 if(operation==='save' && (![title,title_highlight,action_label].every(x=>x.length>0&&x.length<=120)||description_lines.length>8||description_lines.some(x=>!x||x.length>300)||!['macgpt','link'].includes(action_type)||(action_type==='link'&&(!link_url||!/^\/(?!\/)[^\\\s%]*$/.test(link_url)||link_url.length>500))||(is_active&&(!Number.isInteger(sort_order)||Number(sort_order)<1)))) return {ok:false,message:'입력값을 확인해 주세요.'};
 try {
 if(id){
 const {data,error}=await client.from('home_hero_slides').select('desktop_asset_path,mobile_asset_path').eq('id',id).eq('updated_at',version).maybeSingle();
 if(error||!data)return {ok:false,message:'다른 변경이 있었습니다. 새로고침해 주세요.'};
 desktop_asset_path=data.desktop_asset_path; mobile_asset_path=data.mobile_asset_path; previous=[desktop_asset_path,mobile_asset_path];
 }
 if(operation==='save'){
 for(const kind of ['desktop','mobile'] as const){const file=form.get(`${kind}_file`); if(file instanceof File && file.size>0){const path=await uploadAsset(`home/slides/${kind}`,file,kind==='desktop'?'heroDesktop':'heroMobile');uploaded.push(path);if(kind==='desktop')desktop_asset_path=path;else mobile_asset_path=path;}}
 if(!/^home\/slides\/desktop\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.test(desktop_asset_path)||!/^home\/slides\/mobile\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.test(mobile_asset_path)) return {ok:false,message:'PC 및 모바일 이미지를 선택해 주세요.'};
 }
 if(operation==='save'&&is_active){for(const path of [desktop_asset_path,mobile_asset_path]){const response=await serveImage(path,false);if(!response.ok)return {ok:false,message:'PC 및 모바일 이미지가 준비된 후 활성화할 수 있습니다.'};}}
 mutationAttempted=true;
 const {error}=await client.rpc('admin_mutate_home_slide',{p_actor:access.admin.id,p_id:id||null,p_version:version||null,p_operation:operation,p_data:operation==='delete'?{}:{title,title_highlight,description_lines,desktop_asset_path,mobile_asset_path,action_type,action_label,link_url,is_active,sort_order}});
 if(error)return {ok:false,message:'저장하지 못했습니다. 입력값 또는 다른 변경 여부를 확인해 주세요.'};
 await cleanup(previous.filter(path=>operation==='delete'||![desktop_asset_path,mobile_asset_path].includes(path)));
 }catch{return {ok:false,message:'요청에 실패했습니다.'};}
 finally {if(!mutationAttempted)await cleanup(uploaded);}
 revalidatePath('/admin/home/slides');return {ok:true};
}
