'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
export async function mutatePopup(form: FormData): Promise<{ok:boolean;message?:string}> {
 const access = await checkAdminAccess();
 if (!access.ok) return {ok:false,message:'권한이 없습니다.'};
 const get = (key:string) => String(form.get(key) ?? '').trim();
 const id = get('id'), version = get('updated_at'), operation = get('operation');
 if (!['save','delete'].includes(operation) || (id && !/^[a-zA-Z0-9-]{1,80}$/.test(id)) || (id && !version) || (operation==='delete' && !id)) return {ok:false,message:'잘못된 요청입니다.'};
 const title=get('title'), lines=get('lines').split(/\r?\n/).map(x=>x.trim()), background_color=get('background_color'), icon=get('icon'), link_url=get('link_url'), is_active=form.get('is_active')==='on', sort_order=is_active?Number(get('sort_order')):null;
 if (operation==='save' && (!title || title.length>120 || lines.length>8 || lines.some(x=>!x || x.length>300) || !/^#[0-9a-f]{6}$/i.test(background_color) || !icon || icon.length>32 || !/^\/(?!\/)[^\\\s]*$/.test(link_url) || link_url.length>500 || /%/i.test(link_url) || (is_active&&(sort_order===null||!Number.isInteger(sort_order)||sort_order<1||sort_order>2147483647)))) return {ok:false,message:'입력값을 확인해 주세요.'};
 const starts_on=get('starts_on'), ends_on=get('ends_on');
 if(operation==='save' && ((!!starts_on !== !!ends_on) || (starts_on && (!/^\d{4}-\d{2}-\d{2}$/.test(starts_on) || !/^\d{4}-\d{2}-\d{2}$/.test(ends_on) || starts_on>ends_on)))) return {ok:false,message:'노출 기간을 확인해 주세요.'};
 try {
 const {error}=await createMemberClient().rpc('admin_mutate_home_popup',{p_actor:access.admin.id,p_id:id||null,p_version:version||null,p_operation:operation,p_data:operation==='delete'?{}:{title,lines,background_color,icon,link_url,sort_order,starts_on:starts_on||null,ends_on:ends_on||null,is_active}});
 if(error) return {ok:false,message:'저장하지 못했습니다. 동일 날짜 노출 팝업은 최대 3개이며, 다른 변경이 있었으면 새로고침해 주세요.'};
 } catch {return {ok:false,message:'요청에 실패했습니다.'};}
 revalidatePath('/');revalidatePath('/admin/home/popups'); return {ok:true};
}

export async function setPopupGroup(enabled:boolean){
 const access=await checkAdminAccess();
 if(!access.ok||typeof enabled!=='boolean')return false;
 const {error}=await createMemberClient().rpc('admin_popup_group',{actor:access.admin.id,active:enabled});
 if(error)return false;
 revalidatePath('/');revalidatePath('/admin/home/popups');revalidatePath('/admin/audit-logs');return true;
}
